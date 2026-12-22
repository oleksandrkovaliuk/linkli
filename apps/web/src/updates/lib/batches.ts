import type { api } from '@linkly/backend/api'
import type { FunctionReturnType } from 'convex/server'
import { startOfDay } from '../../lib/day-groups'

export type Post = FunctionReturnType<typeof api.posts.feed>['page'][number]

/** What one site brought in one day, shown as a single row. */
export type Batch = { _id: string; at: number; source: Post['source']; posts: Post[] }
export type Entry = Post | Batch

/** Fewer than this stay rows of their own. */
const BATCH_MIN = 3

export const isBatch = (entry: Entry): entry is Batch => 'posts' in entry

export const postsOf = (entry: Entry): Post[] => (isBatch(entry) ? entry.posts : [entry])

/** Puts a site's posts of one day together, in the place of the newest. `posts` is newest first. */
export function groupBatches(posts: Post[]): Entry[] {
  const batches = new Map<string, Batch>()
  for (const post of posts) {
    const id = `batch-${post.source._id}-${startOfDay(post.at)}`
    const batch = batches.get(id)
    if (batch) batch.posts.push(post)
    else batches.set(id, { _id: id, at: post.at, source: post.source, posts: [post] })
  }
  // A Map keeps the order of the newest posts, but a small batch's posts go back to their places.
  return [...batches.values()]
    .flatMap<Entry>((batch) => (batch.posts.length < BATCH_MIN ? batch.posts : [batch]))
    .sort((a, b) => b.at - a.at)
}
