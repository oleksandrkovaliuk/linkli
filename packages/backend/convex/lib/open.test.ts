import { afterEach, expect, test, vi } from 'vite-plus/test'
import { isBlocked, openUrl } from './open'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const site = (pages: Record<string, string | null>) => {
  const opened: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    opened.push(url)
    const to = pages[url]
    return to ? new Response(null, { status: 302, headers: { location: to } }) : new Response('ok')
  })
  return opened
}

test('follows redirects and says where it ended', async () => {
  site({ 'https://a.com/': '/blog' })
  expect((await openUrl('https://a.com/')).url).toBe('https://a.com/blog')
})

test('never opens a private address, even when a public page points there', async () => {
  const opened = site({ 'https://a.com/': 'http://169.254.169.254/latest' })
  await expect(openUrl('https://a.com/')).rejects.toThrow()
  await expect(openUrl('http://localhost:3000')).rejects.toThrow()
  expect(opened).toEqual(['https://a.com/'])
})

test('gives up on a page that redirects to itself', async () => {
  site({ 'https://a.com/': 'https://a.com/' })
  await expect(openUrl('https://a.com/')).rejects.toThrow('Too many redirects')
})

test('gives up on a site that never answers', async () => {
  vi.useFakeTimers()
  vi.stubGlobal(
    'fetch',
    (_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason)),
      ),
  )
  const opened = expect(openUrl('https://a.com/')).rejects.toThrow('Took too long to answer')
  await vi.advanceTimersByTimeAsync(20_000)
  await opened
})

test('stays away from sites that asked, with their subdomains', () => {
  const list = 'a.com, B.org'
  expect(isBlocked('https://www.a.com/x', list)).toBe(true)
  expect(isBlocked('https://blog.b.org', list)).toBe(true)
  expect(isBlocked('https://nota.com', list)).toBe(false)
  expect(isBlocked('https://a.com', '')).toBe(false)
})
