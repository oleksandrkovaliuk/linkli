import { LIMITS } from '@linkly/shared'
import { ConvexError, v } from 'convex/values'
import { api, internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import { httpAction, internalMutation, query, type QueryCtx } from './_generated/server'
import { assertOwner, authedMutation, authedQuery, undoableMutation } from './lib/auth'
import { tooMany } from './lib/limits'
import { storedPreview } from './lib/pages'
import { notFoundHtml, sharedHtml, sharedMarkdown, sharedPathOf } from './lib/sharedPage'
import {
  followedBy,
  followersOf,
  followOfShare,
  isShareable,
  newLinksIn,
  newToken,
  ownerOf,
  readShared,
  shareOf,
  shareWith,
  stopSharing,
} from './lib/shares'

/* Sharing can't be undone with ⌘Z: that would bring back a link someone meant to kill. */

const DROPPED_AT_ONCE = 500
/** Pages in the small pile that stands for a folder, and links looked through to find them. */
const PILE = 3
const LOOKED_THROUGH = 10

const ofCollection = { collectionId: v.id('collections') }

async function assertOwnFolder(ctx: QueryCtx, id: Id<'collections'>, userId: Id<'users'>) {
  assertOwner(await ctx.db.get(id), userId)
}

/** How a folder of theirs is shared, or null when it isn't. */
export const get = authedQuery({
  args: ofCollection,
  handler: async (ctx, { collectionId }) => {
    await assertOwnFolder(ctx, collectionId, ctx.user._id)
    const share = await shareOf(ctx, collectionId)
    if (!share) return null
    const saves = await ctx.db
      .query('saves')
      .withIndex('by_collection', (q) => q.eq('collection_id', collectionId))
      .collect()
    return {
      token: share.token,
      anonymous: share.anonymous,
      followers: await followersOf(ctx, share._id),
      /** Links that are left out, being only for them. */
      withheld: saves.filter((save) => !isShareable(save)).length,
    }
  },
})

/** Anonymous until they say otherwise. */
export const turnOn = authedMutation({
  args: ofCollection,
  handler: async (ctx, { collectionId }) => {
    await assertOwnFolder(ctx, collectionId, ctx.user._id)
    if (await shareOf(ctx, collectionId)) return
    await ctx.db.insert('shares', {
      user_id: ctx.user._id,
      collection_id: collectionId,
      token: newToken(),
      anonymous: true,
      created_at: Date.now(),
    })
  },
})

export const turnOff = authedMutation({
  args: ofCollection,
  handler: async (ctx, { collectionId }) => {
    await assertOwnFolder(ctx, collectionId, ctx.user._id)
    await stopSharing(ctx, collectionId)
  },
})

/** The old link stops working at once, also for those who followed through it. */
export const resetLink = authedMutation({
  args: ofCollection,
  handler: async (ctx, { collectionId }) => {
    await assertOwnFolder(ctx, collectionId, ctx.user._id)
    const share = await shareOf(ctx, collectionId)
    if (!share) return
    await stopSharing(ctx, collectionId)
    await ctx.db.insert('shares', {
      user_id: share.user_id,
      collection_id: collectionId,
      token: newToken(),
      anonymous: share.anonymous,
      created_at: Date.now(),
    })
  },
})

export const setAnonymous = authedMutation({
  args: { ...ofCollection, anonymous: v.boolean() },
  handler: async (ctx, { collectionId, anonymous }) => {
    await assertOwnFolder(ctx, collectionId, ctx.user._id)
    const share = await shareOf(ctx, collectionId)
    if (share) await ctx.db.patch(share._id, { anonymous })
  },
})

/** For a folder that is gone, and its link with it. */
export const forget = internalMutation({
  args: ofCollection,
  handler: (ctx, { collectionId }) => stopSharing(ctx, collectionId),
})

export const dropFollowers = internalMutation({
  args: { shareId: v.id('shares') },
  handler: async (ctx, { shareId }) => {
    const follows = await ctx.db
      .query('folder_follows')
      .withIndex('by_share', (q) => q.eq('share_id', shareId))
      .take(DROPPED_AT_ONCE)
    for (const { _id } of follows) await ctx.db.delete(_id)
    if (follows.length === DROPPED_AT_ONCE)
      await ctx.scheduler.runAfter(0, internal.shares.dropFollowers, { shareId })
  },
})

/** What a shared folder is to the one looking: theirs, followed, or neither. */
export const standing = authedQuery({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const share = await shareWith(ctx, token)
    if (!share) return null
    const follow = await followOfShare(ctx, ctx.user._id, share._id)
    return {
      ownId: share.user_id === ctx.user._id ? share.collection_id : null,
      isFollowing: !!follow,
      seenAt: follow?.seen_at ?? null,
    }
  },
})

export const follow = undoableMutation({
  undo: () => 'following',
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const share = await shareWith(ctx, token)
    if (!share || !(await ctx.db.get(share.collection_id)))
      throw new ConvexError({ code: 'NOT_FOUND', message: 'This folder is no longer shared' })
    if (share.user_id === ctx.user._id)
      throw new ConvexError({ code: 'INVALID', message: 'This folder is yours' })
    if (await followOfShare(ctx, ctx.user._id, share._id)) return
    const followed = await followedBy(ctx, ctx.user._id)
    if (followed.length >= LIMITS.followedFolders)
      throw tooMany(`You follow ${followed.length} folders. Unfollow one to make room`)
    await ctx.db.insert('folder_follows', {
      user_id: ctx.user._id,
      share_id: share._id,
      seen_at: Date.now(),
      created_at: Date.now(),
    })
  },
})

export const unfollow = undoableMutation({
  undo: () => 'unfollowed',
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const share = await shareWith(ctx, token)
    const follow = share && (await followOfShare(ctx, ctx.user._id, share._id))
    if (follow) await ctx.db.delete(follow._id)
  },
})

const pileOf = (ctx: QueryCtx, saves: Doc<'saves'>[]) =>
  Promise.all(
    saves
      .filter(isShareable)
      .slice(0, PILE)
      .map(async ({ _id, url, title }) => ({
        _id,
        url,
        title,
        preview: await storedPreview(ctx, url),
      })),
  )

/** Followed folders with links their follower hasn't seen, a row each, the latest first. */
export const news = authedQuery({
  args: {},
  handler: async (ctx) => {
    const folders = await followedBy(ctx, ctx.user._id)
    const rows = await Promise.all(
      folders.map(async (folder) => {
        const links = await newLinksIn(ctx, folder)
        const { token } = folder.share
        const at = links[0]?.added_at ?? 0
        const { name } = folder.collection
        return { token, name, at, count: links.length, recent: await pileOf(ctx, links) }
      }),
    )
    return rows.filter((row) => row.count > 0).sort((a, b) => b.at - a.at)
  },
})

export const markSeen = authedMutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const share = await shareWith(ctx, token)
    const follow = share && (await followOfShare(ctx, ctx.user._id, share._id))
    if (follow) await ctx.db.patch(follow._id, { seen_at: Date.now() })
  },
})

/** Other people's folders that this person follows, by name. */
export const followed = authedQuery({
  args: {},
  handler: async (ctx) => {
    const folders = await followedBy(ctx, ctx.user._id)
    const rows = folders.map(async ({ share, collection }) => {
      const latest = await ctx.db
        .query('saves')
        .withIndex('by_collection_added', (q) => q.eq('collection_id', collection._id))
        .order('desc')
        .take(LOOKED_THROUGH)
      return {
        token: share.token,
        name: collection.name,
        owner: await ownerOf(ctx, share),
        recent: await pileOf(ctx, latest),
      }
    })
    return (await Promise.all(rows)).sort((a, b) => a.name.localeCompare(b.name))
  },
})

/** A page of a shared folder, for anyone who has its link. */
export const view = query({
  args: { token: v.string(), page: v.number() },
  handler: (ctx, { token, page }) => readShared(ctx, token, page),
})

const HEADERS = {
  // A link that was turned off has to stop working everywhere at once.
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex',
  'x-content-type-options': 'nosniff',
  vary: 'accept',
}

const respond = (type: 'html' | 'markdown', body: string, status = 200) =>
  new Response(body, {
    status,
    headers: { ...HEADERS, 'content-type': `text/${type}; charset=utf-8` },
  })

/** Serves /s/…, which the website passes on to here: a page for people, Markdown for agents. */
export const open = httpAction(async (ctx, request) => {
  const path = sharedPathOf(new URL(request.url).pathname)
  const wantsMarkdown =
    path?.isMarkdown || !!request.headers.get('accept')?.includes('text/markdown')
  const folder = path && (await ctx.runQuery(api.shares.view, path.args))
  if (!folder)
    return wantsMarkdown
      ? respond('markdown', 'Not found. This folder is no longer shared.\n', 404)
      : respond('html', notFoundHtml(), 404)
  const link = `${process.env.APP_URL ?? 'http://localhost:5173'}/s/${path.args.token}`
  return wantsMarkdown
    ? respond('markdown', sharedMarkdown(folder, link))
    : respond('html', sharedHtml(folder, link))
})
