/** Signing in from these again would lead in circles. */
const SIGN_IN_PAGE = /^\/(sign-in|sso-callback)(\/|$)/

/**
 * Where to go after signing in, from an address anyone could have written: a path of this site, or
 * undefined for anything else.
 */
export function returnPathOf(value: unknown, origin: string): string | undefined {
  if (typeof value !== 'string' || !value.startsWith('/') || !URL.canParse(value, origin)) return
  const { origin: target, pathname, search, hash } = new URL(value, origin)
  // Dots can hide a second slash, and "//evil.com" is another site.
  if (target !== origin || pathname.startsWith('//') || SIGN_IN_PAGE.test(pathname)) return
  return `${pathname}${search}${hash}`
}
