import type { FunctionReference } from 'convex/server'
import { getFunctionName } from 'convex/server'
import type { Doc, Id, TableNames } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'
import { isFollowedBy, removeSource } from './follow'
import { stopSharing } from './shares'

/* Undo works on what a mutation did to the database, not on what it meant: every write is noted with
   what was there before, and undoing plays the notes backwards. */

const KEEP = 50
/** A Convex document holds 1 MB. */
const MAX_BYTES = 900_000

const TABLES = [
  'saves',
  'posts',
  'sources',
  'collections',
  'folder_follows',
] as const satisfies TableNames[]
type Undoable = (typeof TABLES)[number]
type Fields = Record<string, unknown>
export type Step =
  | { op: 'insert'; table: Undoable; id: string }
  | { op: 'patch'; id: string; before: Fields }
  | { op: 'delete'; table: Undoable; doc: Fields & { _id: string } }
  /** Work left for later: looking for a site's feed links the save to it only once it's found. */
  | { op: 'job'; id: Id<'_scheduled_functions'>; watched?: Id<'saves'> }

function tableOf(ctx: MutationCtx, id: string): Undoable {
  const table = TABLES.find((name) => ctx.db.normalizeId(name, id))
  if (!table) throw new Error(`No undoable table holds ${id}`)
  return table
}

/** The same ctx, except that it notes down every write. */
export function recording(ctx: MutationCtx) {
  const steps: Step[] = []
  const db = {
    ...ctx.db,
    insert: async (table: Undoable, value: never) => {
      const id = await ctx.db.insert(table, value)
      steps.push({ op: 'insert', table, id })
      return id
    },
    patch: async (id: Id<Undoable>, value: Fields) => {
      const doc = (await ctx.db.get(id)) as Fields | null
      const changed = Object.keys(value).filter((key) => doc?.[key] !== value[key])
      if (doc && changed.length > 0)
        steps.push({
          op: 'patch',
          id,
          // JSON has no undefined; no undoable field is ever null.
          before: Object.fromEntries(changed.map((key) => [key, doc[key] ?? null])),
        })
      await ctx.db.patch(id, value as never)
    },
    delete: async (id: Id<Undoable>) => {
      const doc = await ctx.db.get(id)
      if (doc) steps.push({ op: 'delete', table: tableOf(ctx, id), doc })
      await ctx.db.delete(id)
    },
  } as unknown as MutationCtx['db']
  const scheduler = {
    ...ctx.scheduler,
    runAfter: async (
      ms: number,
      fn: FunctionReference<'mutation' | 'action', 'internal'>,
      args: { saveId?: Id<'saves'> },
    ) => {
      const id = await ctx.scheduler.runAfter(ms, fn, args)
      const save =
        args.saveId && getFunctionName(fn) === 'saves:track' ? await ctx.db.get(args.saveId) : null
      steps.push({ op: 'job', id, ...(save && !save.source_url ? { watched: save._id } : {}) })
      return id
    },
  } as unknown as MutationCtx['scheduler']
  return { ctx: { ...ctx, db, scheduler }, steps }
}

function history(ctx: MutationCtx, userId: Id<'users'>) {
  return ctx.db
    .query('undos')
    .withIndex('by_user', (q) => q.eq('user_id', userId))
    .order('desc')
}

export async function remember(
  ctx: MutationCtx,
  userId: Id<'users'>,
  label: string,
  steps: Step[],
  final: boolean,
) {
  // A check that was only asked for has nothing to take back.
  if (!steps.some((s) => s.op !== 'job' || s.watched)) return
  const json = JSON.stringify(steps)
  await ctx.db.insert('undos', {
    user_id: userId,
    label,
    // What can't be undone still takes its turn, so that undo never skips to something older.
    steps: final || new TextEncoder().encode(json).length > MAX_BYTES ? undefined : json,
    created_at: Date.now(),
  })
  const old = (await history(ctx, userId).take(KEEP + 5)).slice(KEEP)
  for (const entry of old) await ctx.db.delete(entry._id)
}

export async function lastEntry(ctx: MutationCtx, userId: Id<'users'>) {
  return history(ctx, userId).first()
}

/** Plays an entry backwards and forgets it. */
export async function revert(ctx: MutationCtx, entry: Doc<'undos'>) {
  await ctx.db.delete(entry._id)
  let steps = JSON.parse(entry.steps ?? '[]') as Step[]
  /** A document that comes back gets a new id, so whatever is still to be undone has to know it. */
  const renamed = new Map<string, string>()
  while (steps.length > 0) {
    const step = steps.pop()!
    if (step.op !== 'delete') {
      await revertStep(ctx, step)
      continue
    }
    const { _id, _creationTime, ...doc } = step.doc
    const id = await ctx.db.insert(step.table, doc as never)
    renamed.set(_id, id)
    steps = JSON.parse(JSON.stringify(steps).replaceAll(_id, id)) as Step[]
  }
  if (renamed.size > 0) await renameInHistory(ctx, entry.user_id, renamed)
}

function revertStep(ctx: MutationCtx, step: Exclude<Step, { op: 'delete' }>) {
  switch (step.op) {
    case 'insert':
      return takeBack(ctx, step.id, step.table)
    case 'patch':
      return putBack(ctx, step.id as Id<Undoable>, step.before)
    case 'job':
      return callOff(ctx, step)
  }
}

async function putBack(ctx: MutationCtx, id: Id<Undoable>, before: Fields) {
  if (!(await ctx.db.get(id))) return
  const fields = Object.entries(before).map(([key, value]) => [key, value ?? undefined])
  await ctx.db.patch(id, Object.fromEntries(fields) as never)
}

async function callOff(ctx: MutationCtx, { id, watched }: Extract<Step, { op: 'job' }>) {
  const job = await ctx.db.system.get(id)
  if (job?.state.kind === 'pending' || job?.state.kind === 'inProgress')
    await ctx.scheduler.cancel(id)
  if (watched) await stopFollowing(ctx, watched)
}

async function renameInHistory(
  ctx: MutationCtx,
  userId: Id<'users'>,
  renamed: Map<string, string>,
) {
  for (const older of await history(ctx, userId).take(KEEP)) {
    let json = older.steps
    for (const [from, to] of renamed) json = json?.replaceAll(from, to)
    if (json !== older.steps) await ctx.db.patch(older._id, { steps: json })
  }
}

/** Removes something that was added, with whatever has come to hang on it since. */
async function takeBack(ctx: MutationCtx, id: string, table: Undoable) {
  if (table === 'sources') {
    const source = await ctx.db.get(id as Id<'sources'>)
    if (source) await removeSource(ctx, source._id)
    return
  }
  if (table === 'collections') {
    const collection = id as Id<'collections'>
    const saves = await ctx.db
      .query('saves')
      .withIndex('by_collection', (q) => q.eq('collection_id', collection))
      .collect()
    for (const save of saves) await ctx.db.patch(save._id, { collection_id: undefined })
    await stopSharing(ctx, collection)
  }
  const doc = await ctx.db.get(id as Id<Undoable>)
  if (!doc) return
  await ctx.db.delete(doc._id)
  if (table === 'saves') {
    await releaseSource(ctx, doc as Doc<'saves'>)
  }
}

export async function stopFollowing(ctx: MutationCtx, id: Id<'saves'>) {
  const save = await ctx.db.get(id)
  if (!save?.source_url) return
  await ctx.db.patch(id, { source_url: undefined, follow: undefined })
  await releaseSource(ctx, save)
}

/** Once a link no longer follows them, drops the sources that were there only for links, if no other link does. */
export async function releaseSource(ctx: MutationCtx, released: Doc<'saves'>) {
  const { user_id, source_url } = released
  if (!source_url) return
  const saves = await ctx.db
    .query('saves')
    .withIndex('by_user', (q) => q.eq('user_id', user_id))
    .collect()
  const sources = await ctx.db
    .query('sources')
    .withIndex('by_user_url', (q) => q.eq('user_id', user_id).eq('url', source_url))
    .collect()
  for (const source of sources)
    if (
      source.from_save &&
      isFollowedBy(source, released) &&
      !saves.some((save) => save._id !== released._id && isFollowedBy(source, save))
    )
      await removeSource(ctx, source._id)
}
