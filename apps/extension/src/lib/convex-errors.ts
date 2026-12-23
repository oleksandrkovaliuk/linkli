import { ConvexError } from 'convex/values'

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
  const code = errorCode(error)
  if (code === 'UNAUTHENTICATED') return 'Sign in to Linkli first'
  if (code === 'NOT_FOUND') return 'That collection no longer exists'
  return 'Couldn’t save. Try again'
}
