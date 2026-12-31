import { DAY, HOUR, MINUTE, RateLimiter } from '@convex-dev/rate-limiter'
import { LIMITS } from '@linkly/shared'
import { ConvexError } from 'convex/values'
import { components } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'

export const MAX_HOURLY = 3
/** Firecrawl's free plan has 1,000 a month; the rest is for pages it charges for but we don't count. */
export const SHARED_BROWSER_CHECKS = 900
/** Links are unlimited as far as anyone will notice; this only stops abuse. */
export const MAX_LINKS = 10_000

export const limits = new RateLimiter(components.rateLimiter, {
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

/** Someone who had more before there was this limit keeps them, but can't add any. */
export async function assertRoomToFollow(ctx: QueryCtx, userId: Id<'users'>, adding: number) {
  const sources = await ctx.db
    .query('sources')
    .withIndex('by_user', (q) => q.eq('user_id', userId))
    .collect()
  if (sources.length + adding > LIMITS.following)
    throw tooMany(
      `You’re following ${sources.length} of ${LIMITS.following}. Unfollow something to make room`,
    )
}

/** Someone's own words, ready to store. Undefined when there are none left. */
export function ownWords(text: string): string | undefined {
  const words = text.trim()
  if (words.length > LIMITS.noteLength)
    throw tooMany(`That’s ${words.length} characters, and ${LIMITS.noteLength} is the most`)
  return words || undefined
}

export async function assertRoomToSave(ctx: QueryCtx, userId: Id<'users'>, adding: number) {
  const saves = await ctx.db
    .query('saves')
    .withIndex('by_user', (q) => q.eq('user_id', userId))
    .take(MAX_LINKS)
  if (saves.length + adding > MAX_LINKS)
    throw tooMany(`You have ${saves.length} links, which is as many as Linkli can hold`)
}
