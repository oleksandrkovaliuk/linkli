export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 365 * DAY],
  ['month', 30 * DAY],
  ['week', 7 * DAY],
  ['day', DAY],
  ['hour', HOUR],
  ['minute', MINUTE],
]

const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'narrow' })

export function timeAgo(timestamp: number, now = Date.now()): string {
  const diff = timestamp - now
  for (const [unit, ms] of UNITS) {
    if (Math.abs(diff) >= ms) return format.format(Math.round(diff / ms), unit)
  }
  return 'now'
}

const SHORT: Array<[string, number]> = [
  ['y', 365 * DAY],
  ['mo', 30 * DAY],
  ['w', 7 * DAY],
  ['d', DAY],
  ['h', HOUR],
  ['m', MINUTE],
]

export function shortAgo(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp)
  for (const [unit, ms] of SHORT) if (diff >= ms) return `${Math.floor(diff / ms)}${unit}`
  return 'now'
}

/** How far a timezone is ahead of UTC at a moment. */
function offsetAt(timezone: string, at: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(at)
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const local = Date.UTC(
    part('year'),
    part('month') - 1,
    part('day'),
    part('hour'),
    part('minute'),
    part('second'),
  )
  return local - Math.floor(at / 1000) * 1000
}

/** The next time it is `hour` o'clock in a timezone, also across a clock change. */
export function nextLocalHour(hour: number, timezone: string, now: number): number {
  const local = new Date(now + offsetAt(timezone, now))
  for (let day = 0; ; day++) {
    const wall = Date.UTC(
      local.getUTCFullYear(),
      local.getUTCMonth(),
      local.getUTCDate() + day,
      hour,
    )
    const guess = wall - offsetAt(timezone, wall)
    const at = wall - offsetAt(timezone, guess)
    if (at > now) return at
  }
}

/** The calendar month limits count in, the same for everyone: 2026-12. */
export const monthOf = (now: number) => new Date(now).toISOString().slice(0, 7)

export function nextMonth(now: number): number {
  const date = new Date(now)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)
}
