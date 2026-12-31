import { isPersonalLink, isPrivateAddress, SHARED_PAGE_SIZE } from '@linkly/shared'
import type { SharedFolder, SharedLink } from '@linkly/shared'
import { internal } from '../_generated/api'
import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { storedPreview } from './pages'

/** Beyond it nobody counts. */
const COUNTED_FOLLOWERS = 1000
const COUNTED_LINKS = 100
const TOKEN_LENGTH = 22
const TOKEN_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

/** Whoever has it can read the folder, so it has to be beyond guessing: about 130 bits. */
function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_LENGTH))
  return Array.from(bytes, (byte) => TOKEN_LETTERS[byte % TOKEN_LETTERS.length]).join('')
}

/** Links that let in whoever has them, or lead into someone's own network, stay with their owner. */
export const isShareable = ({ url }: Pick<Doc<'saves'>, 'url'>) =>
  !isPersonalLink(url) && !isPrivateAddress(url)

export function shareOf(ctx: QueryCtx, collectionId: Id<'collections'>) {
  return ctx.db
    .query('shares')
    .withIndex('by_collection', (q) => q.eq('collection_id', collectionId))
    .unique()
}

export function createShare(
  ctx: MutationCtx,
  share: Pick<Doc<'shares'>, 'user_id' | 'collection_id' | 'anonymous'>,
) {
  return ctx.db.insert('shares', { ...share, token: newToken(), created_at: Date.now() })
}

export async function stopSharing(ctx: MutationCtx, collectionId: Id<'collections'>) {
  const share = await shareOf(ctx, collectionId)
  if (!share) return
  await ctx.db.delete(share._id)
  // Without the share they see nothing anyway; this only tidies up, and there may be many.
  await ctx.scheduler.runAfter(0, internal.shares.dropFollowers, { shareId: share._id })
}

export function shareByToken(ctx: QueryCtx, token: string) {
  return ctx.db
    .query('shares')
    .withIndex('by_token', (q) => q.eq('token', token))
    .unique()
}

export async function countFollowers(ctx: QueryCtx, shareId: Id<'shares'>) {
  const follows = await ctx.db
    .query('folder_follows')
    .withIndex('by_share', (q) => q.eq('share_id', shareId))
    .take(COUNTED_FOLLOWERS)
  return follows.length
}

export const followOfShare = (ctx: QueryCtx, userId: Id<'users'>, shareId: Id<'shares'>) =>
  ctx.db
    .query('folder_follows')
    .withIndex('by_user_share', (q) => q.eq('user_id', userId).eq('share_id', shareId))
    .unique()

export async function followByToken(ctx: QueryCtx, userId: Id<'users'>, token: string) {
  const share = await shareByToken(ctx, token)
  return share && followOfShare(ctx, userId, share._id)
}

/** The folders someone follows, without those no longer shared. */
export async function followedBy(ctx: QueryCtx, userId: Id<'users'>) {
  const follows = await ctx.db
    .query('folder_follows')
    .withIndex('by_user_share', (q) => q.eq('user_id', userId))
    .collect()
  const folders = await Promise.all(
    follows.map(async (follow) => {
      const share = await ctx.db.get(follow.share_id)
      const collection = share && (await ctx.db.get(share.collection_id))
      return share && collection ? [{ follow, share, collection }] : []
    }),
  )
  return folders.flat()
}

const CLERK_IMAGES = 'https://img.clerk.com/'

/** Clerk draws initials for people without a picture, and puts their account's id in the address. */
function ownPicture(url: string | null): string | undefined {
  if (!url?.startsWith(CLERK_IMAGES)) return url ?? undefined
  try {
    const about = atob(url.slice(CLERK_IMAGES.length).replace(/-/g, '+').replace(/_/g, '/'))
    return (JSON.parse(about) as { type?: string }).type === 'default' ? undefined : url
  } catch {
    return
  }
}

/** Who shares it, unless they'd rather not say. */
export async function ownerOf(ctx: QueryCtx, share: Doc<'shares'>): Promise<SharedFolder['owner']> {
  if (share.anonymous) return null
  const user = await ctx.db.get(share.user_id)
  const name = user?.first_name || user?.name?.split(' ')[0]
  return user && name ? { name, image: ownPicture(user.image_url) } : null
}

type Followed = Awaited<ReturnType<typeof followedBy>>[number]

/** Links added to a followed folder after a time, newest first. By default, since its follower last looked. */
export async function newLinksIn(
  ctx: QueryCtx,
  { follow, collection }: Pick<Followed, 'follow' | 'collection'>,
  since = follow.seen_at,
) {
  const added = await ctx.db
    .query('saves')
    .withIndex('by_collection_added', (q) =>
      q.eq('collection_id', collection._id).gt('added_at', since),
    )
    .order('desc')
    .take(COUNTED_LINKS)
  return added.filter(isShareable)
}

const arrivedAt = (save: Doc<'saves'>) => save.added_at ?? save.created_at

/** Only what is listed here and in `readShared` ever leaves: no ids of people, emails, or what the owner has read. */
async function sharedLinkOf(ctx: QueryCtx, save: Doc<'saves'>): Promise<SharedLink> {
  const { _id, url, host, title, note } = save
  const preview = await storedPreview(ctx, url)
  return {
    _id,
    url,
    host,
    title,
    note,
    saved_at: arrivedAt(save),
    preview: preview && {
      description: preview.description,
      image: preview.image,
      video: preview.video,
    },
  }
}

export async function readShared(
  ctx: QueryCtx,
  token: string,
  page: number,
): Promise<SharedFolder | null> {
  const share = await shareByToken(ctx, token)
  const collection = share && (await ctx.db.get(share.collection_id))
  if (!share || !collection) return null

  const saves = await ctx.db
    .query('saves')
    .withIndex('by_collection', (q) => q.eq('collection_id', collection._id))
    .collect()
  const shareable = saves.filter(isShareable).sort((a, b) => arrivedAt(b) - arrivedAt(a))
  const pages = Math.max(1, Math.ceil(shareable.length / SHARED_PAGE_SIZE))
  if (!Number.isInteger(page) || page < 1 || page > pages) return null

  const start = (page - 1) * SHARED_PAGE_SIZE
  const links = shareable.slice(start, start + SHARED_PAGE_SIZE)
  return {
    name: collection.name,
    description: collection.description,
    owner: await ownerOf(ctx, share),
    followers: await countFollowers(ctx, share._id),
    links: await Promise.all(links.map((save) => sharedLinkOf(ctx, save))),
    total: shareable.length,
    page,
    pages,
  }
}
