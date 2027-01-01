import { DAY, HOUR } from './time'

export type SourceKind = 'rss' | 'sitemap' | 'page'
/** How often a page is checked. Feeds and sitemaps are cheap to read and keep their own pace. */
export type Cadence = 'hour' | 'day' | 'week'

const EVERY: Record<Cadence, number> = { hour: HOUR, day: DAY, week: 7 * DAY }

const MAX_BACKOFF = 7 * DAY
/** A site that has published nothing for this long is checked less often. */
const QUIET_AFTER = 30 * DAY

type Checked = {
  kind: SourceKind
  watch_url: string
  every?: Cadence
  rendered?: boolean
  alert?: boolean
  last_news_at?: number
  created_at: number
}

/** Pages that need a browser use up its checks, so they start out slower. */
export const everyOf = ({ every, rendered }: Pick<Checked, 'every' | 'rendered'>): Cadence =>
  every ?? (rendered ? 'week' : 'day')

function checkInterval(source: Checked, now: number): number {
  const { kind, every, rendered, alert } = source
  if (kind === 'page') return Math.max(EVERY[everyOf({ every, rendered })], rendered ? DAY : 0)
  // Whoever asked for emails at once is waiting for them.
  const isQuiet = !alert && now - (source.last_news_at ?? source.created_at) > QUIET_AFTER
  if (kind === 'rss') return isQuiet ? 6 * HOUR : HOUR
  return isQuiet ? DAY : 6 * HOUR
}

/** FNV-1a: spreads addresses evenly over a day. */
function timeOfDay(address: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < address.length; i++)
    hash = Math.imul(hash ^ address.charCodeAt(i), 0x01000193) >>> 0
  return hash % DAY
}

/** Every address has its own time of day, so all who follow it come due together and it is opened
 * once for them all. That moves a check by half an interval at most, and never by over half a day. */
export function nextCheckAt(source: Checked, now: number, errorCount: number): number {
  const interval = checkInterval(source, now)
  const wait = Math.max(interval, Math.min(interval * 2 ** errorCount, MAX_BACKOFF))
  const step = Math.min(interval, DAY)
  const offset = timeOfDay(source.watch_url) % step
  return Math.ceil((now + wait - step / 2 - offset) / step) * step + offset
}
