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

/** The lines of two versions of a page, told apart by what doesn't move on its own. */
function difference(before: string[], after: string[]) {
  const was = byCanonical(before)
  const is = byCanonical(after)
  const came = [...is.keys()].filter((key) => !was.has(key))
  const went = [...was.keys()].filter((key) => !is.has(key))
  return { was, is, came, went }
}

/** A shape that has proved restless is remembered. Any other has to change again now to count on. */
function nextStreaks(
  streaks: Memory['streaks'],
  moved: string[],
  countOf: (shape: string) => number,
): Memory['streaks'] {
  const shapes = new Set(moved.map(shapeOf).filter((shape) => shape.includes('#')))
  const restless = Object.entries(streaks).filter(
    ([shape, count]) => count >= STREAK && !shapes.has(shape),
  )
  return Object.fromEntries([...restless, ...[...shapes].map((shape) => [shape, countOf(shape)])])
}

function nextGone(
  gone: Memory['gone'],
  keys: string[],
  countOf: (key: string) => number,
): Memory['gone'] {
  const next = { ...gone }
  for (const key of keys) {
    // Put back at the end, so that what is forgotten first is what has been still the longest.
    delete next[key]
    next[key] = countOf(key)
  }
  return next
}

/** What is news in the page since last time, and what that taught us about it. */
export function compare(
  before: string[],
  after: string[],
  memory: Memory,
): Change & { memory: Memory } {
  const { was, is, came, went } = difference(before, after)
  const streaks = nextStreaks(
    memory.streaks,
    [...came, ...went],
    (shape) => (memory.streaks[shape] ?? 0) + 1,
  )
  const isNews = (key: string) =>
    (memory.gone[key] ?? 0) < FLIPS && (streaks[shapeOf(key)] ?? 0) < STREAK
  const gone = nextGone(memory.gone, went, (key) => (memory.gone[key] ?? 0) + 1)
  return {
    added: came.filter(isNews).map((key) => is.get(key)!),
    removed: went.filter(isNews).map((key) => was.get(key)!),
    memory: { gone: newest(gone), streaks: newest(streaks) },
  }
}

/** For the second look, minutes after the first: whatever moves that soon moves by itself. */
export function learn(before: string[], after: string[], memory: Memory): Memory {
  const { came, went } = difference(before, after)
  const moved = [...came, ...went]
  return {
    gone: newest(nextGone(memory.gone, moved, () => FLIPS)),
    streaks: newest(nextStreaks(memory.streaks, moved, () => STREAK)),
  }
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
