import { nextCheckAt } from '@linkly/shared'
import { v, type Infer } from 'convex/values'
import { internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import {
  internalAction,
  internalMutation,
  internalQuery,
  type ActionCtx,
  type MutationCtx,
} from './_generated/server'
import { compare, EMPTY_MEMORY, excerpt, type Memory } from './lib/changes'
import {
  articleTitle,
  isChallenge,
  pageTitle,
  parseFeed,
  parseSitemap,
  parseSitemapIndex,
  sha256,
  shortHash,
  underAddress,
  visibleLines,
} from './lib/feed'
import { fetchPage, readText, USER_AGENT } from './lib/follow'
import { limits } from './lib/limits'
import { canRender, renderPage } from './lib/render'
import { BATCH_MIN } from './lib/rows'
import { change } from './schema'

const BATCH = 100
const CLAIM_MS = 10 * 60 * 1000
/** How soon a page is looked at again to learn what moves by itself. */
const SETTLE_MS = 10 * 60 * 1000
const FIRST_RUN_NEW = 3
const MAX_ENTRIES = 300
/** Beyond that at once, a site was moved or rebuilt: nobody wrote that much since the last check. */
const MAX_FRESH = 30
const MAX_ADDRESSES = 50_000
const MAX_TITLES = 10
/** Less text than that and the page may be waiting for its JavaScript. */
const THIN = 200
const MAX_TEXT = 250_000

const entry = v.object({
  guid: v.string(),
  url: v.string(),
  title: v.string(),
  publishedAt: v.optional(v.number()),
  change: v.optional(change),
})
type Entry = Infer<typeof entry>

const outcome = v.object({
  entries: v.array(entry),
  etag: v.optional(v.string()),
  lastModified: v.optional(v.string()),
  contentHash: v.optional(v.string()),
  rendered: v.optional(v.boolean()),
  snapshot: v.optional(
    v.object({ text: v.string(), memory: v.optional(v.string()), settled: v.boolean() }),
  ),
})
type Outcome = Infer<typeof outcome>

/** Not a failure: the page is fine, we have run out of ways to open it. */
class Paused extends Error {
  constructor(readonly until: number) {
    super('Out of page renders')
  }
}

export const tick = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const due = await ctx.db
      .query('sources')
      .withIndex('by_next_check', (q) => q.lte('next_check_at', now))
      .take(BATCH)
    for (const source of due) {
      if (source.muted) {
        await ctx.db.patch(source._id, { next_check_at: nextCheckAt(source, now, 0) })
        continue
      }
      await ctx.db.patch(source._id, { next_check_at: now + CLAIM_MS })
      await ctx.scheduler.runAfter(0, internal.crawler.check, { sourceId: source._id })
    }
  },
})

export const get = internalQuery({
  args: { sourceId: v.id('sources') },
  handler: async (ctx, { sourceId }) => {
    const source = await ctx.db.get(sourceId)
    if (!source) return null
    const snapshot = await ctx.db
      .query('snapshots')
      .withIndex('by_source', (q) => q.eq('source_id', sourceId))
      .unique()
    return { source, snapshot }
  },
})

export const forget = internalMutation({
  args: { sourceId: v.id('sources') },
  handler: async (ctx, { sourceId }) => {
    const snapshots = await ctx.db
      .query('snapshots')
      .withIndex('by_source', (q) => q.eq('source_id', sourceId))
      .collect()
    for (const snapshot of snapshots) await ctx.db.delete(snapshot._id)
  },
})

/** Takes one page render, or says when there will be more. */
export const takeRender = internalMutation({
  args: { userId: v.id('users') },
  handler: async (ctx, { userId }) => {
    const everyone = await limits.check(ctx, 'renders')
    const each = await limits.check(ctx, 'rendersEach', { key: userId })
    if (!everyone.ok || !each.ok)
      return { ok: false, retryAfter: Math.max(everyone.retryAfter ?? 0, each.retryAfter ?? 0) }
    await limits.limit(ctx, 'renders')
    await limits.limit(ctx, 'rendersEach', { key: userId })
    return { ok: true, retryAfter: 0 }
  },
})

type Snapshot = Doc<'snapshots'> | null

export const check = internalAction({
  args: { sourceId: v.id('sources') },
  handler: async (ctx, { sourceId }) => {
    const found = await ctx.runQuery(internal.crawler.get, { sourceId })
    if (!found) return
    const { source, snapshot } = found
    try {
      const read = { rss: readFeed, sitemap: readSitemap, page: readPage }[source.kind]
      const result = await read(ctx, source, snapshot)
      await ctx.runMutation(internal.crawler.record, { sourceId, result })
    } catch (error) {
      await ctx.runMutation(
        internal.crawler.fail,
        error instanceof Paused
          ? { sourceId, error: error.message, pausedUntil: error.until }
          : { sourceId, error: error instanceof Error ? error.message : String(error) },
      )
    }
  },
})

/** Null when the site says nothing is new since last time. */
async function open(source: Doc<'sources'>, conditional: boolean) {
  const headers: Record<string, string> = { 'user-agent': USER_AGENT }
  if (conditional && source.etag) headers['if-none-match'] = source.etag
  if (conditional && source.last_modified) headers['if-modified-since'] = source.last_modified
  const response = await fetch(source.watch_url, { headers, redirect: 'follow' })
  if (response.status === 304) return null
  return {
    status: response.status,
    ok: response.ok,
    body: await readText(response),
    etag: response.headers.get('etag') ?? undefined,
    lastModified: response.headers.get('last-modified') ?? undefined,
  }
}

async function readFeed(_ctx: ActionCtx, source: Doc<'sources'>): Promise<Outcome> {
  const page = await open(source, true)
  if (!page) return { entries: [] }
  if (!page.ok) throw new Error(`HTTP ${page.status}`)
  const { etag, lastModified } = page
  const entries = parseFeed(page.body, source.watch_url)
    .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0))
    .slice(0, MAX_ENTRIES)
  const contentHash = await sha256(entries.map((e) => e.guid).join('\n'))
  return {
    entries: contentHash === source.content_hash ? [] : entries,
    contentHash,
    etag,
    lastModified,
  }
}

/** New addresses only. That a page was edited can't be read off a sitemap: many sites date every
 * page anew each time they are built. Watching the page itself is for that. */
async function readSitemap(
  _ctx: ActionCtx,
  source: Doc<'sources'>,
  snapshot: Snapshot,
): Promise<Outcome> {
  const page = await open(source, !!snapshot)
  if (!page) return { entries: [] }
  if (!page.ok) throw new Error(`HTTP ${page.status}`)
  const index = /<sitemapindex\b/i.test(page.body)
  const bodies = index
    ? await Promise.all(
        parseSitemapIndex(page.body).map((url) =>
          fetchPage(url).then((child) => {
            // Without it, its pages would look new once it is back.
            if (!child) throw new Error(`Couldn't open ${url}`)
            return child.body
          }),
        ),
      )
    : [page.body]
  const all = bodies
    .flatMap(parseSitemap)
    .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0))
    .slice(0, MAX_ADDRESSES)
  if (all.length === 0) throw new Error('The sitemap is empty')

  const known = new Set(snapshot?.text.split('\n'))
  const hashes = all.map((e) => shortHash(e.url))
  const section = underAddress(all, source.url)
  const unseen = section.filter((e) => !known.has(shortHash(e.url)))
  const entries: Entry[] = snapshot
    ? unseen.length > MAX_FRESH
      ? []
      : await withTitles(unseen)
    : // Without dates there is no telling which are the latest.
      section.filter((e) => e.publishedAt !== undefined).slice(0, MAX_FRESH)
  return {
    entries,
    // An index can stay the same while the sitemaps it points to change.
    ...(index ? {} : { etag: page.etag, lastModified: page.lastModified }),
    // Addresses that left are kept, so that none is new twice.
    snapshot: {
      text: [...new Set([...hashes, ...known])].slice(0, MAX_ADDRESSES).join('\n'),
      settled: true,
    },
  }
}

async function withTitles(entries: Entry[]): Promise<Entry[]> {
  const titled = await Promise.all(
    entries.slice(0, MAX_TITLES).map(async (e) => {
      const page = await fetchPage(e.url).catch(() => null)
      return { ...e, title: (page && articleTitle(page.body)) || e.title }
    }),
  )
  return [...titled, ...entries.slice(MAX_TITLES)]
}

const size = (lines: string[]) => lines.reduce((sum, line) => sum + line.length, 0)

async function readPage(
  ctx: ActionCtx,
  source: Doc<'sources'>,
  snapshot: Snapshot,
): Promise<Outcome> {
  const page = source.rendered ? undefined : await open(source, !!snapshot?.settled)
  if (page === null) return { entries: [] }

  let html = page?.ok && !isChallenge(page.body) ? page.body : undefined
  let lines = html === undefined ? [] : visibleLines(html)
  const shut =
    page !== undefined &&
    ([401, 403, 429, 503].includes(page.status) || (page.ok && html === undefined))
  if (page && !page.ok && !shut) throw new Error(`HTTP ${page.status}`)

  let rendered = source.rendered
  const undecided = rendered === undefined && size(lines) < THIN
  if (rendered || shut || undecided) {
    const opened = canRender() ? await render(ctx, source) : null
    const better = opened ? visibleLines(opened) : []
    if (opened && (rendered || shut || size(better) > 2 * size(lines))) {
      html = opened
      lines = better
      rendered = true
    } else if (undecided && opened) rendered = false
  } else rendered = false

  if (shut && html === undefined) throw new Error(`HTTP ${page.status}`)
  if (html === undefined || lines.length === 0) throw new Error('The page came back empty')

  const before = snapshot?.text.split('\n')
  // Reading it another way finds other text, which is no change to the page.
  const comparable = before && !!source.rendered === !!rendered
  if (comparable && size(before) > 10 * THIN && size(lines) < size(before) / 10)
    throw new Error('Most of the page was missing')

  const text = clip(lines)
  const memory = snapshot?.memory ? (JSON.parse(snapshot.memory) as Memory) : EMPTY_MEMORY
  const result = comparable
    ? compare(before, text.split('\n'), memory, !snapshot?.settled)
    : { added: [], removed: [], memory }
  const changed = result.added.length + result.removed.length > 0
  return {
    entries: changed
      ? [
          {
            // The same text can come back later and be news again.
            guid: `${source.watch_url}#${Date.now()}`,
            url: source.watch_url,
            title: pageTitle(html) ?? source.title,
            change: excerpt(result),
          },
        ]
      : [],
    etag: page?.etag,
    lastModified: page?.lastModified,
    rendered,
    snapshot: { text, memory: JSON.stringify(result.memory), settled: !!comparable },
  }
}

function clip(lines: string[]): string {
  const text = lines.join('\n')
  return text.length > MAX_TEXT ? text.slice(0, text.lastIndexOf('\n', MAX_TEXT)) : text
}

async function render(ctx: ActionCtx, source: Doc<'sources'>): Promise<string> {
  const { ok, retryAfter } = await ctx.runMutation(internal.crawler.takeRender, {
    userId: source.user_id,
  })
  if (!ok) throw new Paused(Date.now() + retryAfter)
  const page = await renderPage(source.watch_url)
  if (page.ok) return page.html
  if (page.empty) throw new Paused(Date.now() + 24 * 60 * 60 * 1000)
  throw new Error(page.error)
}

export const fail = internalMutation({
  args: { sourceId: v.id('sources'), error: v.string(), pausedUntil: v.optional(v.number()) },
  handler: async (ctx, { sourceId, error, pausedUntil }) => {
    const source = await ctx.db.get(sourceId)
    if (!source) return
    const now = Date.now()
    const errorCount = pausedUntil ? source.error_count : source.error_count + 1
    await ctx.db.patch(sourceId, {
      error_count: errorCount,
      last_error: pausedUntil ? undefined : error,
      last_checked_at: now,
      paused_until: pausedUntil,
      next_check_at: pausedUntil ?? nextCheckAt(source, now, errorCount),
    })
  },
})

/** What a site had before it was followed is there to look at, but only the latest is news. */
async function isFirstRun(ctx: MutationCtx, source: Doc<'sources'>) {
  if (source.kind === 'page') return false
  const before = await (
    source.kind === 'sitemap'
      ? ctx.db.query('snapshots').withIndex('by_source', (q) => q.eq('source_id', source._id))
      : ctx.db.query('posts').withIndex('by_source_guid', (q) => q.eq('source_id', source._id))
  ).first()
  return !before
}

async function keepSnapshot(
  ctx: MutationCtx,
  source: Doc<'sources'>,
  snapshot: NonNullable<Outcome['snapshot']>,
) {
  const existing = await ctx.db
    .query('snapshots')
    .withIndex('by_source', (q) => q.eq('source_id', source._id))
    .unique()
  if (existing) await ctx.db.patch(existing._id, snapshot)
  else await ctx.db.insert('snapshots', { source_id: source._id, ...snapshot })
}

export const record = internalMutation({
  args: { sourceId: v.id('sources'), result: outcome },
  handler: async (ctx, { sourceId, result }) => {
    const source = await ctx.db.get(sourceId)
    if (!source) return
    const now = Date.now()
    const firstRun = await isFirstRun(ctx, source)
    // All from now, they are one row of Updates instead of one for each day the site ever wrote.
    const together = firstRun && result.entries.length >= BATCH_MIN
    const fresh: Id<'posts'>[] = []
    for (const found of result.entries) {
      const seen = await ctx.db
        .query('posts')
        .withIndex('by_source_guid', (q) => q.eq('source_id', source._id).eq('guid', found.guid))
        .unique()
      if (seen) continue
      // The same post can arrive through the feed and the sitemap: keep the first one.
      if (source.kind !== 'page') {
        const known = await ctx.db
          .query('posts')
          .withIndex('by_user_url', (q) => q.eq('user_id', source.user_id).eq('url', found.url))
          .first()
        if (known) continue
      }
      const id: Id<'posts'> = await ctx.db.insert('posts', {
        user_id: source.user_id,
        source_id: source._id,
        guid: found.guid,
        url: found.url,
        title: found.title,
        kind: source.kind === 'page' ? 'changed' : 'new',
        change: found.change,
        published_at: found.publishedAt,
        discovered_at: now,
        // A millisecond apart keeps them in the site's own order.
        at:
          source.kind === 'page'
            ? now
            : ((together ? undefined : found.publishedAt) ?? now - fresh.length - 1),
        read_at: firstRun && fresh.length >= FIRST_RUN_NEW ? now : undefined,
      })
      fresh.push(id)
    }
    if (result.snapshot) await keepSnapshot(ctx, source, result.snapshot)
    const rendered = result.rendered ?? source.rendered
    await ctx.db.patch(source._id, {
      error_count: 0,
      last_error: undefined,
      paused_until: undefined,
      last_checked_at: now,
      next_check_at:
        result.snapshot?.settled === false
          ? now + SETTLE_MS
          : nextCheckAt({ ...source, rendered }, now, 0),
      etag: result.etag ?? source.etag,
      last_modified: result.lastModified ?? source.last_modified,
      content_hash: result.contentHash ?? source.content_hash,
      rendered,
    })
    if (source.alert && !source.muted && !firstRun && fresh.length > 0)
      await ctx.scheduler.runAfter(0, internal.emails.alert, { sourceId, postIds: fresh })
  },
})
