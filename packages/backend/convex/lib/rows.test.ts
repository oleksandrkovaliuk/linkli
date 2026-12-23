import { describe, expect, it } from 'vite-plus/test'
import { pageOfRows, rowsOfDay } from './rows'

const DAY = 86_400_000
const NOON = Date.UTC(2026, 5, 10, 12)
const HOUR = 3_600_000

const post = (_id: string, source_id: string, at: number) => ({ _id, source_id, at })
type Post = ReturnType<typeof post>

const names = (rows: ReturnType<typeof rowsOfDay<Post>>) =>
  rows.map((row) => ('post' in row ? row.post._id : row.batch.posts.map((p) => p._id).join('+')))

/** A feed like the one in the database: newest first, from before a time. */
const feed = (posts: Post[]) =>
  async function* (before = Infinity) {
    yield* posts.filter((p) => p.at < before).sort((a, b) => b.at - a.at)
  }
const options = { cursor: null, offset: 0, maxRead: 1000 }

describe('rowsOfDay', () => {
  it('makes one row of three posts of a site, in the place of the newest', () => {
    const rows = rowsOfDay(
      [
        post('b1', 'b', 9),
        post('a1', 'a', 8),
        post('b2', 'b', 7),
        post('a2', 'a', 6),
        post('a3', 'a', 5),
      ],
      { from: 0, to: DAY },
    )
    expect(names(rows)).toEqual(['b1', 'a1+a2+a3', 'b2'])
  })
})

describe('pageOfRows', () => {
  const posts = [
    ...Array.from({ length: 40 }, (_, i) => post(`a${i}`, 'a', NOON - i * 60_000)),
    post('b1', 'b', NOON - 30_000),
    post('c1', 'c', NOON - HOUR),
    post('a-old', 'a', NOON - DAY),
    post('b-old', 'b', NOON - 2 * DAY),
  ]

  it('counts a batch as one row, whole, and shows every row once across pages', async () => {
    const seen: string[] = []
    let cursor: string | null = null
    for (let i = 0; i < 10; i++) {
      const page: Awaited<ReturnType<typeof pageOfRows<Post>>> = await pageOfRows(feed(posts), {
        ...options,
        cursor,
        numItems: 2,
      })
      seen.push(...names(page.page))
      if (page.isDone) break
      cursor = page.continueCursor
    }
    const batch = Array.from({ length: 40 }, (_, i) => `a${i}`).join('+')
    expect(seen).toEqual([batch, 'b1', 'c1', 'a-old', 'b-old'])
  })

  it('keeps a page that has a next one going exactly up to it, whatever is added', async () => {
    const first = await pageOfRows(feed(posts), { ...options, numItems: 2 })
    const added = [...posts, post('d1', 'd', NOON + 1)]
    const again = await pageOfRows(feed(added), {
      ...options,
      numItems: 2,
      endCursor: first.continueCursor,
    })
    expect(names(again.page)).toEqual(['d1', ...names(first.page)])
  })

  it('does not drop posts of the very same moment between pages', async () => {
    const same = [post('a', 'a', 5), post('b', 'b', 5), post('c', 'c', 5), post('d', 'd', 1)]
    const first = await pageOfRows(feed(same), { ...options, numItems: 1 })
    const next = await pageOfRows(feed(same), {
      ...options,
      numItems: 1,
      cursor: first.continueCursor,
    })
    expect([...names(first.page), ...names(next.page)].sort()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('goes on from where it stopped when most posts are hidden', async () => {
    const hidden = async function* (before = Infinity) {
      for await (const p of feed(posts)(before)) yield { ...p, hidden: p.source_id !== 'b' }
    }
    const seen: string[] = []
    let cursor: string | null = null
    for (let i = 0; i < 10; i++) {
      const page: Awaited<ReturnType<typeof pageOfRows<Post>>> = await pageOfRows(hidden, {
        ...options,
        cursor,
        numItems: 5,
        maxRead: 1,
      })
      seen.push(...names(page.page))
      if (page.isDone) break
      cursor = page.continueCursor
    }
    expect(seen).toEqual(['b1', 'b-old'])
  })

  it('splits days where the reader does', async () => {
    // 23:00 and 01:00 UTC are one evening in New York.
    const night = Date.UTC(2026, 5, 10, 23)
    const late = [0, 1, 2].map((h) => post(`a${h}`, 'a', night + h * HOUR))
    const page = await pageOfRows(feed(late), { ...options, offset: 240, numItems: 5 })
    expect(names(page.page)).toEqual(['a2+a1+a0'])
  })
})
