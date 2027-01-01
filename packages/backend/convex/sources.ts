import { hostOf, nextCheckAt, normalizeUrl } from '@linkly/shared'
import { ConvexError, v } from 'convex/values'
import { internal } from './_generated/api'
import { action, internalMutation } from './_generated/server'
import { assertOwner, authedMutation, authedQuery, undoableMutation } from './lib/auth'
import { detectSource, followSource, removeSource } from './lib/follow'
import { storedPreview } from './lib/pages'
import { refusal } from './lib/open'
import { limits, MAX_HOURLY, minutes, takeLookups, tooMany } from './lib/limits'
import { cadence, sourceKind } from './schema'

export const list = authedQuery({
  args: {},
  handler: async (ctx) => {
    const sources = await ctx.db
      .query('sources')
      .withIndex('by_user', (q) => q.eq('user_id', ctx.user._id))
      .collect()
    const listed = await Promise.all(
      sources.map(async (s) => ({ ...s, preview: await storedPreview(ctx, s.url) })),
    )
    return listed.sort((a, b) => a.title.localeCompare(b.title))
  },
})

export const detect = action({
  args: { url: v.string() },
  handler: async (ctx, { url }) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new ConvexError({ code: 'UNAUTHENTICATED' })
    await ctx.runMutation(internal.sources.takeDetect, { key: identity.subject })
    const detected = await detectSource(url)
    if (!detected)
      throw new ConvexError({
        code: 'UNREACHABLE',
        message: refusal(normalizeUrl(url)) ?? `Couldn't open ${hostOf(normalizeUrl(url))}`,
      })
    const { articleTitle: _, ...rest } = detected
    return rest
  },
})

export const takeDetect = internalMutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const { ok, retryAfter } = await limits.limit(ctx, 'detect', { key })
    if (!ok) throw tooMany(`That's a lot of sites. Try again in ${minutes(retryAfter)}`)
  },
})

export const add = undoableMutation({
  undo: () => 'followed',
  args: {
    url: v.string(),
    title: v.string(),
    watches: v.array(
      v.object({
        kind: sourceKind,
        watchUrl: v.string(),
        /** What it is of, when that isn't the address above: new posts are often of the whole site. */
        url: v.optional(v.string()),
        title: v.optional(v.string()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    await takeLookups(ctx, ctx.user._id, args.watches.length)
    let added = 0
    for (const { kind, watchUrl, url = args.url, title = args.title } of args.watches)
      added += await followSource(ctx, ctx.user._id, {
        url,
        title,
        watches: [{ kind, watchUrl }],
      })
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
      // One that was off has not been checked since.
      await ctx.db.patch(id, muted ? { muted } : { muted, next_check_at: Date.now() })
    }
  },
})

export const setAlert = undoableMutation({
  undo: ({ alert }) => (alert ? 'emails on' : 'emails off'),
  args: { ids: v.array(v.id('sources')), alert: v.boolean() },
  handler: async (ctx, { ids, alert }) => {
    for (const id of ids) {
      const source = await ctx.db.get(id)
      assertOwner(source, ctx.user._id)
      // A quiet site is checked more often again once someone waits for it.
      const next = nextCheckAt({ ...source, alert }, Date.now(), source.error_count)
      await ctx.db.patch(id, { alert, next_check_at: Math.min(next, source.next_check_at) })
    }
  },
})

/** How often a page is checked. Feeds and sitemaps keep their own pace. */
export const setEvery = undoableMutation({
  undo: () => 'check schedule',
  args: { id: v.id('sources'), every: cadence },
  handler: async (ctx, { id, every }) => {
    const source = await ctx.db.get(id)
    assertOwner(source, ctx.user._id)
    if (source.kind !== 'page') throw new ConvexError({ code: 'INVALID' })
    if (every === 'hour') {
      if (source.rendered) throw tooMany('This page needs a browser to open, so daily is the most')
      const sources = await ctx.db
        .query('sources')
        .withIndex('by_user', (q) => q.eq('user_id', ctx.user._id))
        .collect()
      if (sources.filter((s) => s.every === 'hour' && s._id !== id).length >= MAX_HOURLY)
        throw tooMany(`You can check up to ${MAX_HOURLY} pages every hour`)
    }
    const next = nextCheckAt({ ...source, every }, source.last_checked_at ?? Date.now(), 0)
    await ctx.db.patch(id, { every, next_check_at: Math.min(next, source.next_check_at) })
  },
})

export const checkNow = authedMutation({
  args: { ids: v.array(v.id('sources')) },
  handler: async (ctx, { ids }) => {
    let started = 0
    let wait = 0
    for (const id of ids) {
      assertOwner(await ctx.db.get(id), ctx.user._id)
      const { ok, retryAfter } = await limits.limit(ctx, 'checkNow', { key: id })
      if (!ok) {
        wait = Math.max(wait, retryAfter)
        continue
      }
      await ctx.scheduler.runAfter(0, internal.crawler.check, { sourceId: id })
      started += 1
    }
    if (started === 0) throw tooMany(`Checked a moment ago. Try again in ${minutes(wait)}`)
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
