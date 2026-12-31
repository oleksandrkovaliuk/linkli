import { ConvexError, v } from 'convex/values'
import { internal } from './_generated/api'
import { assertOwner, authedQuery, undoableMutation } from './lib/auth'
import { ownWords, shortName } from './lib/limits'
import { storedPreview } from './lib/pages'
import { shareOf } from './lib/shares'

export const list = authedQuery({
  args: {},
  handler: async (ctx) => {
    const collections = await ctx.db
      .query('collections')
      .withIndex('by_user', (q) => q.eq('user_id', ctx.user._id))
      .collect()
    return Promise.all(
      collections.map(async (collection) => {
        const saves = await ctx.db
          .query('saves')
          .withIndex('by_collection', (q) => q.eq('collection_id', collection._id))
          .order('desc')
          .take(100)
        return {
          ...collection,
          count: saves.length,
          /** The secret part of its link, while it is shared. */
          shareToken: (await shareOf(ctx, collection._id))?.token,
          recent: await Promise.all(
            saves.slice(0, 4).map(async (s) => ({
              _id: s._id,
              url: s.url,
              host: s.host,
              title: s.title,
              preview: await storedPreview(ctx, s.url),
            })),
          ),
        }
      }),
    )
  },
})

export const create = undoableMutation({
  undo: () => 'new folder',
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const short = shortName(name)
    if (!short) throw new ConvexError({ code: 'INVALID', message: 'Give the folder a name' })
    return ctx.db.insert('collections', {
      user_id: ctx.user._id,
      name: short,
      created_at: Date.now(),
    })
  },
})

export const rename = undoableMutation({
  undo: () => 'renamed',
  args: { id: v.id('collections'), name: v.string() },
  handler: async (ctx, { id, name }) => {
    assertOwner(await ctx.db.get(id), ctx.user._id)
    await ctx.db.patch(id, { name: shortName(name) })
  },
})

export const describe = undoableMutation({
  undo: () => 'edited description',
  args: { id: v.id('collections'), description: v.string() },
  handler: async (ctx, { id, description }) => {
    assertOwner(await ctx.db.get(id), ctx.user._id)
    await ctx.db.patch(id, { description: ownWords(description) })
  },
})

export const remove = undoableMutation({
  undo: () => 'removed folder',
  args: { id: v.id('collections') },
  handler: async (ctx, { id }) => {
    assertOwner(await ctx.db.get(id), ctx.user._id)
    const saves = await ctx.db
      .query('saves')
      .withIndex('by_collection', (q) => q.eq('collection_id', id))
      .collect()
    await Promise.all(saves.map((s) => ctx.db.patch(s._id, { collection_id: undefined })))
    await ctx.db.delete(id)
    // The link is dead without its folder. Undo gives the folder a new id, so it stays dead.
    await ctx.scheduler.runAfter(0, internal.shares.forget, { collectionId: id })
  },
})
