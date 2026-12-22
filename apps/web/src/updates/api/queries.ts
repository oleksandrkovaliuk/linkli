import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { pageQuery } from '@/lib/use-infinite-scroll'

export type FeedFilter = 'all' | 'new' | 'changed'

export const firstFeedQuery = (filter: FeedFilter, collectionId?: Id<'collections'>) =>
  pageQuery(api.posts.feed, { filter, collectionId })
