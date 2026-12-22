import { nextLocalHour } from '@linkly/shared'
import { v } from 'convex/values'
import type { Doc } from './_generated/dataModel'
import { mutation, query } from './_generated/server'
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
