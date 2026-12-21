import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'

export type FeedFilter = 'all' | 'new' | 'changed'

export const feedQuery = (filter: FeedFilter, collectionId?: Id<'collections'>) =>
  convexQuery(api.posts.feed, collectionId ? { filter, collectionId } : { filter })
