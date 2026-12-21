export type SourceKind = 'rss' | 'sitemap' | 'page'

const HOUR = 60 * 60 * 1000

export const CHECK_INTERVAL: Record<SourceKind, number> = {
  rss: 6 * HOUR,
  sitemap: 12 * HOUR,
  page: 24 * HOUR,
}

const MAX_BACKOFF_STEPS = 5

export function nextCheckAt(kind: SourceKind, now: number, errorCount: number): number {
  const steps = Math.min(errorCount, MAX_BACKOFF_STEPS)
  return now + CHECK_INTERVAL[kind] * 2 ** steps
}
