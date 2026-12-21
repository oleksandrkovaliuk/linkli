import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { useMutation } from '@tanstack/react-query'

export function useCreateCollectionMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.collections.create),
    meta: { errorMessage: "Couldn't create the collection" },
  })
}

export function useRemoveCollectionMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.collections.remove),
    meta: { successMessage: 'Collection removed', errorMessage: "Couldn't remove it" },
  })
}

export function useRenameCollectionMutation() {
  const fn = useConvexMutation(api.collections.rename).withOptimisticUpdate(
    (store, { id, name }) => {
      const list = store.getQuery(api.collections.list, {})
      if (list)
        store.setQuery(
          api.collections.list,
          {},
          list.map((c) => (c._id === id ? { ...c, name: name.trim() } : c)),
        )
    },
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't rename it" } })
}
