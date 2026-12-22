import { DAY, HOUR, MINUTE, RateLimiter } from '@convex-dev/rate-limiter'
import { ConvexError } from 'convex/values'
import { components } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'

/** What one person can follow. */
const MAX_SOURCES = 300
const MAX_PAGES = 50
export const MAX_HOURLY = 3

export const limits = new RateLimiter(components.rateLimiter, {
  /** Firecrawl's free plan has 1,000 a month; the rest is for pages it charges for but we don't count. */
  renders: { kind: 'fixed window', rate: 900, period: 30 * DAY },
  /** So that one person's pages can't use up everyone's. */
  rendersEach: { kind: 'fixed window', rate: 450, period: 30 * DAY },
  checkNow: { kind: 'fixed window', rate: 1, period: 10 * MINUTE },
  detect: { kind: 'token bucket', rate: 30, period: HOUR },
  /** Resend's free plan sends 100 a day: this leaves half of them for recaps. */
  alerts: { kind: 'fixed window', rate: 50, period: DAY },
  alertsEach: { kind: 'fixed window', rate: 20, period: DAY },
  recapNow: { kind: 'token bucket', rate: 3, period: HOUR },
})

export function tooMany(message: string) {
  return new ConvexError({ code: 'LIMIT', message })
}

export const minutes = (ms: number) => {
  const n = Math.max(1, Math.ceil(ms / MINUTE))
  return n === 1 ? 'a minute' : `${n} minutes`
}

export async function assertRoom(ctx: QueryCtx | MutationCtx, userId: Id<'users'>, pages: number) {
  const sources = await ctx.db
    .query('sources')
    .withIndex('by_user', (q) => q.eq('user_id', userId))
    .take(MAX_SOURCES)
  if (sources.length >= MAX_SOURCES) throw tooMany(`You can follow up to ${MAX_SOURCES} sources`)
  if (pages > 0 && sources.filter((s) => s.kind === 'page').length + pages > MAX_PAGES)
    throw tooMany(`You can watch up to ${MAX_PAGES} pages for changes`)
}
