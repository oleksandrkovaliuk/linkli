import { v } from 'convex/values'
import { api } from './_generated/api'
import type { Id } from './_generated/dataModel'
import { httpAction, internalMutation, query, type QueryCtx } from './_generated/server'
import { assertOwner, authedMutation, authedQuery } from './lib/auth'
import { notFoundHtml, sharedHtml, sharedMarkdown, sharedPathOf } from './lib/sharedPage'
import { isShareable, newToken, readShared, shareOf, stopSharing } from './lib/shares'

/* None of this can be undone with ⌘Z: that would bring back a link someone meant to kill. */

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

/** The old link stops working at once. */
export const resetLink = authedMutation({
  args: ofCollection,
  handler: async (ctx, { collectionId }) => {
    await assertOwnFolder(ctx, collectionId, ctx.user._id)
    const share = await shareOf(ctx, collectionId)
    if (share) await ctx.db.patch(share._id, { token: newToken() })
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
