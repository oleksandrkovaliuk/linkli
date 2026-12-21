import { describe, expect, it } from 'vite-plus/test'
import { nextCheckAt } from './cadence'
import { extractUrls, normalizeUrl } from './url'

describe('normalizeUrl', () => {
  it('adds https, drops www, hash, tracking params and trailing slash', () => {
    expect(normalizeUrl('WWW.Overreacted.io/blog/?utm_source=x&page=2#top')).toBe(
      'https://overreacted.io/blog?page=2',
    )
  })
})

describe('extractUrls', () => {
  it('finds links in pasted text, keeps order, drops duplicates and bare words', () => {
    expect(
      extractUrls(
        'read https://a.com/x, then www.b.io/post.\nhttps://a.com/x#y\nhello world example',
      ),
    ).toEqual(['https://a.com/x', 'https://b.io/post'])
  })

  it('accepts a single bare domain on its own', () => {
    expect(extractUrls('  overreacted.io ')).toEqual(['https://overreacted.io'])
  })

  it('returns nothing for plain prose', () => {
    expect(extractUrls('just some notes, nothing to save')).toEqual([])
  })
})

const SIX_HOURS = 6 * 3_600_000

describe('nextCheckAt', () => {
  it('doubles the interval per error and caps at 32x', () => {
    expect(nextCheckAt('rss', 0, 0)).toBe(SIX_HOURS)
    expect(nextCheckAt('rss', 0, 2)).toBe(4 * SIX_HOURS)
    expect(nextCheckAt('rss', 0, 99)).toBe(32 * SIX_HOURS)
  })
})
