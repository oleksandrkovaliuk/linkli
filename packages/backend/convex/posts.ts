import { v } from 'convex/values'
import type { Doc, Id } from './_generated/dataModel'
import type { QueryCtx } from './_generated/server'
import { assertOwner, authedMutation, authedQuery } from './lib/auth'

const FEED_LIMIT = 200

async function watchedUrls(ctx: QueryCtx, userId: Id<'users'>, collectionId: Id<'collections'>) {
  const saves = await ctx.db
    .query('saves')
    .withIndex('by_collection', (q) => q.eq('collection_id', collectionId))
    .collect()
  return new Set(saves.flatMap((s) => (s.user_id === userId && s.source_url ? [s.source_url] : [])))
}

export const feed = authedQuery({
  args: {
    filter: v.union(v.literal('all'), v.literal('new'), v.literal('changed')),
    collectionId: v.optional(v.id('collections')),
  },
  handler: async (ctx, { filter, collectionId }) => {
    const now = Date.now()
    const watched = collectionId ? await watchedUrls(ctx, ctx.user._id, collectionId) : null
    const posts = await ctx.db
      .query('posts')
      .withIndex('by_user_discovered', (q) => q.eq('user_id', ctx.user._id))
      .order('desc')
      .take(FEED_LIMIT)
    const sources = new Map<Id<'sources'>, Doc<'sources'> | null>()
    const visible = []
    for (const post of posts) {
      if (post.snoozed_until && post.snoozed_until > now) continue
      if (filter !== 'all' && post.kind !== filter) continue
      if (!sources.has(post.source_id))
        sources.set(post.source_id, await ctx.db.get(post.source_id))
      const source = sources.get(post.source_id)
      if (!source || source.muted) continue
      if (watched && !watched.has(source.url)) continue
      const at =
        post.kind === 'changed' ? post.discovered_at : (post.published_at ?? post.discovered_at)
      visible.push({
        ...post,
        at,
        source: { _id: source._id, title: source.title, host: source.host },
      })
    }
    return visible.sort((a, b) => b.at - a.at)
  },
})

export const unreadCount = authedQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const posts = await ctx.db
      .query('posts')
      .withIndex('by_user_discovered', (q) => q.eq('user_id', ctx.user._id))
      .order('desc')
      .take(FEED_LIMIT)
    return posts.filter((p) => !p.read_at && !(p.snoozed_until && p.snoozed_until > now)).length
  },
})

export const setRead = authedMutation({
  args: { ids: v.array(v.id('posts')), read: v.boolean() },
  handler: async (ctx, { ids, read }) => {
    const readAt = read ? Date.now() : undefined
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { read_at: readAt })
    }
  },
})

export const markAllRead = authedMutation({
  args: { collectionId: v.optional(v.id('collections')) },
  handler: async (ctx, { collectionId }) => {
    const now = Date.now()
    const watched = collectionId ? await watchedUrls(ctx, ctx.user._id, collectionId) : null
    const posts = await ctx.db
      .query('posts')
      .withIndex('by_user_discovered', (q) => q.eq('user_id', ctx.user._id))
      .order('desc')
      .take(FEED_LIMIT)
    const unread = []
    for (const post of posts) {
      if (post.read_at) continue
      if (watched) {
        const source = await ctx.db.get(post.source_id)
        if (!source || !watched.has(source.url)) continue
      }
      unread.push(post)
    }
    await Promise.all(unread.map((p) => ctx.db.patch(p._id, { read_at: now })))
  },
})

export const snooze = authedMutation({
  args: { ids: v.array(v.id('posts')), until: v.number() },
  handler: async (ctx, { ids, until }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { snoozed_until: until })
    }
  },
})
