import * as React from 'react'
import { ClerkProvider, useAuth } from '@clerk/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { useConvexAuth } from 'convex/react'
import { ConvexProviderWithClerk } from 'convex/react-clerk'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { Toaster } from '@linkly/ui/web/toast'
import { convex, queryClient } from './api/query-client'
import { SkeletonTheme } from './components/loading'
import { publishConvexAuth } from './lib/auth-gate'
import { router } from './router'
import { restoreHome } from './shell/home-data'
import './index.css'

const CLERK_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

/** Drops the query and the secret part of a shared folder's link, so they never reach the statistics. */
function withoutSecrets<T extends { url: string; route?: string | null }>(event: T): T {
  const url = event.url.split(/[?#]/)[0]!.replace(/\/(s|following)\/.*/, '/$1')
  return { ...event, url }
}

restoreHome()

if (!CLERK_KEY) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY')

function AppRouter() {
  const auth = useAuth()
  const { isLoading, isAuthenticated } = useConvexAuth()
  React.useLayoutEffect(() => {
    publishConvexAuth({ isLoading, isAuthenticated })
  }, [isLoading, isAuthenticated])
  return <RouterProvider router={router} context={{ auth }} />
}

export function Entry() {
  return (
    <React.StrictMode>
      <ClerkProvider publishableKey={CLERK_KEY} signInUrl="/sign-in" afterSignOutUrl="/sign-in">
        <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
          <QueryClientProvider client={queryClient}>
            <SkeletonTheme>
              <AppRouter />
            </SkeletonTheme>
            <Toaster />
          </QueryClientProvider>
        </ConvexProviderWithClerk>
      </ClerkProvider>
      {import.meta.env.PROD ? (
        <>
          <Analytics beforeSend={withoutSecrets} />
          <SpeedInsights beforeSend={withoutSecrets} />
        </>
      ) : null}
    </React.StrictMode>
  )
}
