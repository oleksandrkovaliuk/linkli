import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { useMutation } from '@tanstack/react-query'
import type { OptimisticLocalStore } from 'convex/browser'
function patchFeeds(
  store: OptimisticLocalStore,
  ids: Id<'posts'>[],
  patch: (post: { read_at?: number }) => { read_at?: number } | null,
) {
  const set = new Set<string>(ids)
  for (const { args, value: feed } of store.getAllQueries(api.posts.feed)) {
    if (!feed) continue
    store.setQuery(api.posts.feed, args, {
      ...feed,
      page: feed.page.flatMap((post) => {
        if (!set.has(post._id)) return [post]
        const next = patch(post)
        return next ? [{ ...post, ...next }] : []
      }),
    })
  }
}

export function useSetPostsReadMutation() {
  const fn = useConvexMutation(api.posts.setRead).withOptimisticUpdate((store, { ids, read }) => {
    patchFeeds(store, ids, () => ({ read_at: read ? Date.now() : undefined }))
    const count = store.getQuery(api.posts.unreadCount, {})
    if (count !== undefined)
      store.setQuery(
        api.posts.unreadCount,
        {},
        Math.max(0, count + (read ? -ids.length : ids.length)),
      )
  })
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't update those posts" } })
}

export function useSnoozePostsMutation() {
  const fn = useConvexMutation(api.posts.snooze).withOptimisticUpdate((store, { ids }) => {
    patchFeeds(store, ids, () => null)
  })
  return useMutation({
    mutationFn: fn,
    meta: { successMessage: 'Snoozed', errorMessage: "Couldn't snooze" },
  })
}

export function useMarkAllPostsReadMutation() {
  const fn = useConvexMutation(api.posts.markAllRead).withOptimisticUpdate((store, scope) => {
    for (const { args, value: feed } of store.getAllQueries(api.posts.feed)) {
      if (feed && args.collectionId === scope.collectionId)
        store.setQuery(api.posts.feed, args, {
          ...feed,
          page: feed.page.map((p) => ({ ...p, read_at: p.read_at ?? Date.now() })),
        })
    }
    if (!scope.collectionId) store.setQuery(api.posts.unreadCount, {}, 0)
  })
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't mark everything read" } })
}
