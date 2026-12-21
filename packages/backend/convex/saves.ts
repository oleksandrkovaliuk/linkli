import { hostOf, normalizeUrl } from '@linkly/shared'
import { v } from 'convex/values'
import { internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import {
  internalAction,
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from './_generated/server'
import { assertOwner, authedMutation, authedQuery } from './lib/auth'
import { articleTitle, pageTitle } from './lib/feed'
import { detectSource, fetchPage, followSource, removeSource } from './lib/follow'
import { sourceKind } from './schema'

const LIST_LIMIT = 300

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

/** Drops sources that exist only for watched links once no saved link watches them. */
async function releaseSource(ctx: MutationCtx, userId: Id<'users'>, sourceUrl: string) {
  const saves = await ctx.db
    .query('saves')
    .withIndex('by_user', (q) => q.eq('user_id', userId))
    .collect()
  if (saves.some((s) => s.source_url === sourceUrl)) return
  const sources = await ctx.db
    .query('sources')
    .withIndex('by_user_url', (q) => q.eq('user_id', userId).eq('url', sourceUrl))
    .collect()
  for (const source of sources) if (source.from_save) await removeSource(ctx, source._id)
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
      .withIndex('by_source_guid', (q) => q.eq('source_id', source._id))
      .take(LIST_LIMIT)
    newCount += posts.filter(
      (p) => !p.read_at && !(p.snoozed_until && p.snoozed_until > now),
    ).length
  }
  return { newCount, muted: sources.every((s) => s.muted) }
}

export const list = authedQuery({
  args: { collectionId: v.optional(v.id('collections')) },
  handler: async (ctx, { collectionId }) => {
    const now = Date.now()
    const saves = collectionId
      ? await ctx.db
          .query('saves')
          .withIndex('by_collection', (q) => q.eq('collection_id', collectionId))
          .order('desc')
          .take(LIST_LIMIT)
      : await ctx.db
          .query('saves')
          .withIndex('by_user', (q) => q.eq('user_id', ctx.user._id))
          .order('desc')
          .take(LIST_LIMIT)
    const visible = saves.filter(
      (s) => s.user_id === ctx.user._id && !(s.snoozed_until && s.snoozed_until > now),
    )
    return Promise.all(visible.map(async (s) => ({ ...s, watch: await watchState(ctx, s, now) })))
  },
})

export const unreadCount = authedQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const saves = await ctx.db
      .query('saves')
      .withIndex('by_user', (q) => q.eq('user_id', ctx.user._id))
      .order('desc')
      .take(LIST_LIMIT)
    return saves.filter(
      (s) => !s.collection_id && !s.read_at && !(s.snoozed_until && s.snoozed_until > now),
    ).length
  },
})

export const save = authedMutation({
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
    return upsert(ctx, ctx.user._id, args)
  },
})

export const saveMany = authedMutation({
  args: {
    tabs: v.array(v.object({ url: v.string(), title: v.optional(v.string()) })),
    collectionId: v.optional(v.id('collections')),
    watch: v.optional(v.boolean()),
  },
  handler: async (ctx, { tabs, collectionId, watch }) => {
    if (collectionId) assertOwner(await ctx.db.get(collectionId), ctx.user._id)
    const ids = []
    for (const tab of tabs) {
      if (!/^https?:/i.test(tab.url)) continue
      ids.push(await upsert(ctx, ctx.user._id, { ...tab, collectionId, watch }))
    }
    return ids
  },
})

export const move = authedMutation({
  args: { ids: v.array(v.id('saves')), collectionId: v.optional(v.id('collections')) },
  handler: async (ctx, { ids, collectionId }) => {
    if (collectionId) assertOwner(await ctx.db.get(collectionId), ctx.user._id)
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { collection_id: collectionId })
    }
  },
})

export const setRead = authedMutation({
  args: { ids: v.array(v.id('saves')), read: v.boolean() },
  handler: async (ctx, { ids, read }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { read_at: read ? Date.now() : undefined })
    }
  },
})

export const snooze = authedMutation({
  args: { ids: v.array(v.id('saves')), until: v.number() },
  handler: async (ctx, { ids, until }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { snoozed_until: until })
    }
  },
})

export const remove = authedMutation({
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

export const watch = authedMutation({
  args: { ids: v.array(v.id('saves')) },
  handler: async (ctx, { ids }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.scheduler.runAfter(0, internal.saves.track, { saveId: id })
    }
  },
})

/** Stops watching. A site followed from Sources stays followed. */
export const unwatch = authedMutation({
  args: { ids: v.array(v.id('saves')) },
  handler: async (ctx, { ids }) => {
    for (const id of ids) {
      const save = await ctx.db.get(id)
      assertOwner(save, ctx.user._id)
      if (!save.source_url) continue
      await ctx.db.patch(id, { source_url: undefined })
      await releaseSource(ctx, ctx.user._id, save.source_url)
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
    if (!save) return
    const page = await fetchPage(save.url)
    const title = page && (articleTitle(page.body) ?? pageTitle(page.body))
    if (title) await ctx.runMutation(internal.saves.setTitle, { saveId, title })
  },
})

export const track = internalAction({
  args: { saveId: v.id('saves') },
  handler: async (ctx, { saveId }) => {
    const save = await ctx.runQuery(internal.saves.get, { saveId })
    if (!save) return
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
    if (!existing)
      await followSource(ctx, save.user_id, { url, title, watches: [watch], fromSave: true })
    await ctx.db.patch(saveId, { source_url: existing?.url ?? normalizeUrl(url) })
  },
})
