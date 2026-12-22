/* What changed on a page, as the lines that came and went. A page is compared as a set of lines, so
   moving a paragraph around is no change. */

export type Change = { added: string[]; removed: string[] }

/** What a page has taught us about itself. Kept with its snapshot. */
export type Memory = {
  /** How often a line has gone missing. One that keeps coming and going is rotation, not news. */
  gone: Record<string, number>
  /** Lines alike but for their numbers, and in how many checks in a row they changed. */
  streaks: Record<string, number>
}

export const EMPTY_MEMORY: Memory = { gone: {}, streaks: {} }

const FLIPS = 2
const STREAK = 3
const MAX_REMEMBERED = 400

const RELATIVE_TIME =
  /\b(?:just now|yesterday|today|(?:about |over |almost )?(?:\d+|an?|a few)\s*(?:s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?|d|days?|w|wks?|weeks?|mos?|months?|y|yrs?|years?)\s+ago)\b/gi
const COUNTER =
  /\b\d[\d,.]*\s?[km]?\+?\s+(?:views?|likes?|comments?|replies|followers|subscribers|members|stars|forks|reactions?|shares?|reads?|upvotes|points|online|watching|downloads)\b/gi
const COPYRIGHT = /(?:©|\(c\)|copyright)\s*\d{4}(?:\s*[-–]\s*\d{4})?/gi

/** The line without the parts that move on their own. */
function canonical(line: string): string {
  return line
    .replace(RELATIVE_TIME, '~')
    .replace(COUNTER, '~')
    .replace(COPYRIGHT, '~')
    .replace(/\s+/g, ' ')
    .trim()
}

const shapeOf = (line: string) => line.replace(/\d+(?:[.,:]\d+)*/g, '#')

function byCanonical(lines: string[]) {
  const map = new Map<string, string>()
  for (const line of lines) {
    const key = canonical(line)
    if (/[\p{L}\p{N}]/u.test(key) && !map.has(key)) map.set(key, line)
  }
  return map
}

const newest = (counts: Record<string, number>) =>
  Object.fromEntries(Object.entries(counts).slice(-MAX_REMEMBERED))

/** `settling` is for the second look, minutes after the first: whatever moves that soon moves by itself. */
export function compare(
  before: string[],
  after: string[],
  memory: Memory,
  settling = false,
): Change & { memory: Memory } {
  const was = byCanonical(before)
  const is = byCanonical(after)
  const came = [...is.keys()].filter((key) => !was.has(key))
  const went = [...was.keys()].filter((key) => !is.has(key))

  const gone = { ...memory.gone }
  const streaks: Record<string, number> = {}
  const shapes = new Set([...came, ...went].map(shapeOf).filter((shape) => shape.includes('#')))
  for (const [shape, count] of Object.entries(memory.streaks))
    if (count >= STREAK && !shapes.has(shape)) streaks[shape] = count
  for (const shape of shapes) streaks[shape] = settling ? STREAK : (memory.streaks[shape] ?? 0) + 1

  const restless = (key: string) =>
    (gone[key] ?? 0) >= FLIPS || (streaks[shapeOf(key)] ?? 0) >= STREAK
  const added = settling ? [] : came.filter((key) => !restless(key)).map((key) => is.get(key)!)
  const removed = settling ? [] : went.filter((key) => !restless(key)).map((key) => was.get(key)!)

  for (const key of settling ? [...came, ...went] : went) {
    const times = settling ? FLIPS : (gone[key] ?? 0) + 1
    // Put back at the end, so that what is forgotten first is what has been still the longest.
    delete gone[key]
    gone[key] = times
  }
  return { added, removed, memory: { gone: newest(gone), streaks: newest(streaks) } }
}

const MAX_LINES = 12
const MAX_LENGTH = 280

/** Small enough to keep with a post and to read at a glance. */
export function excerpt({ added, removed }: Change) {
  const cut = (lines: string[]) =>
    lines
      .slice(0, MAX_LINES)
      .map((line) => (line.length > MAX_LENGTH ? `${line.slice(0, MAX_LENGTH - 1)}…` : line))
  return {
    added: cut(added),
    removed: cut(removed),
    more: Math.max(0, added.length - MAX_LINES) + Math.max(0, removed.length - MAX_LINES),
  }
}
