import { customCtx, customMutation, customQuery } from 'convex-helpers/server/customFunctions'
import { ConvexError } from 'convex/values'
import { mutation, query, type MutationCtx, type QueryCtx } from '../_generated/server'

async function currentUser(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity()
  if (!identity) throw new ConvexError({ code: 'UNAUTHENTICATED' })
  const user = await ctx.db
    .query('users')
    .withIndex('by_clerk_id', (q) => q.eq('clerk_id', identity.subject))
    .unique()
  if (!user) throw new ConvexError({ code: 'USER_NOT_SYNCED' })
  return user
}

export const authedQuery = customQuery(
  query,
  customCtx(async (ctx) => ({ user: await currentUser(ctx) })),
)

export const authedMutation = customMutation(
  mutation,
  customCtx(async (ctx) => ({ user: await currentUser(ctx) })),
)

export function assertOwner(doc: { user_id: string } | null, userId: string): asserts doc {
  if (!doc || doc.user_id !== userId) throw new ConvexError({ code: 'NOT_FOUND' })
}
