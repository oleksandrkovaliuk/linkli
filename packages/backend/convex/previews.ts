import { isSecretLink } from '@linkly/shared'
import { v } from 'convex/values'
import { api, internal } from './_generated/api'
import { action, type ActionCtx, internalAction, internalMutation } from './_generated/server'
import { assertOwner, authedQuery } from './lib/auth'
import { pagePreview, type PagePreview } from './lib/feed'
import { fetchPage } from './lib/follow'
import { limits } from './lib/limits'

const FRESH_FOR = 7 * 86_400_000
const TIMEOUT = 8_000

const subject = v.union(v.id('posts'), v.id('saves'), v.id('sources'))

export const stored = authedQuery({
  args: { of: subject },
  handler: async (ctx, { of }) => {
    const item = await ctx.db.get(of)
    assertOwner(item, ctx.user._id)
    const preview = await ctx.db
      .query('previews')
      .withIndex('by_url', (q) => q.eq('url', item.url))
      .first()
    return { url: item.url, preview }
  },
})

/** The preview of a page, read from the page the first time. Null when it can't be opened.
 * Takes what the person keeps, not an address, so that it only ever opens pages of theirs. */
export const read = action({
  args: { of: subject },
  handler: async (ctx, args): Promise<PagePreview | null> => {
    const { url, preview } = await ctx.runQuery(api.previews.stored, args)
    if (preview && Date.now() - preview.fetched_at < FRESH_FOR) return preview
    if (isSecretLink(url)) return preview
    if (!(await ctx.runMutation(internal.previews.take, {}))) return preview

    return (await readPreview(ctx, url)) ?? preview
  },
})

/** False when this person has had enough pages read for now. */
export const take = internalMutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) return false
    return (await limits.limit(ctx, 'previews', { key: identity.subject })).ok
  },
})

/** Null when the page can't be opened. */
async function readPreview(ctx: ActionCtx, url: string): Promise<PagePreview | null> {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), TIMEOUT)
  const page = await fetchPage(url, abort.signal)
  clearTimeout(timer)
  if (!page) return null

  const found = pagePreview(page.body, page.url)
  await ctx.runMutation(internal.previews.store, { url, ...found })
  return found
}

/** Reads the previews an email is about to need. */
export const fill = internalAction({
  args: { urls: v.array(v.string()) },
  handler: async (ctx, { urls }) => {
    await Promise.allSettled(urls.map((url) => readPreview(ctx, url)))
  },
})

export const store = internalMutation({
  args: {
    url: v.string(),
    description: v.optional(v.string()),
    image: v.optional(v.string()),
    video: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('previews')
      .withIndex('by_url', (q) => q.eq('url', args.url))
      .first()
    const preview = { ...args, fetched_at: Date.now() }
    if (existing) await ctx.db.replace(existing._id, preview)
    else await ctx.db.insert('previews', preview)
  },
})
