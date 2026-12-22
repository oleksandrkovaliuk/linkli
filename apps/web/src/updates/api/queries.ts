import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { firstPageQuery } from '@/lib/use-infinite-scroll'
import type { Batch } from '../lib/batches'

export type FeedFilter = 'all' | 'new' | 'changed'

export const feedArgs = (filter: FeedFilter, collectionId?: Id<'collections'>) => ({
  filter,
  collectionId,
  offset: new Date().getTimezoneOffset(),
})

export const firstFeedQuery = (filter: FeedFilter, collectionId?: Id<'collections'>) =>
  firstPageQuery(api.posts.feed, feedArgs(filter, collectionId))

/** The posts of a batch. Not part of the list: asked for once its row is pointed at, or opened. */
export const firstBatchQuery = ({ batch }: Batch) => firstPageQuery(api.posts.inBatch, { batch })
