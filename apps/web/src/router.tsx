import { createRouter } from '@tanstack/react-router'
import { queryClient } from './api/query-client'
import { routeTree } from './routeTree.gen'
import { removeBootShell } from './shell/boot-shell'

export const router = createRouter({
  routeTree,
  context: { queryClient, auth: undefined! },
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
  defaultPendingMs: 400,
  defaultPendingMinMs: 0,
  scrollRestoration: true,
  // Any address that leads nowhere gets the whole screen, not a hole in the app's frame.
  notFoundMode: 'root',
})

router.subscribe('onRendered', removeBootShell)

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
