import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'

export const collectionsQuery = () => convexQuery(api.collections.list, {})

export const collectionNewsQuery = (collectionId: Id<'collections'>) =>
  convexQuery(api.posts.collectionNews, { collectionId })
