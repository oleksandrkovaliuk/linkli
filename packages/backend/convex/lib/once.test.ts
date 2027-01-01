import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test'
import { readOnce } from './once'

const FEED = 'https://a.dev/feed'
const asked: Headers[] = []

beforeEach(() => {
  asked.length = 0
  vi.stubGlobal('fetch', (url: string, init: { headers: Record<string, string> }) => {
    const headers = new Headers(init.headers)
    asked.push(headers)
    if (url.includes('down')) return Promise.reject(new Error('down'))
    if (headers.get('if-none-match') === '"now"')
      return Promise.resolve(new Response(null, { status: 304 }))
    return Promise.resolve(new Response('posts', { headers: { etag: '"now"' } }))
  })
})
afterEach(() => vi.unstubAllGlobals())

it('opens an address once for everyone who last saw the same version', async () => {
  const once = readOnce()
  const since = { 'if-none-match': '"now"' }
  expect(await once.open(FEED, since)).toBeNull()
  expect(await once.open(FEED, since)).toBeNull()
  expect(asked).toHaveLength(1)
})

it('gives what it has read in full to anyone, whatever they saw last', async () => {
  const once = readOnce()
  const first = await once.open(FEED, { 'if-none-match': '"old"' })
  expect(first?.body).toBe('posts')
  expect(await once.open(FEED)).toBe(first)
  expect(await once.open(FEED, { 'if-none-match': '"older"' })).toBe(first)
  expect(asked).toHaveLength(1)
})

it('asks in full for someone new after others had nothing new', async () => {
  const once = readOnce()
  await once.open(FEED, { 'if-none-match': '"now"' })
  expect((await once.open(FEED))?.body).toBe('posts')
  expect(asked).toHaveLength(2)
})

it("doesn't ask a site that is down again for each person", async () => {
  const once = readOnce()
  await expect(once.open('https://down.dev')).rejects.toThrow('down')
  await expect(once.open('https://down.dev')).rejects.toThrow('down')
  expect(asked).toHaveLength(1)
})
