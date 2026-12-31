import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { useMutation } from '@tanstack/react-query'

export function useTurnOnSharingMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.shares.turnOn),
    meta: { errorMessage: "Couldn't share it" },
  })
}

export function useTurnOffSharingMutation() {
  const fn = useConvexMutation(api.shares.turnOff).withOptimisticUpdate((store, args) =>
    store.setQuery(api.shares.get, args, null),
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't stop sharing it" } })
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
