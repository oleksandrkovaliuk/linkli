import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import type { FunctionReturnType } from 'convex/server'
import { infiniteQueryOptions, queryOptions, type QueryClient } from '@tanstack/react-query'
import { publicConvex } from '@/api/query-client'
import { collectionsQuery } from '@/collections/api/queries'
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

type Folders = FunctionReturnType<typeof api.collections.list>
type Followed = FunctionReturnType<typeof api.shares.followed>
type Standing = NonNullable<FunctionReturnType<typeof api.shares.standing>>

/** What a folder is to them, from lists the browser keeps between visits. Undefined without those. */
export function listedStanding(client: QueryClient, token: string): Standing | undefined {
  const folders = client.getQueryData<Folders>(collectionsQuery().queryKey)
  const followed = client.getQueryData<Followed>(followedFoldersQuery().queryKey)
  if (!folders || !followed) return
  return {
    ownId: folders.find((folder) => folder.shareToken === token)?._id ?? null,
    isFollowing: followed.some((folder) => folder.token === token),
    seenAt: null,
  }
}

/** ms. Someone whose sign-in can't be checked still gets to read the folder. */
const PATIENCE = 3000

async function fetchStanding(client: QueryClient, token: string) {
  if (await client.ensureQueryData(sessionQuery()))
    await client.ensureQueryData(standingQuery(token))
}

/** Waits to know who is looking, so the page opens on what they can do with it and doesn't change after. */
export async function settleStanding(client: QueryClient, token: string) {
  if (listedStanding(client, token)) return
  await Promise.race([
    fetchStanding(client, token).catch(() => {}),
    new Promise<void>((resolve) => setTimeout(resolve, PATIENCE)),
  ])
}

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
