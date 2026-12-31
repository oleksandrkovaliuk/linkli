import { ConvexError } from 'convex/values'

/** Nobody is signed in on the web app, whose session the extension uses. */
export class SignedOutError extends Error {}

export function errorCode(error: unknown) {
  if (
    error instanceof ConvexError &&
    typeof error.data === 'object' &&
    error.data &&
    'code' in error.data
  ) {
    return String(error.data.code)
  }
  return null
}

export function describeError(error: unknown) {
  if (error instanceof SignedOutError) return 'Sign in to Linkli first'
  const code = errorCode(error)
  if (code === 'UNAUTHENTICATED') return 'Sign in to Linkli first'
  if (code === 'NOT_FOUND') return 'That folder no longer exists'
  return 'Couldn’t save. Try again'
}
