/**
 * Clerk's cookie with the time of the last sign-in or sign-out in this browser; undefined when signed
 * out. It can be stale, so it only decides what to paint first.
 */
export function sessionStamp(): string | undefined {
  return /(?:^|; )__client_uat=([1-9]\d*)/.exec(document.cookie)?.[1]
}
