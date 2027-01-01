import { followOf, hostOf, isSecretLink, normalizeUrl } from '@linkly/shared'
import { paginationOptsValidator } from 'convex/server'
import { ConvexError, v, type Infer } from 'convex/values'
import { internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import {
  internalAction,
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from './_generated/server'
import { assertOwner, authedQuery, undoableMutation } from './lib/auth'
import { bookmarksFile } from './lib/bookmarks'
import { articleTitle, pageTitle } from './lib/feed'
import { detectSource, fetchPage, followSource, isFollowedBy, sameSource } from './lib/follow'
import {
  assertRoomToSave,
  assertUrlLength,
  limits,
  MAX_LINKS,
  ownWords,
  shortTitle,
  takeLookups,
  URL_LENGTH,
} from './lib/limits'
import { storedPreview } from './lib/pages'
import { isSnoozed } from './lib/snooze'
import { releaseSource, stopFollowing } from './lib/undo'
import { follow, followFailure, sourceKind } from './schema'

/** Counts are shown as 99+ beyond that. */
const COUNT_LIMIT = 300

type SaveInput = {
  url: string
  title?: string
  collectionId?: Id<'collections'>
  postId?: Id<'posts'>
  watch?: boolean
}

/** What to write when a link goes into a folder, so that those who follow the folder hear of it. */
const arrivalFields = (
  collectionId: Id<'collections'> | undefined,
  previousId?: Id<'collections'>,
) => (collectionId && collectionId !== previousId ? { added_at: Date.now() } : {})

async function upsert(ctx: MutationCtx, userId: Id<'users'>, input: SaveInput) {
  const url = normalizeUrl(input.url)
  const title = shortTitle(input.title)
  const existing = await ctx.db
    .query('saves')
    .withIndex('by_user_url', (q) => q.eq('user_id', userId).eq('url', url))
    .unique()
  const id = existing
    ? existing._id
    : await ctx.db.insert('saves', {
        user_id: userId,
        url,
        host: hostOf(url),
        title: title || hostOf(url),
        collection_id: input.collectionId,
        post_id: input.postId,
        created_at: Date.now(),
        ...arrivalFields(input.collectionId),
      })
  if (existing)
    await ctx.db.patch(existing._id, {
      collection_id: input.collectionId ?? existing.collection_id,
      read_at: undefined,
      ...arrivalFields(input.collectionId, existing.collection_id),
    })
  if (input.watch && !existing?.source_url) {
    await takeLookups(ctx, userId)
    await ctx.scheduler.runAfter(0, internal.saves.track, { saveId: id })
  } else if (!existing && !title && (await limits.limit(ctx, 'lookups', { key: userId })).ok)
    // Over the limit the link is still kept, under its site's name.
    await ctx.scheduler.runAfter(0, internal.saves.enrich, { saveId: id })
  return id
}

/** What a save follows, with how much of it is unread, or null when it follows nothing. */
async function watchState(ctx: QueryCtx, save: Doc<'saves'>, now: number) {
  const sourceUrl = save.source_url
  if (!sourceUrl) return null
  const atUrl = await ctx.db
    .query('sources')
    .withIndex('by_user_url', (q) => q.eq('user_id', save.user_id).eq('url', sourceUrl))
    .collect()
  const sources = atUrl.filter((source) => isFollowedBy(source, save))
  const [first] = sources
  if (!first) return null
  let newCount = 0
  for (const source of sources) {
    const posts = await ctx.db
      .query('posts')
      .withIndex('by_source_read', (q) => q.eq('source_id', source._id).eq('read_at', undefined))
      .take(COUNT_LIMIT)
    newCount += posts.filter((post) => !isSnoozed(post, now)).length
  }
  return {
    follow: followOf(first.kind),
    url: first.url,
    newCount,
    muted: sources.every((s) => s.muted),
  }
}

/** The links of a collection, or without one, of Read later. */
export const list = authedQuery({
  args: {
    collectionId: v.optional(v.id('collections')),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { collectionId, paginationOpts }) => {
    const now = Date.now()
    const result = await ctx.db
      .query('saves')
      .withIndex('by_user_collection', (q) =>
        q.eq('user_id', ctx.user._id).eq('collection_id', collectionId),
      )
      .order('desc')
      .paginate(paginationOpts)
    const visible = result.page.filter((save) => !isSnoozed(save, now))
    return {
      ...result,
      page: await Promise.all(
        visible.map(async (s) => ({
          ...s,
          watch: await watchState(ctx, s, now),
          preview: await storedPreview(ctx, s.url),
        })),
      ),
    }
  },
})

export const unreadCount = authedQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const unread = await ctx.db
      .query('saves')
      .withIndex('by_user_collection_read', (q) =>
        q.eq('user_id', ctx.user._id).eq('collection_id', undefined).eq('read_at', undefined),
      )
      .take(COUNT_LIMIT)
    return unread.filter((save) => !isSnoozed(save, now)).length
  },
})

export const save = undoableMutation({
  undo: () => 'saved',
  args: {
    url: v.string(),
    title: v.optional(v.string()),
    collectionId: v.optional(v.id('collections')),
    postId: v.optional(v.id('posts')),
  },
  handler: async (ctx, args) => {
    if (args.collectionId) assertOwner(await ctx.db.get(args.collectionId), ctx.user._id)
    if (args.postId) {
      const post = await ctx.db.get(args.postId)
      assertOwner(post, ctx.user._id)
      await ctx.db.patch(post._id, { read_at: Date.now() })
    }
    assertUrlLength(args.url)
    await assertRoomToSave(ctx, ctx.user._id, 1)
    return upsert(ctx, ctx.user._id, args)
  },
})

export const saveMany = undoableMutation({
  undo: () => 'saved links',
  final: ({ closed }) => !!closed,
  args: {
    tabs: v.array(v.object({ url: v.string(), title: v.optional(v.string()) })),
    collectionId: v.optional(v.id('collections')),
    watch: v.optional(v.boolean()),
    /** Their tabs were closed for it, so these links are all that is left of them: no undo. */
    closed: v.optional(v.boolean()),
  },
  handler: async (ctx, { tabs, collectionId, watch }) => {
    if (collectionId) assertOwner(await ctx.db.get(collectionId), ctx.user._id)
    await assertRoomToSave(ctx, ctx.user._id, tabs.length)
    const ids = []
    for (const tab of tabs) {
      if (!/^https?:/i.test(tab.url) || tab.url.length > URL_LENGTH) continue
      ids.push(await upsert(ctx, ctx.user._id, { ...tab, collectionId, watch }))
    }
    return ids
  },
})

export const move = undoableMutation({
  undo: () => 'moved',
  args: { ids: v.array(v.id('saves')), collectionId: v.optional(v.id('collections')) },
  handler: async (ctx, { ids, collectionId }) => {
    if (collectionId) assertOwner(await ctx.db.get(collectionId), ctx.user._id)
    for (const id of ids) {
      const save = await ctx.db.get(id)
      assertOwner(save, ctx.user._id)
      await ctx.db.patch(id, {
        collection_id: collectionId,
        ...arrivalFields(collectionId, save.collection_id),
      })
    }
  },
})

export const setRead = undoableMutation({
  undo: ({ read }) => (read ? 'marked read' : 'marked unread'),
  args: { ids: v.array(v.id('saves')), read: v.boolean() },
  handler: async (ctx, { ids, read }) => {
    for (const id of ids) {
      const save = await ctx.db.get(id)
      assertOwner(save, ctx.user._id)
      if (!!save.read_at !== read)
        await ctx.db.patch(id, { read_at: read ? Date.now() : undefined })
    }
  },
})

export const setNote = undoableMutation({
  undo: () => 'edited note',
  args: { id: v.id('saves'), note: v.string() },
  handler: async (ctx, { id, note }) => {
    assertOwner(await ctx.db.get(id), ctx.user._id)
    await ctx.db.patch(id, { note: ownWords(note) })
  },
})

export const snooze = undoableMutation({
  undo: () => 'snoozed',
  args: { ids: v.array(v.id('saves')), until: v.number() },
  handler: async (ctx, { ids, until }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { snoozed_until: until })
    }
  },
})

export const remove = undoableMutation({
  undo: () => 'removed',
  args: { ids: v.array(v.id('saves')) },
  handler: async (ctx, { ids }) => {
    for (const id of ids) {
      const save = await ctx.db.get(id)
      assertOwner(save, ctx.user._id)
      await ctx.db.delete(id)
      await releaseSource(ctx, save)
    }
  },
})

export const watch = undoableMutation({
  undo: () => 'following',
  args: {
    ids: v.array(v.id('saves')),
    /** Without it, we pick. */
    want: v.optional(follow),
  },
  handler: async (ctx, { ids, want }) => {
    await takeLookups(ctx, ctx.user._id, ids.length)
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { follow_failed: undefined })
      await ctx.scheduler.runAfter(0, internal.saves.track, { saveId: id, want })
    }
  },
})

/** Stops following. A site followed on its own stays followed. */
export const unwatch = undoableMutation({
  undo: () => 'unfollowed',
  args: { ids: v.array(v.id('saves')) },
  handler: async (ctx, { ids }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { follow_failed: undefined })
      await stopFollowing(ctx, id)
    }
  },
})

export const get = internalQuery({
  args: { saveId: v.id('saves') },
  handler: (ctx, { saveId }) => ctx.db.get(saveId),
})

/** Replaces the host placeholder with the page's own title. */
export const setTitle = internalMutation({
  args: { saveId: v.id('saves'), title: v.string() },
  handler: async (ctx, { saveId, title }) => {
    const save = await ctx.db.get(saveId)
    const short = shortTitle(title)
    if (save && save.title === save.host && short) await ctx.db.patch(saveId, { title: short })
  },
})

export const enrich = internalAction({
  args: { saveId: v.id('saves') },
  handler: async (ctx, { saveId }) => {
    const save = await ctx.runQuery(internal.saves.get, { saveId })
    if (!save || isSecretLink(save.url)) return
    const page = await fetchPage(save.url)
    const title = page && (articleTitle(page.body) ?? pageTitle(page.body))
    if (title) await ctx.runMutation(internal.saves.setTitle, { saveId, title })
  },
})

export const track = internalAction({
  args: { saveId: v.id('saves'), want: v.optional(follow) },
  handler: async (ctx, { saveId, want }): Promise<void> => {
    const save = await ctx.runQuery(internal.saves.get, { saveId })
    if (!save) return
    const failed = async (why: Infer<typeof followFailure>): Promise<void> => {
      await ctx.runMutation(internal.saves.notFollowed, { saveId, why })
    }
    const detected = isSecretLink(save.url) ? null : await detectSource(save.url)
    if (!detected) return failed('closed')
    if (detected.articleTitle)
      await ctx.runMutation(internal.saves.setTitle, { saveId, title: detected.articleTitle })
    const found = detected[want ?? detected.pick]
    if (!found) return failed('no-posts')
    const { url, title, kind, watchUrl } = found
    try {
      await ctx.runMutation(internal.saves.link, { saveId, url, title, watch: { kind, watchUrl } })
    } catch (error) {
      if (!(error instanceof ConvexError)) throw error
      await failed('full')
    }
  },
})

export const notFollowed = internalMutation({
  args: { saveId: v.id('saves'), why: followFailure },
  handler: async (ctx, { saveId, why }) => {
    if (await ctx.db.get(saveId)) await ctx.db.patch(saveId, { follow_failed: why })
  },
})

/** Makes a save follow this and nothing else. When there is no room, it throws and all stays as it was. */
export const link = internalMutation({
  args: {
    saveId: v.id('saves'),
    url: v.string(),
    title: v.string(),
    watch: v.object({ kind: sourceKind, watchUrl: v.string() }),
  },
  handler: async (ctx, { saveId, url, title, watch }) => {
    const save = await ctx.db.get(saveId)
    if (!save) return
    const sources = await ctx.db
      .query('sources')
      .withIndex('by_user', (q) => q.eq('user_id', save.user_id))
      .collect()
    // A post and its blog share one feed: reuse the source already reading it.
    const existing = sources.find((source) => sameSource(source, { ...watch, url }))
    if (existing && isFollowedBy(existing, save)) return
    const { user_id } = save
    await stopFollowing(ctx, saveId)
    if (!existing)
      await followSource(ctx, user_id, { url, title, watches: [watch], fromSave: true })
    await ctx.db.patch(saveId, {
      source_url: existing?.url ?? normalizeUrl(url),
      follow: followOf(watch.kind),
      follow_failed: undefined,
    })
  },
})

/** Everything someone keeps, as a file of bookmarks. */
export const file = authedQuery({
  args: {},
  handler: async (ctx) => {
    const mine = ctx.user._id
    const saves = await ctx.db
      .query('saves')
      .withIndex('by_user', (q) => q.eq('user_id', mine))
      .take(MAX_LINKS)
    const collections = await ctx.db
      .query('collections')
      .withIndex('by_user', (q) => q.eq('user_id', mine))
      .collect()
    const sources = await ctx.db
      .query('sources')
      .withIndex('by_user', (q) => q.eq('user_id', mine))
      .collect()
    const linksIn = (id: Id<'collections'> | undefined) =>
      saves
        .filter((save) => save.collection_id === id)
        .map(({ url, title, note, created_at }) => ({ url, title, note, addedAt: created_at }))
    const followed = sources.map(({ url, title, created_at }) => ({
      url,
      title,
      addedAt: created_at,
    }))
    return bookmarksFile([
      { name: 'Read later', links: linksIn(undefined) },
      ...collections.map(({ _id, name }) => ({ name, links: linksIn(_id) })),
      { name: 'Following', links: followed },
    ])
  },
})
