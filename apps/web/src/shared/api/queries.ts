import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { infiniteQueryOptions, queryOptions, type QueryClient } from '@tanstack/react-query'
import { publicConvex } from '@/api/query-client'
import { ensureSignedIn } from '@/lib/auth-gate'

/** How a folder of theirs is shared. */
export const shareQuery = (collectionId: Id<'collections'>) =>
  convexQuery(api.shares.get, { collectionId })

/** Other people's folders they follow. */
export const followedFoldersQuery = () => convexQuery(api.shares.followed, {})

/** Followed folders with links not seen yet. */
export const folderNewsQuery = () => convexQuery(api.shares.news, {})

export const standingQuery = (token: string) => convexQuery(api.shares.standing, { token })

/** Whether the one looking at a public page is signed in. */
export const sessionQuery = () =>
  queryOptions({
    queryKey: ['session'],
    queryFn: ({ client }) => ensureSignedIn(client),
    staleTime: Infinity,
  })

/** ms. Someone whose sign-in can't be checked still gets to read the folder. */
const PATIENCE = 3000

async function fetchStanding(client: QueryClient, token: string) {
  if (await client.ensureQueryData(sessionQuery()))
    await client.ensureQueryData(standingQuery(token))
}

/** Waits to know who is looking, so the page opens on what they can do with it and doesn't change after. */
export const settleStanding = (client: QueryClient, token: string) =>
  Promise.race([
    fetchStanding(client, token).catch(() => {}),
    new Promise<void>((resolve) => setTimeout(resolve, PATIENCE)),
  ])

/** Someone's shared folder. Asked without a session, which visitors may not have. */
export const sharedFolderQuery = (token: string) =>
  infiniteQueryOptions({
    queryKey: ['shared-folder', token],
    queryFn: ({ pageParam }) => publicConvex.query(api.shares.view, { token, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last && last.page < last.pages ? last.page + 1 : undefined),
    // Someone comes to see what is new, so only a page fetched this moment will do.
    staleTime: 5_000,
  })
