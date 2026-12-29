import * as React from 'react'
import type { useAuth } from '@clerk/react'
import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'

// Hardly anybody needs it, so nobody else loads it.
const NotFound = React.lazy(() => import('@/not-found').then((m) => ({ default: m.NotFound })))

type RouterContext = { queryClient: QueryClient; auth: ReturnType<typeof useAuth> }

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
  notFoundComponent: () => (
    <React.Suspense>
      <NotFound />
    </React.Suspense>
  ),
})
