import { hostOf, normalizeUrl } from '@linkly/shared'
import { ConvexError, v } from 'convex/values'
import { internal } from './_generated/api'
import { action } from './_generated/server'
import { assertOwner, authedMutation, authedQuery, undoableMutation } from './lib/auth'
import { detectSource, followSource, removeSource } from './lib/follow'
import { sourceKind } from './schema'

export const list = authedQuery({
  args: {},
  handler: async (ctx) => {
    const sources = await ctx.db
      .query('sources')
      .withIndex('by_user', (q) => q.eq('user_id', ctx.user._id))
      .collect()
    return sources.sort((a, b) => a.title.localeCompare(b.title))
  },
})

export const detect = action({
  args: { url: v.string() },
  handler: async (ctx, { url }) => {
    if (!(await ctx.auth.getUserIdentity())) throw new ConvexError({ code: 'UNAUTHENTICATED' })
    const detected = await detectSource(url)
    if (!detected)
      throw new ConvexError({
        code: 'UNREACHABLE',
        message: `Couldn't open ${hostOf(normalizeUrl(url))}`,
      })
    const { articleTitle: _, ...rest } = detected
    return rest
  },
})

export const add = undoableMutation({
  undo: () => 'followed',
  args: {
    url: v.string(),
    title: v.string(),
    watches: v.array(v.object({ kind: sourceKind, watchUrl: v.string() })),
  },
  handler: async (ctx, args) => {
    const added = await followSource(ctx, ctx.user._id, args)
    if (added === 0)
      throw new ConvexError({
        code: 'DUPLICATE',
        message: `You already follow ${args.title.trim() || hostOf(normalizeUrl(args.url))}`,
      })
  },
})

export const setMuted = undoableMutation({
  undo: ({ muted }) => (muted ? 'muted' : 'unmuted'),
  args: { ids: v.array(v.id('sources')), muted: v.boolean() },
  handler: async (ctx, { ids, muted }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.db.patch(id, { muted })
    }
  },
})

export const checkNow = authedMutation({
  args: { ids: v.array(v.id('sources')) },
  handler: async (ctx, { ids }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await ctx.scheduler.runAfter(0, internal.crawler.check, { sourceId: id })
    }
  },
})

export const remove = undoableMutation({
  undo: () => 'unfollowed',
  args: { ids: v.array(v.id('sources')) },
  handler: async (ctx, { ids }) => {
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      await removeSource(ctx, id)
    }
  },
})
