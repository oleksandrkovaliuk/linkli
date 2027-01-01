import { fetchPage, readText } from './follow'
import { openUrl } from './open'
import type { Rendered } from './render'

export type Opened = {
  status: number
  ok: boolean
  body: string
  etag?: string
  lastModified?: string
}

async function open(url: string, headers: Record<string, string>): Promise<Opened | null> {
  const { response } = await openUrl(url, { headers })
  if (response.status === 304) return null
  return {
    status: response.status,
    ok: response.ok,
    body: await readText(response),
    etag: response.headers.get('etag') ?? undefined,
    lastModified: response.headers.get('last-modified') ?? undefined,
  }
}

/** Keeps the answer, a failure too: a site that is down isn't asked again for each person. */
function keep<T>(kept: Map<string, Promise<T>>, key: string, read: () => Promise<T>): Promise<T> {
  const known = kept.get(key)
  if (known) return known
  const answer = read()
  kept.set(key, answer)
  return answer
}

/** Reads each address once for everyone who follows it. Good for one run: nothing in it gets old. */
export function readOnce() {
  const whole = new Map<string, Opened>()
  const answers = new Map<string, Promise<Opened | null>>()
  const pages = new Map<string, ReturnType<typeof fetchPage>>()
  const rendered = new Map<string, Rendered>()
  return {
    rendered,
    /** Null when the site says nothing is new since what `headers` tell. */
    open: async (url: string, headers: Record<string, string> = {}) => {
      const known = whole.get(url)
      if (known) return known
      const opened = await keep(answers, JSON.stringify([url, headers]), () => open(url, headers))
      if (opened) whole.set(url, opened)
      return opened
    },
    page: (url: string) => keep(pages, url, () => fetchPage(url)),
  }
}
export type Once = ReturnType<typeof readOnce>
