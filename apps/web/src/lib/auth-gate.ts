import { getToken } from '@clerk/react'
import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { Doc } from '@linkly/backend/data-model'
import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { convex } from '@/api/query-client'
import { forgetHome, openedOnCopy } from '@/shell/home-data'
import { sessionStamp } from './session-stamp'

type AuthState = { isLoading: boolean; isAuthenticated: boolean }

let state: AuthState = { isLoading: true, isAuthenticated: false }
const listeners = new Set<() => void>()
let synced: Promise<unknown> | null = null
/** This session was checked, so moving between pages needn't wait for it again. */
let checked = false

export function publishConvexAuth(next: AuthState) {
  state = next
  if (!next.isAuthenticated) {
    synced = null
    checked = false
    if (!next.isLoading && !sessionStamp()) forgetHome()
  }
  for (const listener of listeners) listener()
}

function waitForConvexAuth(): Promise<boolean> {
  if (!state.isLoading) return Promise.resolve(state.isAuthenticated)
  return new Promise((resolve) => {
    const listener = () => {
      if (state.isLoading) return
      listeners.delete(listener)
      resolve(state.isAuthenticated)
    }
    listeners.add(listener)
  })
}

/** New people need their record before anything else; for others it is refreshed on the side. */
function ensureUser(queryClient: QueryClient) {
  synced ??= (async () => {
    const known = await convex.query(api.users.me, {})
    const sync = convex.mutation(api.users.sync, {
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
    if (known) sync.catch(() => {})
    else await sync
    return queryClient.ensureQueryData(convexQuery(api.users.me, {}))
  })()
  return synced
}

/** Lets a signed-out visitor straight in; anyone who may be signed in is checked first. */
export async function requireSignedOut({
  cause,
  search,
}: {
  cause: string
  search: { return_to?: string }
}) {
  if (cause !== 'enter' || !sessionStamp()) return
  const token = await getToken().catch(() => null)
  if (token) throw redirect({ href: search.return_to ?? '/' })
}

/** Where to sign in, and the page to come back to. */
export const signInLocation = (returnTo?: string) => ({
  to: '/sign-in/$' as const,
  params: { _splat: '' },
  search: returnTo ? { return_to: returnTo } : {},
})

/** `path` is the page being opened, to come back to after signing in. */
async function checkSession(queryClient: QueryClient, path: string) {
  if (!(await getToken())) throw redirect(signInLocation(path === '/' ? undefined : path))
  // Clerk vouches for them but Convex does not: sending them to sign in would only bounce back.
  if (!(await waitForConvexAuth())) throw new Error("Couldn't check your session")
  await ensureUser(queryClient)
  checked = true
}

/** Whether they come straight from signing in, when Clerk's cookie may not be there yet. Said once. */
function tookEntering(): boolean {
  const isEntering = sessionStorage.getItem('linkly-entering') !== null
  sessionStorage.removeItem('linkly-entering')
  return isEntering
}

/** For pages open to anyone: false for a visitor, and otherwise true once all is set for them to act. */
export async function ensureSignedIn(queryClient: QueryClient): Promise<boolean> {
  if (!sessionStamp() && !tookEntering()) return false
  if (!(await getToken().catch(() => null)) || !(await waitForConvexAuth())) return false
  await ensureUser(queryClient)
  return true
}

/** The app is already showing the last visit's copy: if the session is gone, start over without it. */
async function checkBehindCopy(queryClient: QueryClient, path: string) {
  const { queryKey } = convexQuery(api.users.me, {})
  const shown = queryClient.getQueryData<Doc<'users'>>(queryKey)?._id
  try {
    await checkSession(queryClient, path)
    if ((await convex.query(api.users.me, {}))?._id === shown) return
  } catch (error) {
    // Offline is no reason to take the copy away.
    if (!navigator.onLine) return console.warn(error)
  }
  forgetHome()
  window.location.reload()
}

let behindCopy: Promise<void> | undefined

export function requireSignedIn({
  context,
  location,
}: {
  context: { queryClient: QueryClient }
  location: { href: string }
}) {
  if (checked) return
  if (!openedOnCopy()) return checkSession(context.queryClient, location.href)
  behindCopy ??= checkBehindCopy(context.queryClient, location.href)
}
