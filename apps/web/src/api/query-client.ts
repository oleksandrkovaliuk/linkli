import { ConvexQueryClient } from '@convex-dev/react-query'
import { toast } from '@linkly/ui/web/toast'
import { MutationCache, QueryClient } from '@tanstack/react-query'
import { ConvexHttpClient } from 'convex/browser'
import { ConvexReactClient } from 'convex/react'
import { errorMessage } from '@/lib/error-message'

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { successMessage?: string; errorMessage?: string }
  }
}

export const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL, {
  // Lets queries be asked for before the session is ready; they go out together with it.
  expectAuth: true,
})

/** For what anyone may read. The other client waits for a session, which a visitor never gets. */
export const publicConvex = new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL)

const convexQueryClient = new ConvexQueryClient(convex)

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryKeyHashFn: convexQueryClient.hashFn(),
      queryFn: convexQueryClient.queryFn(),
    },
  },
  mutationCache: new MutationCache({
    onSuccess: (_data, _variables, _context, mutation) => {
      if (mutation.meta?.successMessage) toast.success(mutation.meta.successMessage)
    },
    onError: (error, _variables, _context, mutation) => {
      toast.error(errorMessage(error, mutation.meta?.errorMessage))
    },
  }),
})

convexQueryClient.connect(queryClient)
