import { describe, expect, it } from 'vite-plus/test'
import { groupBatches, isBatch, postsOf, type Post } from './batches'

const NOON = new Date(2026, 5, 10, 12).getTime()
const HOUR = 3_600_000

const post = (id: string, source: string, at: number) =>
  ({ _id: id, at, source: { _id: source, title: source, host: source } }) as unknown as Post

describe('groupBatches', () => {
  it('makes one row of what a site posted in a day, at its newest post', () => {
    const entries = groupBatches([
      post('a1', 'a', NOON + 3 * HOUR),
      post('b1', 'b', NOON + 2 * HOUR),
      post('a2', 'a', NOON + HOUR),
      post('a3', 'a', NOON),
    ])
    expect(entries.map((e) => postsOf(e).map((p) => p._id))).toEqual([['a1', 'a2', 'a3'], ['b1']])
    expect(isBatch(entries[0]!)).toBe(true)
  })

  it('leaves two posts, and posts of different days, on their own and in order', () => {
    const posts = [
      post('a1', 'a', NOON + 2 * HOUR),
      post('b1', 'b', NOON + HOUR),
      post('a2', 'a', NOON),
      post('a3', 'a', NOON - 24 * HOUR),
      post('a4', 'a', NOON - 48 * HOUR),
    ]
    expect(groupBatches(posts)).toEqual(posts)
  })
})
