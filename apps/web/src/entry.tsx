import * as React from 'react'
import { ClerkProvider, useAuth } from '@clerk/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { useConvexAuth } from 'convex/react'
import { ConvexProviderWithClerk } from 'convex/react-clerk'
import { Toaster } from '@linkly/ui/web/toast'
import { convex, queryClient } from './api/query-client'
import { publishConvexAuth } from './lib/auth-gate'
import { router } from './router'
import { restoreHome } from './shell/home-data'
import './index.css'

const CLERK_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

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
            <AppRouter />
            <Toaster />
          </QueryClientProvider>
        </ConvexProviderWithClerk>
      </ClerkProvider>
    </React.StrictMode>
  )
}
