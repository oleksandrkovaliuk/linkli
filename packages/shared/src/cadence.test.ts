import { describe, expect, it } from 'vite-plus/test'
import { nextCheckAt } from './cadence'

const HOUR = 3_600_000

describe('nextCheckAt', () => {
  it('checks feeds hourly and pages daily unless asked otherwise', () => {
    expect(nextCheckAt({ kind: 'rss' }, 0, 0)).toBe(HOUR)
    expect(nextCheckAt({ kind: 'page' }, 0, 0)).toBe(24 * HOUR)
    expect(nextCheckAt({ kind: 'page', every: 'hour' }, 0, 0)).toBe(HOUR)
  })

  it('opens pages that need a browser weekly unless asked otherwise', () => {
    expect(nextCheckAt({ kind: 'page', rendered: true }, 0, 0)).toBe(168 * HOUR)
    expect(nextCheckAt({ kind: 'page', every: 'day', rendered: true }, 0, 0)).toBe(24 * HOUR)
  })

  it('never renders a page more than once a day', () => {
    expect(nextCheckAt({ kind: 'page', every: 'hour', rendered: true }, 0, 0)).toBe(24 * HOUR)
  })

  it('waits longer after each failure, up to a week', () => {
    expect(nextCheckAt({ kind: 'rss' }, 0, 2)).toBe(4 * HOUR)
    expect(nextCheckAt({ kind: 'page' }, 0, 40)).toBe(168 * HOUR)
  })
})
