import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { infiniteQueryOptions } from '@tanstack/react-query'
import { publicConvex } from '@/api/query-client'

/** How a folder of theirs is shared. */
export const shareQuery = (collectionId: Id<'collections'>) =>
  convexQuery(api.shares.get, { collectionId })

/** Someone's shared folder. Asked without a session, which visitors may not have. */
export const sharedFolderQuery = (token: string) =>
  infiniteQueryOptions({
    queryKey: ['shared-folder', token],
    queryFn: ({ pageParam }) => publicConvex.query(api.shares.view, { token, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last && last.page < last.pages ? last.page + 1 : undefined),
    staleTime: 60_000,
  })
