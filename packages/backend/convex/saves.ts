import { hostOf, isSecretLink, normalizeUrl } from '@linkly/shared'
import { paginationOptsValidator } from 'convex/server'
import { ConvexError, v } from 'convex/values'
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
import { articleTitle, pageTitle } from './lib/feed'
import { detectSource, fetchPage, followSource } from './lib/follow'
import { assertRoomToSave } from './lib/limits'
import { storedPreview } from './lib/pages'
import { releaseSource, stopWatching } from './lib/undo'
import { sourceKind } from './schema'

/** Counts are shown as 99+ beyond that. */
const COUNT_LIMIT = 300

type SaveInput = {
  url: string
  title?: string
  collectionId?: Id<'collections'>
  postId?: Id<'posts'>
  watch?: boolean
}

async function upsert(ctx: MutationCtx, userId: Id<'users'>, input: SaveInput) {
  const url = normalizeUrl(input.url)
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
        title: input.title?.trim() || hostOf(url),
        collection_id: input.collectionId,
        post_id: input.postId,
        created_at: Date.now(),
      })
  if (existing)
    await ctx.db.patch(existing._id, {
      collection_id: input.collectionId ?? existing.collection_id,
      read_at: undefined,
    })
  if (input.watch && !existing?.source_url)
    await ctx.scheduler.runAfter(0, internal.saves.track, { saveId: id })
  else if (!existing && !input.title?.trim())
    await ctx.scheduler.runAfter(0, internal.saves.enrich, { saveId: id })
  return id
}

/** Unread updates from the sources a save watches, or null when it isn't watched. */
async function watchState(ctx: QueryCtx, save: Doc<'saves'>, now: number) {
  const sourceUrl = save.source_url
  if (!sourceUrl) return null
  const sources = await ctx.db
    .query('sources')
    .withIndex('by_user_url', (q) => q.eq('user_id', save.user_id).eq('url', sourceUrl))
    .collect()
  if (sources.length === 0) return null
  let newCount = 0
  for (const source of sources) {
    const posts = await ctx.db
      .query('posts')
      .withIndex('by_source_read', (q) => q.eq('source_id', source._id).eq('read_at', undefined))
      .take(COUNT_LIMIT)
    newCount += posts.filter((p) => !(p.snoozed_until && p.snoozed_until > now)).length
  }
  return { newCount, muted: sources.every((s) => s.muted) }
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
    const visible = result.page.filter((s) => !(s.snoozed_until && s.snoozed_until > now))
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
    return unread.filter((s) => !(s.snoozed_until && s.snoozed_until > now)).length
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
      if (!/^https?:/i.test(tab.url)) continue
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
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { collection_id: collectionId })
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
      if (save.source_url) await releaseSource(ctx, ctx.user._id, save.source_url)
    }
  },
})

export const watch = undoableMutation({
  undo: () => 'watching',
  args: { ids: v.array(v.id('saves')) },
  handler: async (ctx, { ids }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.scheduler.runAfter(0, internal.saves.track, { saveId: id })
    }
  },
})

/** Stops watching. A site followed from Sources stays followed. */
export const unwatch = undoableMutation({
  undo: () => 'stopped watching',
  args: { ids: v.array(v.id('saves')) },
  handler: async (ctx, { ids }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await stopWatching(ctx, id)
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
    if (save && save.title === save.host && title.trim())
      await ctx.db.patch(saveId, { title: title.trim() })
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
  args: { saveId: v.id('saves') },
  handler: async (ctx, { saveId }) => {
    const save = await ctx.runQuery(internal.saves.get, { saveId })
    if (!save || isSecretLink(save.url)) return
    const detected = await detectSource(save.url)
    if (!detected) return
    // An article page rarely changes; its site's feed or sitemap is what's worth watching.
    const origin = new URL(detected.url).origin
    const site =
      detected.options[0]?.kind === 'page' && detected.url !== origin
        ? await detectSource(origin)
        : null
    const target = site && site.options[0]?.kind !== 'page' ? site : detected
    const best = target.options[0]
    if (!best) return
    await ctx.runMutation(internal.saves.link, {
      saveId,
      url: target.url,
      title: target.title,
      watch: best,
    })
    if (detected.articleTitle)
      await ctx.runMutation(internal.saves.setTitle, { saveId, title: detected.articleTitle })
  },
})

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
    // A post and its blog share one feed: reuse the source already watching it.
    const sources = await ctx.db
      .query('sources')
      .withIndex('by_user', (q) => q.eq('user_id', save.user_id))
      .collect()
    const existing = sources.find((s) => s.watch_url === watch.watchUrl)
    if (!existing) {
      try {
        await followSource(ctx, save.user_id, { url, title, watches: [watch], fromSave: true })
      } catch (error) {
        // No room for another source: the link stays saved, just not watched.
        if (error instanceof ConvexError) return
        throw error
      }
    }
    await ctx.db.patch(saveId, { source_url: existing?.url ?? normalizeUrl(url) })
  },
})
