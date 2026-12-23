import { hostOf, normalizeUrl } from '@linkly/shared'
import type { Infer } from 'convex/values'
import { internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'
import type { sourceKind } from '../schema'
import { articleTitle, discoverFeed, isChallenge, isFeed, pageTitle } from './feed'
import { assertRoom } from './limits'
import { canRender } from './render'

export const USER_AGENT = 'LinkliBot/1.0 (+https://linkli.tech)'

type Kind = Infer<typeof sourceKind>
export type Watch = { kind: Kind; watchUrl: string }

/** `response.text()` always reads UTF-8, but older sites still answer in other alphabets. */
export async function readText(response: Response): Promise<string> {
  const bytes = await response.arrayBuffer()
  const utf8 = new TextDecoder().decode(bytes)
  const charset =
    /charset=["']?([\w-]+)/i.exec(response.headers.get('content-type') ?? '')?.[1] ??
    /<meta[^>]+charset=["']?([\w-]+)|<\?xml[^>]+encoding=["']([\w-]+)/i
      .exec(utf8.slice(0, 2000))
      ?.slice(1)
      .find(Boolean)
  if (!charset || /^utf-?8$/i.test(charset)) return utf8
  try {
    return new TextDecoder(charset).decode(bytes)
  } catch {
    return utf8
  }
}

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
  const body = await readText(response).catch(() => null)
  return body === null ? null : { url: normalizeUrl(response.url || url), body }
}

/** Where the site lists its pages, if it does: in the usual place, or where robots.txt says. */
async function findSitemap(origin: string): Promise<string | undefined> {
  const read = (url: string) =>
    fetch(url, { headers: { 'user-agent': USER_AGENT } })
      .then((r) => (r.ok ? readText(r) : ''))
      .catch(() => '')
  const isSitemap = (body: string) => /<(urlset|sitemapindex)\b/i.test(body)
  const usual = `${origin}/sitemap.xml`
  if (isSitemap(await read(usual))) return usual
  const listed = (await read(`${origin}/robots.txt`)).match(/^\s*sitemap:\s*(https?:\S+)/im)?.[1]
  return listed && !/\.gz$/i.test(listed) && isSitemap(await read(listed)) ? listed : undefined
}

/** What Linkli can watch at `url`, best signal first: feed, then sitemap, then the page. */
export async function detectSource(input: string) {
  const address = normalizeUrl(input)
  const page = await fetchPage(address)
  const shut = !page || isChallenge(page.body)
  // Closed to robots, but a browser may still get in.
  if (shut && !canRender()) return null
  const url = shut ? address : page.url
  const body = shut ? '' : page.body
  const feed = isFeed(body)
  const feedUrl = feed ? url : discoverFeed(body, url)
  const sitemap = await findSitemap(new URL(url).origin)
  const options: Watch[] = [
    ...(feedUrl ? [{ kind: 'rss' as const, watchUrl: feedUrl }] : []),
    ...(sitemap ? [{ kind: 'sitemap' as const, watchUrl: sitemap }] : []),
    { kind: 'page' as const, watchUrl: url },
  ]
  return {
    url,
    host: hostOf(url),
    title: (feed ? undefined : pageTitle(body)) ?? hostOf(url),
    articleTitle: feed ? undefined : articleTitle(body),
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
  if (watches.length > 0)
    await assertRoom(ctx, userId, watches.filter((w) => w.kind === 'page').length)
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
  // Later and apart: a snapshot is too big to keep for undo, and a source that comes back takes a new one.
  await ctx.scheduler.runAfter(0, internal.crawler.forget, { sourceId: id })
}
