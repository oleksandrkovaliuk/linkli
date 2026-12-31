import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { useMutation } from '@tanstack/react-query'
import type { OptimisticLocalStore } from 'convex/browser'
import type { FunctionReturnType } from 'convex/server'

type SavesPage = FunctionReturnType<typeof api.saves.list>
type Save = SavesPage['page'][number]

/** Changes these saves in every list on screen; null takes them out. */
function patchLists(
  store: OptimisticLocalStore,
  ids: Id<'saves'>[],
  patch: (save: Save) => Save | null,
) {
  const set = new Set<string>(ids)
  for (const { args, value } of store.getAllQueries(api.saves.list)) {
    if (!value) continue
    store.setQuery(api.saves.list, args, {
      ...value,
      page: value.page.flatMap((save) => (set.has(save._id) ? (patch(save) ?? []) : [save])),
    })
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
  const fn = useConvexMutation(api.saves.setRead).withOptimisticUpdate((store, { ids, read }) =>
    patchLists(store, ids, (s) => ({ ...s, read_at: read ? Date.now() : undefined })),
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't update" } })
}

export function useSetNoteMutation() {
  const fn = useConvexMutation(api.saves.setNote).withOptimisticUpdate((store, { id, note }) =>
    patchLists(store, [id], (s) => ({ ...s, note: note.trim() || undefined })),
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't save the note" } })
}

export function useSnoozeSavesMutation() {
  const fn = useConvexMutation(api.saves.snooze).withOptimisticUpdate((store, { ids }) =>
    patchLists(store, ids, () => null),
  )
  return useMutation({
    mutationFn: fn,
    meta: { successMessage: 'Snoozed', errorMessage: "Couldn't snooze" },
  })
}

export function useRemoveSavesMutation() {
  const fn = useConvexMutation(api.saves.remove).withOptimisticUpdate((store, { ids }) =>
    patchLists(store, ids, () => null),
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

export function useFollowSavesMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.saves.watch),
    meta: {
      successMessage: 'Looking for what to follow',
      errorMessage: "Couldn't follow it",
    },
  })
}

export function useUnfollowSavesMutation() {
  const fn = useConvexMutation(api.saves.unwatch).withOptimisticUpdate((store, { ids }) =>
    patchLists(store, ids, (s) => ({
      ...s,
      source_url: undefined,
      follow_failed: undefined,
      watch: null,
    })),
  )
  return useMutation({
    mutationFn: fn,
    meta: { successMessage: 'Unfollowed', errorMessage: "Couldn't unfollow it" },
  })
}
