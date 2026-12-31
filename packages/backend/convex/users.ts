import { nextLocalHour } from '@linkly/shared'
import { v } from 'convex/values'
import type { Doc } from './_generated/dataModel'
import { internal } from './_generated/api'
import { internalMutation, mutation, query } from './_generated/server'
import { authedMutation } from './lib/auth'

export const RECAP_HOUR = 8

export const nextRecap = (user: Pick<Doc<'users'>, 'timezone' | 'recap_off'>, now = Date.now()) =>
  user.recap_off || !user.timezone ? undefined : nextLocalHour(RECAP_HOUR, user.timezone, now)

export const me = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) return null
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerk_id', identity.subject))
      .unique()
    if (!user) return null
    const { email_token: _, ...rest } = user
    return rest
  },
})

export const sync = mutation({
  /** The browser's, so that a morning recap comes in the morning. */
  args: { timezone: v.optional(v.string()) },
  handler: async (ctx, { timezone }) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) return null
    const data = {
      clerk_id: identity.subject,
      name: identity.name ?? null,
      email: identity.email?.toLowerCase() ?? null,
      last_name: identity.familyName ?? null,
      first_name: identity.givenName ?? null,
      image_url: identity.pictureUrl ?? null,
    }
    const existing = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerk_id', identity.subject))
      .unique()
    const moved = timezone !== undefined && timezone !== existing?.timezone && isTimezone(timezone)
    const mail = {
      ...(moved
        ? { timezone, recap_at: nextRecap({ timezone, recap_off: existing?.recap_off }) }
        : {}),
      ...(existing?.email_token ? {} : { email_token: crypto.randomUUID() }),
    }
    if (existing) {
      await ctx.db.patch(existing._id, { ...data, ...mail })
      return existing._id
    }
    return ctx.db.insert('users', { ...data, ...mail })
  },
})

function isTimezone(name: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: name })
    return true
  } catch {
    return false
  }
}

export const setRecap = authedMutation({
  args: { on: v.boolean() },
  handler: async (ctx, { on }) => {
    await ctx.db.patch(ctx.user._id, {
      recap_off: !on,
      recap_at: nextRecap({ ...ctx.user, recap_off: !on }),
    })
  },
})

/** Ends the account. What it held goes right after, in as many steps as it takes. */
export const erase = authedMutation({
  args: {},
  handler: async (ctx) => {
    await ctx.db.delete(ctx.user._id)
    await ctx.scheduler.runAfter(0, internal.users.eraseRest, { userId: ctx.user._id })
  },
})

/** Rows of each kind that one step erases, to stay within what a mutation may do. An undo can be 1 MB. */
const ERASED_AT_ONCE = { many: 500, some: 100, undos: 5 }

export const eraseRest = internalMutation({
  args: { userId: v.id('users') },
  handler: async (ctx, { userId }) => {
    // Saves before sources: a link still being looked into would follow its site again.
    const saves = await ctx.db
      .query('saves')
      .withIndex('by_user', (q) => q.eq('user_id', userId))
      .take(ERASED_AT_ONCE.many)
    const sources = await ctx.db
      .query('sources')
      .withIndex('by_user', (q) => q.eq('user_id', userId))
      .take(ERASED_AT_ONCE.some)
    const posts = await ctx.db
      .query('posts')
      .withIndex('by_user_at', (q) => q.eq('user_id', userId))
      .take(ERASED_AT_ONCE.many)
    const collections = await ctx.db
      .query('collections')
      .withIndex('by_user', (q) => q.eq('user_id', userId))
      .take(ERASED_AT_ONCE.some)
    const shares = await ctx.db
      .query('shares')
      .withIndex('by_user', (q) => q.eq('user_id', userId))
      .take(ERASED_AT_ONCE.some)
    const follows = await ctx.db
      .query('folder_follows')
      .withIndex('by_user_share', (q) => q.eq('user_id', userId))
      .take(ERASED_AT_ONCE.some)
    const undos = await ctx.db
      .query('undos')
      .withIndex('by_user', (q) => q.eq('user_id', userId))
      .take(ERASED_AT_ONCE.undos)
    const checks = await ctx.db
      .query('browser_checks')
      .withIndex('by_user_month', (q) => q.eq('user_id', userId))
      .take(ERASED_AT_ONCE.some)
    const rows = [
      ...shares,
      ...follows,
      ...saves,
      ...sources,
      ...posts,
      ...collections,
      ...undos,
      ...checks,
    ]
    if (rows.length === 0) return
    for (const row of rows) await ctx.db.delete(row._id)
    for (const { _id } of shares)
      await ctx.scheduler.runAfter(0, internal.shares.dropFollowers, { shareId: _id })
    for (const { _id } of sources)
      await ctx.scheduler.runAfter(0, internal.crawler.forget, { sourceId: _id })
    await ctx.scheduler.runAfter(0, internal.users.eraseRest, { userId })
  },
})
