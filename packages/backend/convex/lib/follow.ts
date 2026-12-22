import { hostOf, normalizeUrl } from '@linkly/shared'
import type { Infer } from 'convex/values'
import { internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'
import type { sourceKind } from '../schema'
import { articleTitle, discoverFeed, isFeed, pageTitle } from './feed'

export const USER_AGENT = 'LinklyBot/1.0 (+https://linkly.app)'

type Kind = Infer<typeof sourceKind>
export type Watch = { kind: Kind; watchUrl: string }

export async function fetchPage(
  url: string,
  signal?: AbortSignal,
): Promise<{ url: string; body: string } | null> {
  const response = await fetch(url, {
    headers: { 'user-agent': USER_AGENT },
    redirect: 'follow',
    signal,
  }).catch(() => null)
  if (!response?.ok) return null
  const body = await response.text().catch(() => null)
  return body === null ? null : { url: normalizeUrl(response.url || url), body }
}

/** What Linkly can watch at `url`, best signal first: feed, then sitemap, then the page. */
export async function detectSource(url: string) {
  const page = await fetchPage(normalizeUrl(url))
  if (!page) return null
  const feed = isFeed(page.body)
  const feedUrl = feed ? page.url : discoverFeed(page.body, page.url)
  const sitemapUrl = `${new URL(page.url).origin}/sitemap.xml`
  const sitemap = await fetch(sitemapUrl, { headers: { 'user-agent': USER_AGENT } })
    .then(async (r) => (r.ok && /<urlset\b/i.test(await r.text()) ? sitemapUrl : undefined))
    .catch(() => undefined)
  const options: Watch[] = [
    ...(feedUrl ? [{ kind: 'rss' as const, watchUrl: feedUrl }] : []),
    ...(sitemap ? [{ kind: 'sitemap' as const, watchUrl: sitemap }] : []),
    { kind: 'page' as const, watchUrl: page.url },
  ]
  return {
    url: page.url,
    host: hostOf(page.url),
    title: (feed ? undefined : pageTitle(page.body)) ?? hostOf(page.url),
    articleTitle: feed ? undefined : articleTitle(page.body),
    options,
  }
}

/** Inserts the watches not already followed at `url`. Returns how many were added. */
export async function followSource(
  ctx: MutationCtx,
  userId: Id<'users'>,
  input: { url: string; title: string; watches: Watch[]; fromSave?: boolean },
): Promise<number> {
  const url = normalizeUrl(input.url)
  const existing = await ctx.db
    .query('sources')
    .withIndex('by_user_url', (q) => q.eq('user_id', userId).eq('url', url))
    .collect()
  const watches = input.watches.filter((w) => !existing.some((e) => e.kind === w.kind))
  const now = Date.now()
  for (const watch of watches) {
    const id = await ctx.db.insert('sources', {
      user_id: userId,
      url,
      host: hostOf(url),
      title: input.title.trim() || hostOf(url),
      kind: watch.kind,
      watch_url: watch.watchUrl,
      muted: existing[0]?.muted ?? false,
      error_count: 0,
      next_check_at: now,
      from_save: input.fromSave,
      created_at: now,
    })
    await ctx.scheduler.runAfter(0, internal.crawler.check, { sourceId: id })
  }
  return watches.length
}

export async function removeSource(ctx: MutationCtx, id: Id<'sources'>) {
  const posts = await ctx.db
    .query('posts')
    .withIndex('by_source_guid', (q) => q.eq('source_id', id))
    .collect()
  await Promise.all(posts.map((post) => ctx.db.delete(post._id)))
  await ctx.db.delete(id)
}
