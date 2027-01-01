import { Workpool } from '@convex-dev/workpool'
import { DAY, HOUR, nextCheckAt } from '@linkly/shared'
import { v, type Infer } from 'convex/values'
import { components, internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import {
  internalAction,
  internalMutation,
  internalQuery,
  type ActionCtx,
  type MutationCtx,
} from './_generated/server'
import { type Change, compare, EMPTY_MEMORY, excerpt, learn, type Memory } from './lib/changes'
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
import { size, THIN } from './lib/follow'
import { type Once, type Opened, readOnce } from './lib/once'
import { canRender, type Rendered, renderPage } from './lib/render'
import { BATCH_MIN } from './lib/rows'
import { change, spent } from './schema'

const BATCH = 100
/** A check that died is due again after this. Longer than one may wait for its turn. */
const CLAIM_MS = HOUR
/** How soon a page is looked at again to learn what moves by itself. */
const SETTLE_MS = 10 * 60 * 1000
const FIRST_RUN_NEW = 3
const MAX_ENTRIES = 300
/** Beyond that at once, a site was moved or rebuilt: nobody wrote that much since the last check. */
const MAX_FRESH = 30
const MAX_ADDRESSES = 50_000
const MAX_TITLES = 10
const MAX_TEXT = 250_000
/** A browser has to find this many times the text to be worth its price at every check. */
const WORTH_RENDERING = 2
/** A page this long that comes back this many times shorter was not read right. */
const LONG_PAGE = 10 * THIN
const MOSTLY_MISSING = 10
/** Turned away, which a browser may not be. */
const SHUT_STATUSES = [401, 403, 429, 503]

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
  constructor(
    readonly until: number,
    readonly by: Infer<typeof spent>,
  ) {
    super('Out of browser checks')
  }
}

/** Convex's free plan runs 20 at once in all pools together, and emails need some. */
const checks = new Workpool(components.checks, { maxParallelism: 10 })

export const tick = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const due = await ctx.db
      .query('sources')
      .withIndex('by_next_check', (q) => q.lte('next_check_at', now))
      .take(BATCH)
    const byAddress = new Map<string, Id<'sources'>[]>()
    for (const source of due) {
      if (source.muted) {
        await ctx.db.patch(source._id, { next_check_at: nextCheckAt(source, now, 0) })
        continue
      }
      await ctx.db.patch(source._id, { next_check_at: now + CLAIM_MS })
      byAddress.set(source.watch_url, [...(byAddress.get(source.watch_url) ?? []), source._id])
    }
    await checks.enqueueActionBatch(
      ctx,
      internal.crawler.checkTogether,
      [...byAddress.values()].map((sourceIds) => ({ sourceIds })),
    )
    if (due.length === BATCH) await ctx.scheduler.runAfter(0, internal.crawler.tick)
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

type Snapshot = Doc<'snapshots'> | null

async function checkOne(ctx: ActionCtx, sourceId: Id<'sources'>, once: Once) {
  const found = await ctx.runQuery(internal.crawler.get, { sourceId })
  if (!found) return
  const { source, snapshot } = found
  try {
    const read = { rss: readFeed, sitemap: readSitemap, page: readPage }[source.kind]
    const result = await read(ctx, source, snapshot, once)
    await ctx.runMutation(internal.crawler.record, { sourceId, result })
  } catch (error) {
    await ctx.runMutation(
      internal.crawler.fail,
      error instanceof Paused
        ? { sourceId, error: error.message, pausedUntil: error.until, pausedBy: error.by }
        : { sourceId, error: error instanceof Error ? error.message : String(error) },
    )
  }
}

export const check = internalAction({
  args: { sourceId: v.id('sources') },
  handler: (ctx, { sourceId }) => checkOne(ctx, sourceId, readOnce()),
})

/** Sources of different people with one address, which is opened once for them all. */
export const checkTogether = internalAction({
  args: { sourceIds: v.array(v.id('sources')) },
  handler: async (ctx, { sourceIds }) => {
    const once = readOnce()
    // One after another, so that each finds what those before it opened.
    for (const sourceId of sourceIds) await checkOne(ctx, sourceId, once)
  },
})

/** Headers that let the site answer that nothing is new since last time. */
function sinceLastTime(source: Doc<'sources'>) {
  const headers: Record<string, string> = {}
  if (source.etag) headers['if-none-match'] = source.etag
  if (source.last_modified) headers['if-modified-since'] = source.last_modified
  return headers
}

const latestFirst = (a: { publishedAt?: number }, b: { publishedAt?: number }) =>
  (b.publishedAt ?? 0) - (a.publishedAt ?? 0)

async function readFeed(
  _ctx: ActionCtx,
  source: Doc<'sources'>,
  _snapshot: Snapshot,
  once: Once,
): Promise<Outcome> {
  const page = await once.open(source.watch_url, sinceLastTime(source))
  if (!page) return { entries: [] }
  if (!page.ok) throw new Error(`HTTP ${page.status}`)
  const { etag, lastModified } = page
  const entries = parseFeed(page.body, source.watch_url).sort(latestFirst).slice(0, MAX_ENTRIES)
  const contentHash = await sha256(entries.map((e) => e.guid).join('\n'))
  return {
    entries: contentHash === source.content_hash ? [] : entries,
    contentHash,
    etag,
    lastModified,
  }
}

/** New addresses only. That a page was edited can't be read off a sitemap: many sites date every
 * page anew each time they are built. Following the page itself is for that. */
async function readSitemap(
  _ctx: ActionCtx,
  source: Doc<'sources'>,
  snapshot: Snapshot,
  once: Once,
): Promise<Outcome> {
  const page = await once.open(source.watch_url, snapshot ? sinceLastTime(source) : {})
  if (!page) return { entries: [] }
  if (!page.ok) throw new Error(`HTTP ${page.status}`)
  const isIndex = /<sitemapindex\b/i.test(page.body)
  const bodies = isIndex ? await openSitemaps(once, parseSitemapIndex(page.body)) : [page.body]
  const all = bodies.flatMap(parseSitemap).sort(latestFirst).slice(0, MAX_ADDRESSES)
  if (all.length === 0) throw new Error('The sitemap is empty')

  const known = new Set(snapshot?.text.split('\n'))
  const hashes = all.map((e) => shortHash(e.url))
  const section = underAddress(all, source.url)
  return {
    entries: snapshot ? await unseenIn(once, section, known) : latestOf(section),
    // An index can stay the same while the sitemaps it points to change.
    ...(isIndex ? {} : { etag: page.etag, lastModified: page.lastModified }),
    // Addresses that left are kept, so that none is new twice.
    snapshot: {
      text: [...new Set([...hashes, ...known])].slice(0, MAX_ADDRESSES).join('\n'),
      settled: true,
    },
  }
}

function openSitemaps(once: Once, urls: string[]): Promise<string[]> {
  return Promise.all(
    urls.map(async (url) => {
      const page = await once.page(url)
      // Without it, its pages would look new once it is back.
      if (!page) throw new Error(`Couldn't open ${url}`)
      return page.body
    }),
  )
}

/** Without dates there is no telling which are the latest. */
function latestOf(entries: Entry[]): Entry[] {
  return entries.filter((e) => e.publishedAt !== undefined).slice(0, MAX_FRESH)
}

async function unseenIn(once: Once, entries: Entry[], known: Set<string>): Promise<Entry[]> {
  const unseen = entries.filter((e) => !known.has(shortHash(e.url)))
  if (unseen.length > MAX_FRESH) return []
  return withTitles(once, unseen)
}

async function withTitles(once: Once, entries: Entry[]): Promise<Entry[]> {
  const titled = await Promise.all(
    entries.slice(0, MAX_TITLES).map(async (e) => {
      const page = await once.page(e.url).catch(() => null)
      return { ...e, title: (page && articleTitle(page.body)) || e.title }
    }),
  )
  return [...titled, ...entries.slice(MAX_TITLES)]
}

/** A page's text, and whether it takes a browser to get it: undefined while that isn't known. */
type Reading = { html?: string; lines: string[]; rendered?: boolean }

async function readPage(
  ctx: ActionCtx,
  source: Doc<'sources'>,
  snapshot: Snapshot,
  once: Once,
): Promise<Outcome> {
  const page = source.rendered
    ? undefined
    : await once.open(source.watch_url, snapshot?.settled ? sinceLastTime(source) : {})
  if (page === null) return { entries: [] }

  const { html, lines, rendered } = await readLines(ctx, source, page, once)
  if (html === undefined || lines.length === 0) throw new Error('The page came back empty')

  const text = clip(lines)
  // Reading it another way finds other text, which is no change to the page.
  const isComparable = !!snapshot && !!source.rendered === !!rendered
  if (isComparable) assertWhole(lines, snapshot.text.split('\n'))
  const { memory, ...found } = isComparable
    ? compareWith(snapshot, text)
    : { added: [], removed: [], memory: memoryOf(snapshot) }
  const hasChanged = found.added.length + found.removed.length > 0
  return {
    entries: hasChanged ? [changeEntry(source, html, found)] : [],
    etag: page?.etag,
    lastModified: page?.lastModified,
    rendered,
    snapshot: { text, memory: JSON.stringify(memory), settled: isComparable },
  }
}

/** `page` is undefined for one that is only ever read in a browser. */
async function readLines(
  ctx: ActionCtx,
  source: Doc<'sources'>,
  page: Opened | undefined,
  once: Once,
): Promise<Reading> {
  const html = page?.ok && !isChallenge(page.body) ? page.body : undefined
  const plain: Reading = { html, lines: html === undefined ? [] : visibleLines(html) }
  if (!page) return readInBrowser(ctx, source, plain, once)

  const isShut = SHUT_STATUSES.includes(page.status) || (page.ok && html === undefined)
  if (!page.ok && !isShut) throw new Error(`HTTP ${page.status}`)
  if (isShut) {
    const reading = await readInBrowser(ctx, source, plain, once)
    if (reading.html === undefined) throw new Error(`HTTP ${page.status}`)
    return reading
  }

  const isUndecided = source.rendered === undefined && size(plain.lines) < THIN
  if (!isUndecided) return { ...plain, rendered: false }
  const reading = await readInBrowser(ctx, source, plain, once)
  if (!reading.rendered) return plain
  const isWorthIt = size(reading.lines) > WORTH_RENDERING * size(plain.lines)
  return isWorthIt ? reading : { ...plain, rendered: false }
}

/** Gives back what it was given when there is no browser to read it in. */
async function readInBrowser(
  ctx: ActionCtx,
  source: Doc<'sources'>,
  plain: Reading,
  once: Once,
): Promise<Reading> {
  const html = canRender() ? await render(ctx, source, once) : ''
  if (!html) return { ...plain, rendered: source.rendered }
  return { html, lines: visibleLines(html), rendered: true }
}

function assertWhole(lines: string[], before: string[]) {
  const wasLong = size(before) > LONG_PAGE
  if (wasLong && size(lines) < size(before) / MOSTLY_MISSING)
    throw new Error('Most of the page was missing')
}

function memoryOf(snapshot: Snapshot): Memory {
  return snapshot?.memory ? (JSON.parse(snapshot.memory) as Memory) : EMPTY_MEMORY
}

function compareWith(snapshot: NonNullable<Snapshot>, text: string): Change & { memory: Memory } {
  const before = snapshot.text.split('\n')
  const after = text.split('\n')
  const memory = memoryOf(snapshot)
  if (snapshot.settled) return compare(before, after, memory)
  return { added: [], removed: [], memory: learn(before, after, memory) }
}

function changeEntry(source: Doc<'sources'>, html: string, found: Change): Entry {
  return {
    // The same text can come back later and be news again.
    guid: `${source.watch_url}#${Date.now()}`,
    url: source.watch_url,
    title: pageTitle(html) ?? source.title,
    change: excerpt(found),
  }
}

function clip(lines: string[]): string {
  const text = lines.join('\n')
  return text.length > MAX_TEXT ? text.slice(0, text.lastIndexOf('\n', MAX_TEXT)) : text
}

/** Costs one browser check of whoever comes first, and nothing for the rest. */
async function render(ctx: ActionCtx, source: Doc<'sources'>, once: Once): Promise<string> {
  const page = once.rendered.get(source.watch_url) ?? (await renderFor(ctx, source))
  once.rendered.set(source.watch_url, page)
  if (page.ok) return page.html
  if (page.empty) throw new Paused(Date.now() + DAY, 'shared')
  throw new Error(page.error)
}

async function renderFor(ctx: ActionCtx, source: Doc<'sources'>): Promise<Rendered> {
  const userId = source.user_id
  const taken = await ctx.runMutation(internal.usage.takeCheck, { userId })
  if (!taken.ok) throw new Paused(taken.until, taken.spent)
  const page = await renderPage(ctx, source.watch_url)
  if (!page.ok && page.empty) await ctx.runMutation(internal.usage.returnCheck, { userId })
  return page
}

export const fail = internalMutation({
  args: {
    sourceId: v.id('sources'),
    error: v.string(),
    pausedUntil: v.optional(v.number()),
    pausedBy: v.optional(spent),
  },
  handler: async (ctx, { sourceId, error, pausedUntil, pausedBy }) => {
    const source = await ctx.db.get(sourceId)
    if (!source) return
    const now = Date.now()
    const errorCount = pausedUntil ? source.error_count : source.error_count + 1
    await ctx.db.patch(sourceId, {
      error_count: errorCount,
      last_error: pausedUntil ? undefined : error,
      last_checked_at: now,
      paused_until: pausedUntil,
      paused_by: pausedBy,
      next_check_at: pausedUntil ?? nextCheckAt(source, now, errorCount),
    })
  },
})

/** What a site had before it was followed is there to look at, but only the latest is news. */
async function isFirstCheck(ctx: MutationCtx, source: Doc<'sources'>) {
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

async function isKnown(ctx: MutationCtx, source: Doc<'sources'>, found: Entry) {
  const seen = await ctx.db
    .query('posts')
    .withIndex('by_source_guid', (q) => q.eq('source_id', source._id).eq('guid', found.guid))
    .unique()
  if (seen) return true
  if (source.kind === 'page') return false
  // The same post can arrive through the feed and the sitemap: keep the first one.
  const known = await ctx.db
    .query('posts')
    .withIndex('by_user_url', (q) => q.eq('user_id', source.user_id).eq('url', found.url))
    .first()
  return !!known
}

async function addPosts(
  ctx: MutationCtx,
  source: Doc<'sources'>,
  entries: Entry[],
  { now, isFirstRun }: { now: number; isFirstRun: boolean },
): Promise<Id<'posts'>[]> {
  const isPage = source.kind === 'page'
  // All from now, they are one row of Updates instead of one for each day the site ever wrote.
  const isBatch = isFirstRun && entries.length >= BATCH_MIN
  const added: Id<'posts'>[] = []
  for (const found of entries) {
    if (await isKnown(ctx, source, found)) continue
    const publishedAt = isBatch ? undefined : found.publishedAt
    // A millisecond apart keeps them in the site's own order.
    const inOrder = now - added.length - 1
    const id: Id<'posts'> = await ctx.db.insert('posts', {
      user_id: source.user_id,
      source_id: source._id,
      guid: found.guid,
      url: found.url,
      title: found.title,
      kind: isPage ? 'changed' : 'new',
      change: found.change,
      published_at: found.publishedAt,
      discovered_at: now,
      at: isPage ? now : (publishedAt ?? inOrder),
      read_at: isFirstRun && added.length >= FIRST_RUN_NEW ? now : undefined,
    })
    added.push(id)
  }
  return added
}

async function markChecked(ctx: MutationCtx, source: Doc<'sources'>, result: Outcome, now: number) {
  const rendered = result.rendered ?? source.rendered
  const isSettling = result.snapshot?.settled === false
  const newest = Math.max(...result.entries.map((e) => Math.min(e.publishedAt ?? now, now)))
  const last_news_at = result.entries.length > 0 ? newest : source.last_news_at
  const checked = { ...source, rendered, last_news_at }
  await ctx.db.patch(source._id, {
    error_count: 0,
    last_error: undefined,
    paused_until: undefined,
    paused_by: undefined,
    last_checked_at: now,
    next_check_at: isSettling ? now + SETTLE_MS : nextCheckAt(checked, now, 0),
    last_news_at,
    etag: result.etag ?? source.etag,
    last_modified: result.lastModified ?? source.last_modified,
    content_hash: result.contentHash ?? source.content_hash,
    rendered,
  })
}

export const record = internalMutation({
  args: { sourceId: v.id('sources'), result: outcome },
  handler: async (ctx, { sourceId, result }) => {
    const source = await ctx.db.get(sourceId)
    if (!source) return
    const now = Date.now()
    const isFirstRun = await isFirstCheck(ctx, source)
    const postIds = await addPosts(ctx, source, result.entries, { now, isFirstRun })
    if (result.snapshot) await keepSnapshot(ctx, source, result.snapshot)
    await markChecked(ctx, source, result, now)
    const isNews = postIds.length > 0 && !isFirstRun
    if (source.alert && !source.muted && isNews)
      await ctx.scheduler.runAfter(0, internal.emails.alert, { sourceId, postIds })
  },
})
