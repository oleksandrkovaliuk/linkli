import { describe, expect, it } from 'vite-plus/test'
import { monthOf, nextLocalHour, nextMonth } from './time'

const next = (timezone: string, now: string) =>
  new Date(nextLocalHour(8, timezone, Date.parse(now))).toISOString()

describe('nextLocalHour', () => {
  it('is today until the hour has come, then tomorrow', () => {
    expect(next('Europe/Madrid', '2026-12-22T06:59:00Z')).toBe('2026-12-22T07:00:00.000Z')
    expect(next('Europe/Madrid', '2026-12-22T07:00:00Z')).toBe('2026-12-23T07:00:00.000Z')
  })

  it('goes by the local date', () => {
    expect(next('America/Los_Angeles', '2026-12-22T02:00:00Z')).toBe('2026-12-22T16:00:00.000Z')
    expect(next('Asia/Kolkata', '2026-12-22T20:00:00Z')).toBe('2026-12-23T02:30:00.000Z')
  })

  it('stays at the hour when the clocks change', () => {
    expect(next('Europe/Kyiv', '2026-03-28T12:00:00Z')).toBe('2026-03-29T05:00:00.000Z')
    expect(next('Europe/Kyiv', '2026-10-24T12:00:00Z')).toBe('2026-10-25T06:00:00.000Z')
  })
})

describe('months', () => {
  it('counts to the first of the next one, also over New Year', () => {
    const now = Date.parse('2026-12-31T23:59:59Z')
    expect(monthOf(now)).toBe('2026-12')
    expect(new Date(nextMonth(now)).toISOString()).toBe('2027-01-01T00:00:00.000Z')
    expect(monthOf(nextMonth(now))).toBe('2027-01')
  })
})
