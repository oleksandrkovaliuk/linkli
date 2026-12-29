import { LIMITS, monthOf, nextMonth } from '@linkly/shared'
import { v } from 'convex/values'
import type { Id } from './_generated/dataModel'
import { internalMutation, type MutationCtx, type QueryCtx } from './_generated/server'
import { authedQuery } from './lib/auth'
import { MAX_LINKS, SHARED_BROWSER_CHECKS } from './lib/limits'

/** Without a person, everyone's together. */
function checksOf(ctx: QueryCtx | MutationCtx, userId: Id<'users'> | undefined, month: string) {
  return ctx.db
    .query('browser_checks')
    .withIndex('by_user_month', (q) => q.eq('user_id', userId).eq('month', month))
    .unique()
}

async function count(ctx: MutationCtx, userId: Id<'users'> | undefined, by: 1 | -1) {
  const month = monthOf(Date.now())
  const row = await checksOf(ctx, userId, month)
  if (row) await ctx.db.patch(row._id, { used: Math.max(0, row.used + by) })
  else if (by > 0) await ctx.db.insert('browser_checks', { user_id: userId, month, used: 1 })
}

export const mine = authedQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const sources = await ctx.db
      .query('sources')
      .withIndex('by_user', (q) => q.eq('user_id', ctx.user._id))
      .collect()
    const checks = await checksOf(ctx, ctx.user._id, monthOf(now))
    return {
      following: { used: sources.length, limit: LIMITS.following },
      browserChecks: { used: checks?.used ?? 0, limit: LIMITS.browserChecks },
      resetsAt: nextMonth(now),
    }
  },
})

export const links = authedQuery({
  args: {},
  handler: async (ctx) => {
    const saves = await ctx.db
      .query('saves')
      .withIndex('by_user', (q) => q.eq('user_id', ctx.user._id))
      .take(MAX_LINKS)
    return saves.length
  },
})

/** Takes one browser check, or says whose have run out and when there will be more. */
export const takeCheck = internalMutation({
  args: { userId: v.id('users') },
  handler: async (ctx, { userId }) => {
    const now = Date.now()
    const own = await checksOf(ctx, userId, monthOf(now))
    if ((own?.used ?? 0) >= LIMITS.browserChecks)
      return { ok: false as const, spent: 'own' as const, until: nextMonth(now) }
    const everyone = await checksOf(ctx, undefined, monthOf(now))
    if ((everyone?.used ?? 0) >= SHARED_BROWSER_CHECKS)
      return { ok: false as const, spent: 'shared' as const, until: nextMonth(now) }
    await count(ctx, userId, 1)
    await count(ctx, undefined, 1)
    return { ok: true as const }
  },
})

/** For a check that never opened the page, because our provider had none left. */
export const returnCheck = internalMutation({
  args: { userId: v.id('users') },
  handler: async (ctx, { userId }) => {
    await count(ctx, userId, -1)
    await count(ctx, undefined, -1)
  },
})
