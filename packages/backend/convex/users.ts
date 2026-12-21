import { mutation, query } from './_generated/server'

export const me = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) return null
    return ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerk_id', identity.subject))
      .unique()
  },
})

export const sync = mutation({
  args: {},
  handler: async (ctx) => {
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
    if (existing) {
      await ctx.db.patch(existing._id, data)
      return existing._id
    }
    return ctx.db.insert('users', data)
  },
})
