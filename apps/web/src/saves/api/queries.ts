import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { pageQuery } from '@/lib/use-infinite-scroll'

export const firstSavesQuery = (collectionId?: Id<'collections'>) =>
  pageQuery(api.saves.list, { collectionId })
