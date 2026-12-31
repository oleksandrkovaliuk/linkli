import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Doc, Id } from '@linkly/backend/data-model'
import { useMutation } from '@tanstack/react-query'
import type { OptimisticLocalStore } from 'convex/browser'

export function useCreateCollectionMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.collections.create),
    meta: { errorMessage: "Couldn't create the folder" },
  })
}

export function useRemoveCollectionMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.collections.remove),
    meta: { successMessage: 'Folder removed', errorMessage: "Couldn't remove it" },
  })
}

/** Changes a folder in the list right away. */
function patchCollection(
  store: OptimisticLocalStore,
  id: Id<'collections'>,
  patch: Partial<Doc<'collections'>>,
) {
  const list = store.getQuery(api.collections.list, {})
  if (!list) return
  store.setQuery(
    api.collections.list,
    {},
    list.map((c) => (c._id === id ? { ...c, ...patch } : c)),
  )
}

export function useDescribeCollectionMutation() {
  const fn = useConvexMutation(api.collections.describe).withOptimisticUpdate(
    (store, { id, description }) =>
      patchCollection(store, id, { description: description.trim() || undefined }),
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't save the description" } })
}

export function useRenameCollectionMutation() {
  const fn = useConvexMutation(api.collections.rename).withOptimisticUpdate((store, { id, name }) =>
    patchCollection(store, id, { name: name.trim() }),
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't rename it" } })
}
