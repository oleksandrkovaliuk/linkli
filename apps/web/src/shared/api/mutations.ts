import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { useMutation } from '@tanstack/react-query'
import { queryClient } from '@/api/query-client'
import { sharedFolderQuery } from './queries'

export function useTurnOnSharingMutation() {
  // The switches show at once. The link follows as soon as the backend has made it.
  const fn = useConvexMutation(api.shares.turnOn).withOptimisticUpdate((store, args) => {
    if (store.getQuery(api.shares.get, args)) return
    store.setQuery(api.shares.get, args, { token: '', anonymous: true, withheld: 0, followers: 0 })
  })
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't share it" } })
}

export function useTurnOffSharingMutation() {
  const fn = useConvexMutation(api.shares.turnOff).withOptimisticUpdate((store, args) =>
    store.setQuery(api.shares.get, args, null),
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't stop sharing it" } })
}

/** The page shows how many follow it, and it isn't live. */
const refreshFolder = (token: string) =>
  queryClient.invalidateQueries({ queryKey: sharedFolderQuery(token).queryKey })

export function useFollowFolderMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.shares.follow),
    onSuccess: (_data, { token }: { token: string }) => refreshFolder(token),
    meta: {
      successMessage: 'Following. It’s under From others',
      errorMessage: "Couldn't follow it",
    },
  })
}

export function useMarkFolderSeenMutation() {
  const fn = useConvexMutation(api.shares.markSeen).withOptimisticUpdate((store, { token }) => {
    const news = store.getQuery(api.shares.news, {})
    if (!news?.some((row) => row.token === token)) return
    store.setQuery(
      api.shares.news,
      {},
      news.filter((row) => row.token !== token),
    )
    const count = store.getQuery(api.posts.unreadCount, {})
    if (count) store.setQuery(api.posts.unreadCount, {}, count - 1)
  })
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't mark it as seen" } })
}

export function useUnfollowFolderMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.shares.unfollow),
    onSuccess: (_data, { token }: { token: string }) => refreshFolder(token),
    meta: { successMessage: 'Unfollowed', errorMessage: "Couldn't unfollow it" },
  })
}

export function useResetLinkMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.shares.resetLink),
    meta: {
      successMessage: 'New link made. The old one is dead',
      errorMessage: "Couldn't reset the link",
    },
  })
}

export function useSetAnonymousMutation() {
  const fn = useConvexMutation(api.shares.setAnonymous).withOptimisticUpdate(
    (store, { collectionId, anonymous }) => {
      const share = store.getQuery(api.shares.get, { collectionId })
      if (share) store.setQuery(api.shares.get, { collectionId }, { ...share, anonymous })
    },
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't change it" } })
}
