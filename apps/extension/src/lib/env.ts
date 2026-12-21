export const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string
export const convexUrl = import.meta.env.VITE_CONVEX_URL as string
export const webUrl = (
  (import.meta.env.VITE_LINKLY_WEB_URL as string | undefined) || 'http://localhost:5173'
).replace(/\/$/, '')
export const clerkSyncHost =
  (import.meta.env.VITE_CLERK_SYNC_HOST as string | undefined) || 'http://localhost'
