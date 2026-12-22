import { nextCheckAt } from '@linkly/shared'
import { v } from 'convex/values'
import { internal } from './_generated/api'
import { internalAction, internalMutation, internalQuery } from './_generated/server'
import { parseFeed, parseSitemap, pageTitle, sha256, visibleText, type FeedEntry } from './lib/feed'

const BATCH = 25
const CLAIM_MS = 10 * 60 * 1000
const FIRST_RUN_NEW = 3
const MAX_ENTRIES = 300

export const tick = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const due = await ctx.db
      .query('sources')
      .withIndex('by_next_check', (q) => q.lte('next_check_at', now))
      .take(BATCH)
    for (const source of due) {
      await ctx.db.patch(source._id, { next_check_at: now + CLAIM_MS })
      if (!source.muted)
        await ctx.scheduler.runAfter(0, internal.crawler.check, { sourceId: source._id })
    }
  },
})

export const get = internalQuery({
  args: { sourceId: v.id('sources') },
  handler: (ctx, { sourceId }) => ctx.db.get(sourceId),
})

export const check = internalAction({
  args: { sourceId: v.id('sources') },
  handler: async (ctx, { sourceId }) => {
    const source = await ctx.runQuery(internal.crawler.get, { sourceId })
    if (!source) return
    try {
      const headers: Record<string, string> = {
        'user-agent': 'LinklyBot/1.0 (+https://linkly.app)',
      }
      if (source.etag) headers['if-none-match'] = source.etag
      if (source.last_modified) headers['if-modified-since'] = source.last_modified
      const response = await fetch(source.watch_url, { headers, redirect: 'follow' })
      if (response.status === 304) {
        await ctx.runMutation(internal.crawler.record, { sourceId, entries: [] })
        return
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const body = await response.text()
      const meta = {
        etag: response.headers.get('etag') ?? undefined,
        lastModified: response.headers.get('last-modified') ?? undefined,
      }
      if (source.kind === 'page') {
        const hash = await sha256(visibleText(body))
        const changed = source.content_hash !== undefined && source.content_hash !== hash
        const entries: FeedEntry[] = changed
          ? [
              {
                guid: `${source.watch_url}#${hash}`,
                url: source.watch_url,
                title: pageTitle(body) ?? source.title,
              },
            ]
          : []
        await ctx.runMutation(internal.crawler.record, {
          sourceId,
          entries,
          contentHash: hash,
          ...meta,
        })
        return
      }
      const entries = (
        source.kind === 'rss' ? parseFeed(body, source.watch_url) : parseSitemap(body)
      )
        .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0))
        .slice(0, MAX_ENTRIES)
      await ctx.runMutation(internal.crawler.record, { sourceId, entries, ...meta })
    } catch (error) {
      await ctx.runMutation(internal.crawler.record, {
        sourceId,
        entries: [],
        error: error instanceof Error ? error.message : String(error),
      })
    }
  },
})

export const record = internalMutation({
  args: {
    sourceId: v.id('sources'),
    entries: v.array(
      v.object({
        guid: v.string(),
        url: v.string(),
        title: v.string(),
        publishedAt: v.optional(v.number()),
      }),
    ),
    etag: v.optional(v.string()),
    lastModified: v.optional(v.string()),
    contentHash: v.optional(v.string()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const source = await ctx.db.get(args.sourceId)
    if (!source) return
    const now = Date.now()
    if (args.error) {
      const errorCount = source.error_count + 1
      await ctx.db.patch(source._id, {
        error_count: errorCount,
        last_error: args.error,
        last_checked_at: now,
        next_check_at: nextCheckAt(source.kind, now, errorCount),
      })
      return
    }
    const firstRun = source.last_checked_at === undefined
    let fresh = 0
    for (const entry of args.entries) {
      const seen = await ctx.db
        .query('posts')
        .withIndex('by_source_guid', (q) => q.eq('source_id', source._id).eq('guid', entry.guid))
        .unique()
      if (seen) continue
      // The same post can arrive through the feed and the sitemap: keep the first one.
      if (source.kind !== 'page') {
        const known = await ctx.db
          .query('posts')
          .withIndex('by_user_url', (q) => q.eq('user_id', source.user_id).eq('url', entry.url))
          .first()
        if (known) continue
      }
      fresh += 1
      await ctx.db.insert('posts', {
        user_id: source.user_id,
        source_id: source._id,
        guid: entry.guid,
        url: entry.url,
        title: entry.title,
        kind: source.kind === 'page' ? 'changed' : 'new',
        published_at: entry.publishedAt,
        discovered_at: now,
        // Without dates, a millisecond apart keeps them in the site's own order.
        at: source.kind === 'page' ? now : (entry.publishedAt ?? now - fresh),
        read_at: firstRun && fresh > FIRST_RUN_NEW ? now : undefined,
      })
    }
    await ctx.db.patch(source._id, {
      error_count: 0,
      last_error: undefined,
      last_checked_at: now,
      next_check_at: nextCheckAt(source.kind, now, 0),
      etag: args.etag ?? source.etag,
      last_modified: args.lastModified ?? source.last_modified,
      content_hash: args.contentHash ?? source.content_hash,
    })
  },
})
