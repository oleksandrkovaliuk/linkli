import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import type { QueryClient } from '@tanstack/react-query'
import { convex } from '@/api/query-client'

type AuthState = { isLoading: boolean; isAuthenticated: boolean }

let state: AuthState = { isLoading: true, isAuthenticated: false }
const listeners = new Set<() => void>()
let synced: Promise<unknown> | null = null

export function publishConvexAuth(next: AuthState) {
  state = next
  if (!next.isAuthenticated) synced = null
  for (const listener of listeners) listener()
}

export function waitForConvexAuth(): Promise<boolean> {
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

export function ensureUser(queryClient: QueryClient) {
  synced ??= convex
    .mutation(api.users.sync, {})
    .then(() => queryClient.ensureQueryData(convexQuery(api.users.me, {})))
  return synced
}
