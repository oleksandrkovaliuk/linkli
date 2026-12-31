import { paginationOptsValidator } from 'convex/server'
import { v, type Infer } from 'convex/values'
import { internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import { internalMutation, type MutationCtx, type QueryCtx } from './_generated/server'
import { assertOwner, authedQuery, undoableMutation } from './lib/auth'
import { isFollowedBy } from './lib/follow'
import { storedPreview } from './lib/pages'
import { isSnoozed } from './lib/snooze'
import { followedBy, newLinksIn } from './lib/shares'
import { BATCH_MIN, pageOfRows } from './lib/rows'

/** Counts are shown as 99+ beyond that. */
const COUNT_LIMIT = 200
/** As many as one mutation can change and still take back. */
const MARK_LIMIT = 4000
/** Fewer, to leave room for the followed folders. */
const MARK_ALL_LIMIT = 3400

/** The sources a collection's links follow. */
async function followedSources(
  ctx: QueryCtx,
  userId: Id<'users'>,
  collectionId: Id<'collections'>,
): Promise<ReadonlySet<Id<'sources'>>> {
  const saves = await ctx.db
    .query('saves')
    .withIndex('by_collection', (q) => q.eq('collection_id', collectionId))
    .collect()
  const following = saves.filter((save) => save.user_id === userId && save.source_url)
  if (following.length === 0) return new Set()
  const sources = await ctx.db
    .query('sources')
    .withIndex('by_user', (q) => q.eq('user_id', userId))
    .collect()
  return new Set(
    sources.filter((s) => following.some((save) => isFollowedBy(s, save))).map((s) => s._id),
  )
}

function unread(ctx: QueryCtx, userId: Id<'users'>) {
  return ctx.db
    .query('posts')
    .withIndex('by_user_read', (q) => q.eq('user_id', userId).eq('read_at', undefined))
}

const filter = v.union(v.literal('all'), v.literal('new'), v.literal('changed'))
const batch = v.object({
  sourceId: v.id('sources'),
  /** The day it is of. */
  from: v.number(),
  to: v.number(),
  filter,
})

/** What a list shows of a post. */
async function shown(ctx: QueryCtx, post: Doc<'posts'>) {
  const { _id, url, title, change, read_at } = post
  return {
    _id,
    url,
    title,
    change,
    read_at,
    at: post.at ?? post.discovered_at,
    preview: change ? null : await storedPreview(ctx, url),
  }
}

/** A page of Updates. A site's posts of one day come as one row with only the count and the newest few. */
export const feed = authedQuery({
  args: {
    filter,
    collectionId: v.optional(v.id('collections')),
    /** Minutes, from Date's getTimezoneOffset: a day is the reader's day. */
    offset: v.number(),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { filter, collectionId, offset, paginationOpts }) => {
    const now = Date.now()
    const watched = collectionId ? await followedSources(ctx, ctx.user._id, collectionId) : null
    const sources = new Map<Id<'sources'>, Doc<'sources'> | null>()

    async function* posts(before = Infinity) {
      const all = ctx.db.query('posts')
      const newest = (
        filter === 'all'
          ? all.withIndex('by_user_at', (q) => q.eq('user_id', ctx.user._id).lt('at', before))
          : all.withIndex('by_user_kind_at', (q) =>
              q.eq('user_id', ctx.user._id).eq('kind', filter).lt('at', before),
            )
      ).order('desc')
      for await (const post of newest) {
        // From before `at` was stored; see fillAt.
        if (post.at === undefined) return
        if (!sources.has(post.source_id))
          sources.set(post.source_id, await ctx.db.get(post.source_id))
        const source = sources.get(post.source_id)
        const isHidden =
          !source || source.muted || isSnoozed(post, now) || (watched && !watched.has(source._id))
        yield { ...post, at: post.at, hidden: !!isHidden }
      }
    }

    const result = await pageOfRows(posts, { ...paginationOpts, offset, maxRead: MARK_LIMIT })
    const page = await Promise.all(
      result.page.map(async (row) => {
        const newest = 'post' in row ? row.post : row.batch.posts[0]!
        const { _id, title, host } = sources.get(newest.source_id)!
        const source = { _id, title, host }
        if ('post' in row) return { ...(await shown(ctx, row.post)), source }
        const { from, to, posts } = row.batch
        return {
          _id: `batch-${_id}-${from}`,
          at: row.at,
          source,
          batch: { sourceId: _id, from, to, filter },
          count: posts.length,
          unread: posts.filter((post) => !post.read_at).length,
          pages: await Promise.all(posts.slice(0, 3).map((post) => shown(ctx, post))),
        }
      }),
    )
    return { ...result, page }
  },
})

function postsOfBatch(ctx: QueryCtx, { sourceId, from, to, filter }: Infer<typeof batch>) {
  const posts = ctx.db
    .query('posts')
    .withIndex('by_source_at', (q) => q.eq('source_id', sourceId).gte('at', from).lt('at', to))
    .order('desc')
  return filter === 'all' ? posts : posts.filter((q) => q.eq(q.field('kind'), filter))
}

/** The posts of one batch, for its dialog. */
export const inBatch = authedQuery({
  args: { batch, paginationOpts: paginationOptsValidator },
  handler: async (ctx, { batch, paginationOpts }) => {
    assertOwner(await ctx.db.get(batch.sourceId), ctx.user._id)
    const now = Date.now()
    const result = await postsOfBatch(ctx, batch).paginate(paginationOpts)
    const page = result.page.filter((post) => !isSnoozed(post, now))
    return { ...result, page: await Promise.all(page.map((post) => shown(ctx, post))) }
  },
})

/** Posts by id, and those of whole batches. */
async function chosen(
  ctx: QueryCtx,
  userId: Id<'users'>,
  { ids, batches = [] }: { ids: Id<'posts'>[]; batches?: Infer<typeof batch>[] },
) {
  const now = Date.now()
  const posts: Doc<'posts'>[] = []
  for (const id of ids) {
    const post = await ctx.db.get(id)
    assertOwner(post, userId)
    posts.push(post)
  }
  for (const batch of batches) {
    assertOwner(await ctx.db.get(batch.sourceId), userId)
    const all = await postsOfBatch(ctx, batch).take(MARK_LIMIT)
    posts.push(...all.filter((post) => !isSnoozed(post, now)))
  }
  return posts
}

export const unreadCount = authedQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const posts = await unread(ctx, ctx.user._id).take(COUNT_LIMIT)
    const unreadPosts = posts.filter((post) => !isSnoozed(post, now)).length
    // A followed folder with new links is one row, however many there are.
    const folders = await followedBy(ctx, ctx.user._id)
    const news = await Promise.all(folders.map((folder) => newLinksIn(ctx, folder)))
    return unreadPosts + news.filter((links) => links.length > 0).length
  },
})

/** What the links of a collection have brought in, or null when none is followed. */
export const collectionNews = authedQuery({
  args: { collectionId: v.id('collections') },
  handler: async (ctx, { collectionId }) => {
    const now = Date.now()
    const watched = await followedSources(ctx, ctx.user._id, collectionId)
    if (watched.size === 0) return null
    let count = 0
    for (const id of watched) {
      const posts = await ctx.db
        .query('posts')
        .withIndex('by_source_read', (q) => q.eq('source_id', id).eq('read_at', undefined))
        .take(COUNT_LIMIT)
      count += posts.filter((post) => !isSnoozed(post, now)).length
    }
    return { unread: count }
  },
})

export const setRead = undoableMutation({
  undo: ({ read }) => (read ? 'marked read' : 'marked unread'),
  args: { ids: v.array(v.id('posts')), batches: v.optional(v.array(batch)), read: v.boolean() },
  handler: async (ctx, { read, ...which }) => {
    const readAt = read ? Date.now() : undefined
    for (const post of await chosen(ctx, ctx.user._id, which))
      if (!!post.read_at !== read) await ctx.db.patch(post._id, { read_at: readAt })
  },
})

async function markFoldersSeen(ctx: MutationCtx, userId: Id<'users'>) {
  for (const folder of await followedBy(ctx, userId))
    if ((await newLinksIn(ctx, folder)).length > 0)
      await ctx.db.patch(folder.follow._id, { seen_at: Date.now() })
}

export const markAllRead = undoableMutation({
  undo: () => 'marked all read',
  args: { collectionId: v.optional(v.id('collections')) },
  handler: async (ctx, { collectionId }) => {
    const now = Date.now()
    const watched = collectionId ? await followedSources(ctx, ctx.user._id, collectionId) : null
    const posts = await unread(ctx, ctx.user._id).take(collectionId ? MARK_LIMIT : MARK_ALL_LIMIT)
    await Promise.all(
      posts
        .filter((p) => !watched || watched.has(p.source_id))
        .map((p) => ctx.db.patch(p._id, { read_at: now })),
    )
    if (!collectionId) await markFoldersSeen(ctx, ctx.user._id)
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

/** Once, for sites followed before their first posts were kept together: `npx convex run posts:gatherFirst`. */
export const gatherFirst = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, { cursor }) => {
    const { page, isDone, continueCursor } = await ctx.db
      .query('sources')
      .paginate({ cursor: cursor ?? null, numItems: 5 })
    for (const source of page) {
      if (source.kind === 'page') continue
      const posts = await ctx.db
        .query('posts')
        .withIndex('by_source_at', (q) => q.eq('source_id', source._id))
        .order('desc')
        .collect()
      const followed = Math.min(...posts.map((post) => post.discovered_at))
      const first = posts.filter((post) => post.discovered_at === followed)
      if (first.length < BATCH_MIN) continue
      for (const [i, post] of first.entries())
        await ctx.db.patch(post._id, { at: followed - i - 1 })
    }
    if (!isDone)
      await ctx.scheduler.runAfter(0, internal.posts.gatherFirst, { cursor: continueCursor })
  },
})

export const snooze = undoableMutation({
  undo: () => 'snoozed',
  args: { ids: v.array(v.id('posts')), batches: v.optional(v.array(batch)), until: v.number() },
  handler: async (ctx, { until, ...which }) => {
    for (const post of await chosen(ctx, ctx.user._id, which))
      await ctx.db.patch(post._id, { snoozed_until: until })
  },
})
