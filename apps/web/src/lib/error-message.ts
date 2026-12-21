import { ConvexError } from 'convex/values'

export function errorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof ConvexError && typeof error.data === 'object' && error.data !== null) {
    const message: unknown = (error.data as Record<string, unknown>).message
    if (typeof message === 'string') return message
  }
  return fallback
}
