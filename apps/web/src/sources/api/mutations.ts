import { useConvexAction, useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { useMutation } from '@tanstack/react-query'

export function useDetectSourceMutation() {
  return useMutation({
    mutationFn: useConvexAction(api.sources.detect),
    meta: { errorMessage: "Couldn't read that site" },
  })
}

export function useAddSourceMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.sources.add),
    meta: {
      successMessage: 'Following. First check is running',
      errorMessage: "Couldn't follow that site",
    },
  })
}

export function useSetSourceMutedMutation() {
  const fn = useConvexMutation(api.sources.setMuted).withOptimisticUpdate(
    (store, { ids, muted }) => {
      const list = store.getQuery(api.sources.list, {})
      if (list)
        store.setQuery(
          api.sources.list,
          {},
          list.map((s) => (ids.includes(s._id) ? { ...s, muted } : s)),
        )
    },
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't update the source" } })
}

export function useSetSourceAlertMutation() {
  const fn = useConvexMutation(api.sources.setAlert).withOptimisticUpdate(
    (store, { ids, alert }) => {
      const list = store.getQuery(api.sources.list, {})
      if (list)
        store.setQuery(
          api.sources.list,
          {},
          list.map((s) => (ids.includes(s._id) ? { ...s, alert } : s)),
        )
    },
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't change its emails" } })
}

export function useSetSourceEveryMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.sources.setEvery),
    meta: { errorMessage: "Couldn't change how often it's checked" },
  })
}

export function useCheckSourceMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.sources.checkNow),
    meta: { successMessage: 'Checking now', errorMessage: "Couldn't check it" },
  })
}

export function useRemoveSourceMutation() {
  const fn = useConvexMutation(api.sources.remove).withOptimisticUpdate((store, { ids }) => {
    const list = store.getQuery(api.sources.list, {})
    if (list)
      store.setQuery(
        api.sources.list,
        {},
        list.filter((s) => !ids.includes(s._id)),
      )
  })
  return useMutation({
    mutationFn: fn,
    meta: { successMessage: 'Unfollowed', errorMessage: "Couldn't unfollow" },
  })
}
