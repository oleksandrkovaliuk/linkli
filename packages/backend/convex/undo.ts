import { v } from 'convex/values'
import { authedMutation } from './lib/auth'
import { lastEntry, revert } from './lib/undo'

/** Takes back the last thing you did, wherever you did it. `undone` is false for what can't be taken back; the
 * next undo then reaches past it. */
export const last = authedMutation({
  args: {
    /** Only if it was about this document. */
    about: v.optional(v.string()),
  },
  handler: async (ctx, { about }) => {
    const entry = await lastEntry(ctx, ctx.user._id)
    if (!entry || (about && !entry.steps?.includes(about))) return null
    await revert(ctx, entry)
    return { label: entry.label, undone: !!entry.steps }
  },
})
