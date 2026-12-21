import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'

export const savesQuery = (collectionId?: Id<'collections'>) =>
  convexQuery(api.saves.list, collectionId ? { collectionId } : {})
