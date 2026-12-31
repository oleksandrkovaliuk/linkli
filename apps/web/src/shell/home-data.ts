import * as React from 'react'
import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { QueryObserver, type QueryKey } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { queryClient } from '@/api/query-client'
import { collectionsQuery } from '@/collections/api/queries'
import { sessionStamp } from '@/lib/session-stamp'
import { firstSavesQuery } from '@/saves/api/queries'
import { folderNewsQuery, followedFoldersQuery } from '@/shared/api/queries'
import { sourcesQuery } from '@/sources/api/queries'
import { firstFeedQuery } from '@/updates/api/queries'
import { NAV } from './nav'

/**
 * What the pages in the menu start with. It stays live while the app is open, so switching pages
 * never waits, and a copy is kept in the browser, so the next visit opens on it at once.
 */
const HOME: Record<string, QueryKey> = {
  me: convexQuery(api.users.me, {}).queryKey,
  feed: firstFeedQuery('all').queryKey,
  saves: firstSavesQuery().queryKey,
  collections: collectionsQuery().queryKey,
  sources: sourcesQuery().queryKey,
  followed: followedFoldersQuery().queryKey,
  folderNews: folderNewsQuery().queryKey,
  unreadPosts: convexQuery(api.posts.unreadCount, {}).queryKey,
  unreadSaves: convexQuery(api.saves.unreadCount, {}).queryKey,
}

/** The number goes up when what the queries give changes shape. */
const STORAGE_KEY = 'linkly-home-5'
type Copy = { session: string; data: Record<string, unknown> }

let restored = false
export const openedOnCopy = () => restored

export function forgetHome() {
  restored = false
  localStorage.removeItem(STORAGE_KEY)
}

/** Fills the cache from the last visit, if it was in this very session. Runs before the router. */
export function restoreHome() {
  try {
    const copy = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Copy | null
    if (!copy) return
    if (copy.session !== sessionStamp()) return forgetHome()
    for (const [name, key] of Object.entries(HOME))
      if (copy.data[name] !== undefined) queryClient.setQueryData(key, copy.data[name])
    restored = !!copy.data.me
  } catch {
    forgetHome()
  }
}

function keepHome() {
  const session = sessionStamp()
  if (!session) return
  const data: Copy['data'] = {}
  for (const [name, key] of Object.entries(HOME)) data[name] = queryClient.getQueryData(key)
  if (!data.me) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ session, data } satisfies Copy))
  } catch {
    // Storage is full or off. The next visit just waits for the server.
  }
}

export function useHomeData() {
  const router = useRouter()
  React.useEffect(() => {
    let timer: number | undefined
    const keepSoon = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(keepHome, 1000)
    }
    const stops = Object.values(HOME).map((queryKey) =>
      new QueryObserver(queryClient, { queryKey, staleTime: Infinity }).subscribe(keepSoon),
    )
    window.addEventListener('pagehide', keepHome)
    // The code of the other pages, once this one has settled.
    const preload = window.setTimeout(() => {
      for (const { to } of NAV) void router.preloadRoute({ to }).catch(() => {})
    }, 800)
    return () => {
      for (const stop of stops) stop()
      window.removeEventListener('pagehide', keepHome)
      window.clearTimeout(timer)
      window.clearTimeout(preload)
    }
  }, [router])
}
