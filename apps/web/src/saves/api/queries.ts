import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { firstPageQuery } from '@/lib/use-infinite-scroll'

export const firstSavesQuery = (collectionId?: Id<'collections'>) =>
  firstPageQuery(api.saves.list, { collectionId })
