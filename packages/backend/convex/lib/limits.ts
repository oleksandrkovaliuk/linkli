import { DAY, HOUR, MINUTE, RateLimiter } from '@convex-dev/rate-limiter'
import { LIMITS } from '@linkly/shared'
import { ConvexError } from 'convex/values'
import { components } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { cut, oneLine } from './text'

export const MAX_HOURLY = 3
/** Firecrawl's free plan has 1,000 a month; the rest is for pages it charges for but we don't count. */
export const SHARED_BROWSER_CHECKS = 900
/** Links are unlimited as far as anyone will notice; this only stops abuse. */
export const MAX_LINKS = 10_000
const TITLE_LENGTH = 300
export const URL_LENGTH = 8000

const LOOKUPS_AT_ONCE = 500

export const limits = new RateLimiter(components.rateLimiter, {
  /** Everything a person changes. Nobody clicks this fast. */
  changes: { kind: 'token bucket', rate: 300, period: MINUTE, capacity: 600 },
  /** Sites we open because someone saved or followed a link: nobody gets to aim us at a site. */
  lookups: { kind: 'token bucket', rate: 200, period: HOUR, capacity: LOOKUPS_AT_ONCE },
  previews: { kind: 'token bucket', rate: 600, period: HOUR },
  checkNow: { kind: 'fixed window', rate: 1, period: 10 * MINUTE },
  detect: { kind: 'token bucket', rate: 30, period: HOUR },
  /** Resend's free plan sends 100 a day: this leaves half of them for recaps. */
  alerts: { kind: 'fixed window', rate: 50, period: DAY },
  alertsEach: { kind: 'fixed window', rate: 20, period: DAY },
  recapNow: { kind: 'token bucket', rate: 3, period: HOUR },
  recapNowDaily: { kind: 'fixed window', rate: 6, period: DAY },
  /** For everyone together, so that trying emails out can't use up the ones for real recaps. */
  recapsNow: { kind: 'fixed window', rate: 20, period: DAY },
})

export function tooMany(message: string) {
  return new ConvexError({ code: 'LIMIT', message })
}

export const minutes = (ms: number) => {
  const n = Math.max(1, Math.ceil(ms / MINUTE))
  return n === 1 ? 'a minute' : `${n} minutes`
}

export async function takeChange(ctx: MutationCtx, userId: Id<'users'>) {
  const { ok } = await limits.limit(ctx, 'changes', { key: userId })
  if (!ok) throw tooMany('That was a lot at once. Try again in a minute')
}

export async function takeLookups(ctx: MutationCtx, userId: Id<'users'>, count = 1) {
  // The limiter throws an error of its own for a count that could never fit.
  if (count > LOOKUPS_AT_ONCE) throw tooMany(`That's a lot of sites. Pick up to ${LOOKUPS_AT_ONCE}`)
  const { ok, retryAfter } = await limits.limit(ctx, 'lookups', { key: userId, count })
  if (!ok) throw tooMany(`That's a lot of sites. Try again in ${minutes(retryAfter)}`)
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

/** Others see these, and read many at once: only ever one line, and no longer than anyone needs. */
export const shortTitle = (title: string | undefined) => cut(oneLine(title ?? ''), TITLE_LENGTH)
export const shortName = (name: string) => cut(oneLine(name), LIMITS.nameLength)

export function assertUrlLength(url: string) {
  if (url.length > URL_LENGTH) throw tooMany('That link is too long to save')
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
