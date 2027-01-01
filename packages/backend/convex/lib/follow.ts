import { followOf, hostOf, normalizeUrl } from '@linkly/shared'
import type { Infer } from 'convex/values'
import { internal } from '../_generated/api'
import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'
import type { sourceKind } from '../schema'
import {
  articleTitle,
  discoverFeed,
  isChallenge,
  isFeed,
  pageTitle,
  parseFeed,
  visibleLines,
} from './feed'
import { assertRoomToFollow } from './limits'
import { openUrl, refusal } from './open'
import { pickFollow, speaksForSite } from './pick'
import { canRender } from './render'

type Kind = Infer<typeof sourceKind>
export type Watch = { kind: Kind; watchUrl: string }

/** A page is never this big; something made to fill our memory may be. */
const MAX_BYTES = 10 * 1024 * 1024

async function readBytes(response: Response): Promise<Uint8Array> {
  const reader = response.body?.getReader()
  if (!reader) return new Uint8Array()
  const chunks: Uint8Array[] = []
  let size = 0
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.length
    if (size > MAX_BYTES) {
      await reader.cancel()
      throw new Error('Too big to read')
    }
    chunks.push(next.value)
  }
  const bytes = new Uint8Array(size)
  let at = 0
  for (const chunk of chunks) {
    bytes.set(chunk, at)
    at += chunk.length
  }
  return bytes
}

/** `response.text()` always reads UTF-8, but older sites still answer in other alphabets. */
export async function readText(response: Response): Promise<string> {
  const bytes = await readBytes(response)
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
  const opened = await openUrl(url, { signal }).catch(() => null)
  if (!opened?.response.ok) return null
  const body = await readText(opened.response).catch(() => null)
  return body === null ? null : { url: normalizeUrl(opened.url), body }
}

/** Where the site lists its pages, if it does: in the usual place, or where robots.txt says. */
async function findSitemap(origin: string): Promise<string | undefined> {
  const read = (url: string) =>
    openUrl(url)
      .then(({ response }) => (response.ok ? readText(response) : ''))
      .catch(() => '')
  const isSitemap = (body: string) => /<(urlset|sitemapindex)\b/i.test(body)
  const usual = `${origin}/sitemap.xml`
  if (isSitemap(await read(usual))) return usual
  const listed = (await read(`${origin}/robots.txt`)).match(/^\s*sitemap:\s*(https?:\S+)/im)?.[1]
  return listed && !/\.gz$/i.test(listed) && isSitemap(await read(listed)) ? listed : undefined
}

export type Found = Watch & { url: string; title: string }

/** Less text than that and the page may be waiting for its JavaScript. */
export const THIN = 200
export const size = (lines: string[]) => lines.reduce((sum, line) => sum + line.length, 0)

/** What there is to follow at an address, and which of it we would pick. */
export async function detectSource(input: string) {
  const address = normalizeUrl(input)
  if (refusal(address)) return null
  const page = await fetchPage(address)
  const shut = !page || isChallenge(page.body)
  // Closed to robots, but a browser may still get in.
  if (shut && !canRender()) return null
  const url = shut ? address : page.url
  const body = shut ? '' : page.body
  const origin = new URL(url).origin
  const [front, sitemap] = await Promise.all([
    normalizeUrl(origin) === url ? { url, body } : fetchPage(origin),
    findSitemap(origin),
  ])

  const itself = isFeed(body)
  const feedUrl = itself ? url : discoverFeed(body, url)
  const siteFeedUrl = front ? discoverFeed(front.body, front.url) : undefined
  const listing = feedUrl ?? siteFeedUrl
  const feed = itself ? body : listing && (await fetchPage(listing))?.body
  const entries = feed ? parseFeed(feed, listing ?? url).flatMap((e) => addressOf(e.url)) : []
  const pasted = { url, body, isFeed: itself, feedUrl, siteFeedUrl, entries }

  const host = hostOf(url)
  const title = (itself ? undefined : pageTitle(body)) ?? host
  const place = speaksForSite(pasted)
    ? { url: normalizeUrl(origin), title: (front && pageTitle(front.body)) ?? host }
    : { url, title }
  const watch: Watch | undefined = listing
    ? { kind: 'rss', watchUrl: listing }
    : sitemap
      ? { kind: 'sitemap', watchUrl: sitemap }
      : undefined
  const posts: Found | undefined = watch && { ...place, ...watch }
  const changes: Found = { url, title, kind: 'page', watchUrl: url }
  return {
    url,
    host,
    title,
    articleTitle: itself ? undefined : articleTitle(body),
    posts,
    changes,
    pick: posts ? pickFollow(pasted) : ('changes' as const),
    /** Whether following the page itself will likely take browser checks. */
    browser: canRender() && (shut || size(visibleLines(body)) < THIN),
    /** For tabs opened before there was a pick. */
    options: posts ? [posts, changes] : [changes],
  }
}

const addressOf = (url: string) => (URL.canParse(url) ? [normalizeUrl(url)] : [])

/** A feed is the same wherever it was found; a sitemap is read for one part of a site. */
export const sameSource = (
  a: Pick<Doc<'sources'>, 'kind' | 'watch_url' | 'url'>,
  b: Watch & { url: string },
) => a.kind === b.kind && a.watch_url === b.watchUrl && (a.kind === 'rss' || a.url === b.url)

/** Whether a source is one a saved link follows. */
export const isFollowedBy = (
  source: Pick<Doc<'sources'>, 'url' | 'kind'>,
  save: Pick<Doc<'saves'>, 'source_url' | 'follow'>,
) => save.source_url === source.url && (!save.follow || save.follow === followOf(source.kind))

/** Adds what isn't followed yet. Returns how many were added. */
export async function followSource(
  ctx: MutationCtx,
  userId: Id<'users'>,
  input: { url: string; title: string; watches: Watch[]; fromSave?: boolean },
): Promise<number> {
  const url = normalizeUrl(input.url)
  const sources = await ctx.db
    .query('sources')
    .withIndex('by_user', (q) => q.eq('user_id', userId))
    .collect()
  const watches = input.watches.filter(
    (watch) => !sources.some((source) => sameSource(source, { ...watch, url })),
  )
  if (watches.length > 0) await assertRoomToFollow(ctx, userId, watches.length)
  const now = Date.now()
  for (const watch of watches) {
    const id = await ctx.db.insert('sources', {
      user_id: userId,
      url,
      host: hostOf(url),
      title: input.title.trim() || hostOf(url),
      kind: watch.kind,
      watch_url: watch.watchUrl,
      muted: false,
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
