import { describe, expect, it } from 'vite-plus/test'
import { nextCheckAt } from './cadence'

const HOUR = 3_600_000
const DAY = 24 * HOUR
const NOW = Date.UTC(2027, 0, 1, 9, 17)

type Source = Parameters<typeof nextCheckAt>[0]
const site = { watch_url: 'https://a.dev/feed', created_at: NOW }
const waitOf = (source: Omit<Source, keyof typeof site> & Partial<Source>, errors = 0) => {
  // From the first check on, a source is at its address's own time, and waits are whole.
  const first = nextCheckAt({ ...site, ...source }, NOW, 0)
  return nextCheckAt({ ...site, ...source }, first, errors) - first
}

describe('nextCheckAt', () => {
  it('checks feeds hourly and pages daily unless asked otherwise', () => {
    expect(waitOf({ kind: 'rss' })).toBe(HOUR)
    expect(waitOf({ kind: 'page' })).toBe(DAY)
    expect(waitOf({ kind: 'page', every: 'hour' })).toBe(HOUR)
  })

  it('opens pages that need a browser weekly unless asked otherwise', () => {
    expect(waitOf({ kind: 'page', rendered: true })).toBe(7 * DAY)
    expect(waitOf({ kind: 'page', every: 'day', rendered: true })).toBe(DAY)
  })

  it('never renders a page more than once a day', () => {
    expect(waitOf({ kind: 'page', every: 'hour', rendered: true })).toBe(DAY)
  })

  it('waits longer after each failure, up to a week', () => {
    expect(waitOf({ kind: 'rss' }, 2)).toBe(4 * HOUR)
    expect(waitOf({ kind: 'page' }, 40)).toBe(7 * DAY)
  })

  it('brings everyone who follows an address to the same moment', () => {
    const feed: Source = { ...site, kind: 'rss' }
    const times = [0, 7, 19, 29].map((m) => nextCheckAt(feed, NOW + m * 60_000, 0))
    const last = Math.max(...times)
    expect(times.every((at) => (last - at) % HOUR === 0)).toBe(true)
  })

  it('keeps the same pace when a check runs a little late', () => {
    const feed: Source = { ...site, kind: 'rss' }
    const due = nextCheckAt(feed, NOW, 0)
    expect(nextCheckAt(feed, due + 5 * 60_000, 0)).toBe(due + HOUR)
  })

  it('spreads different addresses over the hour', () => {
    const minutes = Array.from({ length: 200 }, (_, i) => {
      const at = nextCheckAt({ ...site, kind: 'rss', watch_url: `https://s${i}.dev/feed` }, NOW, 0)
      return Math.floor((at % HOUR) / (10 * 60_000))
    })
    for (let part = 0; part < 6; part++)
      expect(minutes.filter((m) => m === part).length).toBeGreaterThan(10)
  })

  it('slows down for a site that has been quiet for a month, unless someone waits for it', () => {
    const quiet = { last_news_at: NOW - 40 * DAY }
    expect(waitOf({ kind: 'rss', ...quiet })).toBe(6 * HOUR)
    expect(waitOf({ kind: 'sitemap', ...quiet })).toBe(DAY)
    expect(waitOf({ kind: 'rss', ...quiet, alert: true })).toBe(HOUR)
    expect(waitOf({ kind: 'page', every: 'hour', ...quiet })).toBe(HOUR)
  })
})
