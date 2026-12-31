/* The rows of Updates. What one site brought in one day is a single row, a batch, which says how much there
   is without holding it: its posts are asked for when it is opened. */

import { DAY } from '@linkly/shared'

/** Fewer than this stay rows of their own. */
export const BATCH_MIN = 3

type Dated = { _id: string; at: number; source_id: string }
export type Batch<P> = { from: number; to: number; posts: P[] }
export type Row<P> = { at: number } & ({ post: P } | { batch: Batch<P> })

/** The day `at` falls on, for someone `offset` minutes behind UTC, as Date's getTimezoneOffset has it. */
export function dayOf(at: number, offset: number) {
  const shift = offset * 60_000
  const from = Math.floor((at - shift) / DAY) * DAY + shift
  return { from, to: from + DAY }
}

/** One day's posts as rows. `posts` is newest first; a batch goes in the place of its newest. */
export function rowsOfDay<P extends Dated>(
  posts: P[],
  day: { from: number; to: number },
): Array<Row<P>> {
  const bySource = new Map<string, P[]>()
  for (const post of posts) {
    const others = bySource.get(post.source_id)
    if (others) others.push(post)
    else bySource.set(post.source_id, [post])
  }
  return [...bySource.values()]
    .flatMap<Row<P>>((own) =>
      own.length < BATCH_MIN
        ? own.map((post) => ({ at: post.at, post }))
        : [{ at: own[0]!.at, batch: { ...day, posts: own } }],
    )
    .sort((a, b) => b.at - a.at)
}

/**
 * A page of rows. A cursor is the time of the last row before it. Whole days are read, so a batch is
 * always complete, and the rows above the cursor are left out.
 */
export async function pageOfRows<P extends Dated>(
  /** Newest first. Hidden ones take no part, but count as read. */
  posts: (before: number | undefined) => AsyncIterable<P & { hidden?: boolean }>,
  {
    cursor,
    endCursor,
    numItems,
    offset,
    maxRead,
  }: {
    cursor: string | null
    /** Set for a page that already has another after it: it then goes exactly up to there. */
    endCursor?: string | null
    numItems: number
    offset: number
    /** After as many posts it makes do with what it has, however few rows. */
    maxRead: number
  },
) {
  const below = cursor === null ? Infinity : Number(cursor)
  const until = endCursor ? Number(endCursor) : undefined
  const rows: Array<Row<P>> = []
  let day: { from: number; to: number } | undefined
  let own: P[] = []
  let read = 0
  let more = false
  const closeDay = () => {
    if (day) rows.push(...rowsOfDay(own, day).filter((row) => row.at < below))
    own = []
  }
  for await (const post of posts(cursor === null ? undefined : dayOf(below, offset).to)) {
    read++
    if (!day || post.at < day.from) {
      closeDay()
      const enough = until === undefined ? rows.length >= numItems : post.at < until
      if (enough || (day && read > maxRead && day.from < below)) {
        more = true
        break
      }
      day = dayOf(post.at, offset)
    }
    if (!post.hidden) own.push(post)
  }
  closeDay()

  if (until !== undefined)
    return {
      page: rows.filter((row) => row.at >= until),
      isDone: false,
      continueCursor: endCursor!,
    }
  let end = Math.min(numItems, rows.length)
  // Rows of the same moment stay together, as the next page starts after it.
  while (end > 0 && end < rows.length && rows[end]!.at === rows[end - 1]!.at) end++
  const page = rows.slice(0, end)
  // Cut short by maxRead, the days read so far are all there is to show of them.
  const last = end < rows.length || rows.length >= numItems ? page.at(-1)?.at : day?.from
  return {
    page,
    isDone: !more && end === rows.length,
    continueCursor: String(last ?? (cursor === null ? 0 : below)),
  }
}
