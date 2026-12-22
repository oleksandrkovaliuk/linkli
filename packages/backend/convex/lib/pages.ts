import type { QueryCtx } from '../_generated/server'

/** What a page says about itself, for a list to show at once. Null until someone has looked at the page. */
export async function storedPreview(ctx: QueryCtx, url: string) {
  const preview = await ctx.db
    .query('previews')
    .withIndex('by_url', (q) => q.eq('url', url))
    .first()
  if (!preview) return null
  const { description, image, video, fetched_at } = preview
  return { description, image, video, fetched_at }
}
