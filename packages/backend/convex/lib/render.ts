import { refusal } from './open'

/** Opens a page in Firecrawl's browser, for sites that build themselves with JavaScript or turn robots away. */
export type Rendered = { ok: true; html: string } | { ok: false; error: string; empty?: boolean }

export const canRender = () => !!process.env.FIRECRAWL_API_KEY

export async function renderPage(url: string): Promise<Rendered> {
  const refused = refusal(url)
  if (refused) return { ok: false, error: refused }
  const response = await fetch('https://api.firecrawl.dev/v2/scrape', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}`,
      'content-type': 'application/json',
    },
    // maxAge: a copy from yesterday would hide today's change.
    body: JSON.stringify({ url, formats: ['rawHtml'], maxAge: 0, timeout: 45_000 }),
  })
  if (response.status === 402) return { ok: false, error: 'Out of browser checks', empty: true }
  const body = (await response.json().catch(() => null)) as {
    success?: boolean
    data?: { rawHtml?: string; metadata?: { statusCode?: number } }
  } | null
  const status = body?.data?.metadata?.statusCode ?? response.status
  if (!response.ok || !body?.success || !body.data?.rawHtml || status >= 400)
    return { ok: false, error: `HTTP ${status}` }
  return { ok: true, html: body.data.rawHtml }
}
