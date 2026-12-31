import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { useMutation } from '@tanstack/react-query'
import type { OptimisticLocalStore } from 'convex/browser'
import type { FunctionArgs } from 'convex/server'
import { isBatch, unreadOf, type Batch, type Entry } from '../lib/batches'

type Targets = Pick<FunctionArgs<typeof api.posts.setRead>, 'ids' | 'batches'>

const keyOf = ({ sourceId, from }: Batch['batch']) => `${sourceId} ${from}`

/** Changes rows in every list on screen; null takes them out. */
function patchFeeds(store: OptimisticLocalStore, patch: (entry: Entry) => Entry | null) {
  for (const { args, value: feed } of store.getAllQueries(api.posts.feed))
    if (feed)
      store.setQuery(api.posts.feed, args, {
        ...feed,
        page: feed.page.flatMap((entry) => patch(entry) ?? []),
      })
}

type Reading = {
  /** Posts marked on their own, and batches marked whole. */
  single: Set<string>
  whole: Set<string>
  read: boolean
  /** By batch: its posts that changed on their own. The same batch can be open in more than one page. */
  changed: Map<string, Set<string>>
  /** What changed, and by how much the count of unread posts does. */
  flipped: Map<string, number>
}

const readAt = (read: boolean) => (read ? Date.now() : undefined)

function markInOpenBatches(store: OptimisticLocalStore, reading: Reading) {
  const { single, whole, read, changed, flipped } = reading
  for (const { args, value } of store.getAllQueries(api.posts.inBatch)) {
    if (!value) continue
    const key = keyOf(args.batch)
    const page = value.page.map((post) => {
      if (!whole.has(key) && !single.has(post._id)) return post
      if (!!post.read_at !== read && !whole.has(key)) {
        changed.set(key, (changed.get(key) ?? new Set()).add(post._id))
        flipped.set(post._id, 1)
      }
      return { ...post, read_at: readAt(read) }
    })
    store.setQuery(api.posts.inBatch, args, { ...value, page })
  }
}

function markPost(post: Exclude<Entry, Batch>, { single, read, flipped }: Reading): Entry {
  if (!single.has(post._id)) return post
  if (!!post.read_at !== read) flipped.set(post._id, 1)
  return { ...post, read_at: readAt(read) }
}

function markBatch(entry: Batch, { whole, read, changed, flipped }: Reading): Entry {
  const key = keyOf(entry.batch)
  if (whole.has(key)) {
    flipped.set(key, read ? entry.unread : entry.count - entry.unread)
    return { ...entry, unread: read ? 0 : entry.count }
  }
  const some = changed.get(key)?.size
  if (!some) return entry
  const unread = entry.unread + (read ? -some : some)
  return { ...entry, unread: Math.max(0, Math.min(entry.count, unread)) }
}

function changeUnreadCount(store: OptimisticLocalStore, { read, flipped }: Reading) {
  const count = store.getQuery(api.posts.unreadCount, {})
  if (count === undefined) return
  const by = [...flipped.values()].reduce((sum, n) => sum + n, 0)
  store.setQuery(api.posts.unreadCount, {}, Math.max(0, count + (read ? -by : by)))
}

/** Marks these read or unread wherever they show. In this order: each step uses what the last one found. */
function markRead(store: OptimisticLocalStore, { ids, batches = [] }: Targets, read: boolean) {
  const reading: Reading = {
    single: new Set(ids),
    whole: new Set(batches.map(keyOf)),
    read,
    changed: new Map(),
    flipped: new Map(),
  }
  markInOpenBatches(store, reading)
  patchFeeds(store, (entry) =>
    isBatch(entry) ? markBatch(entry, reading) : markPost(entry, reading),
  )
  changeUnreadCount(store, reading)
}

export function useSetPostsReadMutation() {
  const fn = useConvexMutation(api.posts.setRead).withOptimisticUpdate(
    (store, { read, ...targets }) => markRead(store, targets, read),
  )
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't update those posts" } })
}

export function useSnoozePostsMutation() {
  const fn = useConvexMutation(api.posts.snooze).withOptimisticUpdate(
    (store, { ids, batches = [] }) => {
      const single = new Set<string>(ids)
      const whole = new Set(batches.map(keyOf))
      patchFeeds(store, (entry) =>
        (isBatch(entry) ? whole.has(keyOf(entry.batch)) : single.has(entry._id)) ? null : entry,
      )
    },
  )
  return useMutation({
    mutationFn: fn,
    meta: { successMessage: 'Snoozed', errorMessage: "Couldn't snooze" },
  })
}

export function useMarkAllPostsReadMutation() {
  const fn = useConvexMutation(api.posts.markAllRead).withOptimisticUpdate((store, scope) => {
    const read_at = Date.now()
    for (const { args, value: feed } of store.getAllQueries(api.posts.feed))
      if (feed && args.collectionId === scope.collectionId)
        store.setQuery(api.posts.feed, args, {
          ...feed,
          page: feed.page.map((entry) => {
            if (unreadOf(entry) === 0) return entry
            return isBatch(entry) ? { ...entry, unread: 0 } : { ...entry, read_at }
          }),
        })
    if (scope.collectionId) return
    store.setQuery(api.posts.unreadCount, {}, 0)
    store.setQuery(api.shares.news, {}, [])
  })
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't mark everything read" } })
}
