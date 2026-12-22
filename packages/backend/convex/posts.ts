import { paginationOptsValidator } from 'convex/server'
import { v } from 'convex/values'
import { internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import { internalMutation, type QueryCtx } from './_generated/server'
import { assertOwner, authedQuery, undoableMutation } from './lib/auth'

/** Counts are shown as 99+ beyond that. */
const COUNT_LIMIT = 200
/** As many as one mutation can change and still take back. */
const MARK_LIMIT = 4000

async function watchedUrls(ctx: QueryCtx, userId: Id<'users'>, collectionId: Id<'collections'>) {
  const saves = await ctx.db
    .query('saves')
    .withIndex('by_collection', (q) => q.eq('collection_id', collectionId))
    .collect()
  return new Set(saves.flatMap((s) => (s.user_id === userId && s.source_url ? [s.source_url] : [])))
}

/** The sources a collection's links watch. */
async function watchedSources(
  ctx: QueryCtx,
  userId: Id<'users'>,
  collectionId: Id<'collections'>,
): Promise<ReadonlySet<Id<'sources'>>> {
  const urls = await watchedUrls(ctx, userId, collectionId)
  if (urls.size === 0) return new Set()
  const sources = await ctx.db
    .query('sources')
    .withIndex('by_user', (q) => q.eq('user_id', userId))
    .collect()
  return new Set(sources.filter((s) => urls.has(s.url)).map((s) => s._id))
}

function unread(ctx: QueryCtx, userId: Id<'users'>) {
  return ctx.db
    .query('posts')
    .withIndex('by_user_read', (q) => q.eq('user_id', userId).eq('read_at', undefined))
}

export const feed = authedQuery({
  args: {
    filter: v.union(v.literal('all'), v.literal('new'), v.literal('changed')),
    collectionId: v.optional(v.id('collections')),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { filter, collectionId, paginationOpts }) => {
    const now = Date.now()
    const watched = collectionId ? await watchedSources(ctx, ctx.user._id, collectionId) : null
    const posts = ctx.db.query('posts')
    const result = await (
      filter === 'all'
        ? posts.withIndex('by_user_at', (q) => q.eq('user_id', ctx.user._id))
        : posts.withIndex('by_user_kind_at', (q) =>
            q.eq('user_id', ctx.user._id).eq('kind', filter),
          )
    )
      .order('desc')
      .paginate(paginationOpts)
    const sources = new Map<Id<'sources'>, Doc<'sources'> | null>()
    const page = []
    for (const post of result.page) {
      if (post.snoozed_until && post.snoozed_until > now) continue
      if (watched && !watched.has(post.source_id)) continue
      if (!sources.has(post.source_id))
        sources.set(post.source_id, await ctx.db.get(post.source_id))
      const source = sources.get(post.source_id)
      if (!source || source.muted) continue
      page.push({
        ...post,
        at: post.at ?? post.discovered_at,
        source: { _id: source._id, title: source.title, host: source.host },
      })
    }
    return { ...result, page }
  },
})

export const unreadCount = authedQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const posts = await unread(ctx, ctx.user._id).take(COUNT_LIMIT)
    return posts.filter((p) => !(p.snoozed_until && p.snoozed_until > now)).length
  },
})

/** What the links of a collection have brought in, or null when none is watched. */
export const collectionNews = authedQuery({
  args: { collectionId: v.id('collections') },
  handler: async (ctx, { collectionId }) => {
    const now = Date.now()
    const watched = await watchedSources(ctx, ctx.user._id, collectionId)
    if (watched.size === 0) return null
    const posts = await unread(ctx, ctx.user._id).take(MARK_LIMIT)
    return {
      unread: posts.filter(
        (p) => watched.has(p.source_id) && !(p.snoozed_until && p.snoozed_until > now),
      ).length,
    }
  },
})

export const setRead = undoableMutation({
  undo: ({ read }) => (read ? 'marked read' : 'marked unread'),
  args: { ids: v.array(v.id('posts')), read: v.boolean() },
  handler: async (ctx, { ids, read }) => {
    const readAt = read ? Date.now() : undefined
    for (const id of ids) {
      const post = await ctx.db.get(id)
      assertOwner(post, ctx.user._id)
      if (!!post.read_at !== read) await ctx.db.patch(id, { read_at: readAt })
    }
  },
})

export const markAllRead = undoableMutation({
  undo: () => 'marked all read',
  args: { collectionId: v.optional(v.id('collections')) },
  handler: async (ctx, { collectionId }) => {
    const now = Date.now()
    const watched = collectionId ? await watchedSources(ctx, ctx.user._id, collectionId) : null
    const posts = await unread(ctx, ctx.user._id).take(MARK_LIMIT)
    await Promise.all(
      posts
        .filter((p) => !watched || watched.has(p.source_id))
        .map((p) => ctx.db.patch(p._id, { read_at: now })),
    )
  },
})

/** Once, for posts from before `at` was stored: `npx convex run posts:fillAt`. */
export const fillAt = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, { cursor }) => {
    const { page, isDone, continueCursor } = await ctx.db
      .query('posts')
      .paginate({ cursor: cursor ?? null, numItems: 500 })
    for (const post of page) {
      if (post.at !== undefined) continue
      const at =
        post.kind === 'changed' ? post.discovered_at : (post.published_at ?? post.discovered_at)
      await ctx.db.patch(post._id, { at })
    }
    if (!isDone) await ctx.scheduler.runAfter(0, internal.posts.fillAt, { cursor: continueCursor })
  },
})

export const snooze = undoableMutation({
  undo: () => 'snoozed',
  args: { ids: v.array(v.id('posts')), until: v.number() },
  handler: async (ctx, { ids, until }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { snoozed_until: until })
    }
  },
})
