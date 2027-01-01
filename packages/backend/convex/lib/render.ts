import { FirecrawlClient } from '@firecrawl/firecrawl-convex'
import { ConvexError } from 'convex/values'
import { components } from '../_generated/api'
import type { ActionCtx } from '../_generated/server'
import { refusal } from './open'

export type Rendered = { ok: true; html: string } | { ok: false; error: string; empty?: boolean }

const firecrawl = new FirecrawlClient(components.firecrawl)

export const canRender = () => !!process.env.FIRECRAWL_API_KEY

/** Opens a page in Firecrawl's browser, for sites that build themselves with JavaScript or turn robots away. */
export async function renderPage(ctx: ActionCtx, url: string): Promise<Rendered> {
  const refused = refusal(url)
  if (refused) return { ok: false, error: refused }
  try {
    const { rawHtml, metadata } = await firecrawl.scrape(ctx, url, {
      formats: ['rawHtml'],
      // A copy from yesterday would hide today's change.
      maxAge: 0,
      timeout: 45_000,
    })
    const status = metadata?.statusCode ?? 200
    if (status >= 400) return { ok: false, error: `HTTP ${status}` }
    if (!rawHtml) return { ok: false, error: 'The page came back empty' }
    return { ok: true, html: rawHtml }
  } catch (error) {
    if (!(error instanceof ConvexError)) throw error
    const { status } = error.data as { status?: number }
    if (status === 402) return { ok: false, error: 'Out of browser checks', empty: true }
    return { ok: false, error: status ? `HTTP ${status}` : "The browser didn't answer" }
  }
}
