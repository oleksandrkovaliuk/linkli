import { useUser } from '@clerk/react'
import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { useQuery } from '@tanstack/react-query'

/** Who is signed in. Name and email are known before Clerk has loaded. */
export function usePerson() {
  const { user, isLoaded } = useUser()
  const { data: me } = useQuery(convexQuery(api.users.me, {}))
  const email = user?.primaryEmailAddress?.emailAddress ?? me?.email ?? ''
  return {
    email,
    name: user?.fullName || me?.name || email.split('@')[0] || 'You',
    imageUrl: user?.hasImage ? user.imageUrl : undefined,
    isLoaded,
  }
}
