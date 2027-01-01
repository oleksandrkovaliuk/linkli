import { customCtx, customMutation, customQuery } from 'convex-helpers/server/customFunctions'
import { ConvexError } from 'convex/values'
import { mutation, query, type MutationCtx, type QueryCtx } from '../_generated/server'
import { takeChange } from './limits'
import { recording, remember } from './undo'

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
  customCtx(async (ctx) => {
    const user = await currentUser(ctx)
    await takeChange(ctx, user._id)
    return { user }
  }),
)

/** An authedMutation that ⌘Z takes back. `undo` says what was done, for "Undone: moved".
 * `final` marks the calls that must not be taken back. */
export const undoableMutation = customMutation(mutation, {
  args: {},
  input: async (
    ctx,
    _args,
    { undo, final }: { undo: (args: any) => string; final?: (args: any) => boolean },
  ) => {
    const user = await currentUser(ctx)
    await takeChange(ctx, user._id)
    const { ctx: recorded, steps } = recording(ctx)
    return {
      ctx: { user, db: recorded.db, scheduler: recorded.scheduler },
      args: {},
      onSuccess: ({ args }: { args: Record<string, unknown> }) =>
        remember(ctx, user._id, undo(args), steps, !!final?.(args)),
    }
  },
})

export function assertOwner(doc: { user_id: string } | null, userId: string): asserts doc {
  if (!doc || doc.user_id !== userId) throw new ConvexError({ code: 'NOT_FOUND' })
}
