import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { useMutation } from '@tanstack/react-query'
import type { OptimisticLocalStore } from 'convex/browser'

function dropFromLists(store: OptimisticLocalStore, ids: Id<'saves'>[]) {
  const set = new Set<string>(ids)
  for (const { args, value } of store.getAllQueries(api.saves.list)) {
    if (value)
      store.setQuery(
        api.saves.list,
        args,
        value.filter((save) => !set.has(save._id)),
      )
  }
}

export function useSaveLinkMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.saves.save),
    meta: { successMessage: 'Saved to Read later', errorMessage: "Couldn't save that link" },
  })
}

export function useMoveSavesMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.saves.move),
    meta: { successMessage: 'Moved', errorMessage: "Couldn't move" },
  })
}

export function useSetSavesReadMutation() {
  const fn = useConvexMutation(api.saves.setRead).withOptimisticUpdate((store, { ids, read }) => {
    const set = new Set<string>(ids)
    for (const { args, value } of store.getAllQueries(api.saves.list)) {
      if (value)
        store.setQuery(
          api.saves.list,
          args,
          value.map((s) => (set.has(s._id) ? { ...s, read_at: read ? Date.now() : undefined } : s)),
        )
    }
  })
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't update" } })
}

export function useSnoozeSavesMutation() {
  const fn = useConvexMutation(api.saves.snooze).withOptimisticUpdate((store, { ids }) =>
    dropFromLists(store, ids),
  )
  return useMutation({
    mutationFn: fn,
    meta: { successMessage: 'Snoozed', errorMessage: "Couldn't snooze" },
  })
}

export function useRemoveSavesMutation() {
  const fn = useConvexMutation(api.saves.remove).withOptimisticUpdate((store, { ids }) =>
    dropFromLists(store, ids),
  )
  return useMutation({
    mutationFn: fn,
    meta: { successMessage: 'Removed', errorMessage: "Couldn't remove" },
  })
}

export function useAddLinksMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.saves.saveMany),
    meta: { errorMessage: "Couldn't add those links" },
  })
}

export function useWatchSavesMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.saves.watch),
    meta: {
      successMessage: 'Looking for updates. New posts land in Updates.',
      errorMessage: "Couldn't start watching",
    },
  })
}

export function useUnwatchSavesMutation() {
  const fn = useConvexMutation(api.saves.unwatch).withOptimisticUpdate((store, { ids }) => {
    const set = new Set<string>(ids)
    for (const { args, value } of store.getAllQueries(api.saves.list)) {
      if (value)
        store.setQuery(
          api.saves.list,
          args,
          value.map((s) => (set.has(s._id) ? { ...s, source_url: undefined, watch: null } : s)),
        )
    }
  })
  return useMutation({
    mutationFn: fn,
    meta: { successMessage: 'Stopped watching', errorMessage: "Couldn't stop watching" },
  })
}
