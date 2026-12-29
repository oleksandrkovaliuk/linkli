export type SourceKind = 'rss' | 'sitemap' | 'page'
/** How often a page is checked. Feeds and sitemaps are cheap to read and keep their own pace. */
export type Cadence = 'hour' | 'day' | 'week'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

const EVERY: Record<Cadence, number> = { hour: HOUR, day: DAY, week: 7 * DAY }

const MAX_BACKOFF = 7 * DAY

type Checked = { kind: SourceKind; every?: Cadence; rendered?: boolean }

/** Pages that need a browser use up its checks, so they start out slower. */
export const everyOf = ({ every, rendered }: Pick<Checked, 'every' | 'rendered'>): Cadence =>
  every ?? (rendered ? 'week' : 'day')

export function checkInterval({ kind, every, rendered }: Checked): number {
  if (kind === 'rss') return HOUR
  if (kind === 'sitemap') return 6 * HOUR
  return Math.max(EVERY[everyOf({ every, rendered })], rendered ? DAY : 0)
}

export function nextCheckAt(source: Checked, now: number, errorCount: number): number {
  const interval = checkInterval(source)
  return now + Math.max(interval, Math.min(interval * 2 ** errorCount, MAX_BACKOFF))
}
