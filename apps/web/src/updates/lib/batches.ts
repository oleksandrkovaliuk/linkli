import type { api } from '@linkly/backend/api'
import type { FunctionReturnType } from 'convex/server'

/** A row of Updates: a post, or a batch, which is what one site brought in one day. */
export type Entry = FunctionReturnType<typeof api.posts.feed>['page'][number]
export type Batch = Extract<Entry, { batch: unknown }>
export type Post = Exclude<Entry, Batch>
/** A post in a batch's dialog. */
export type BatchPost = FunctionReturnType<typeof api.posts.inBatch>['page'][number]

export const isBatch = (entry: Entry): entry is Batch => 'batch' in entry

export const unreadOf = (entry: Entry) => (isBatch(entry) ? entry.unread : entry.read_at ? 0 : 1)

/** What to pass to a mutation to change all of these. */
export const targetsOf = (entries: Entry[]) => ({
  ids: entries.flatMap((entry) => (isBatch(entry) ? [] : [entry._id])),
  batches: entries.flatMap((entry) => (isBatch(entry) ? [entry.batch] : [])),
})
