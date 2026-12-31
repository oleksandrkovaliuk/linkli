import { isPersonalLink, isPrivateAddress, SHARED_PAGE_SIZE } from '@linkly/shared'
import type { SharedFolder } from '@linkly/shared'
import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { storedPreview } from './pages'

const TOKEN_LENGTH = 22
const TOKEN_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

/** Whoever has it can read the folder, so it has to be beyond guessing: about 130 bits. */
export function newToken(): string {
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

export async function stopSharing(ctx: MutationCtx, collectionId: Id<'collections'>) {
  const share = await shareOf(ctx, collectionId)
  if (share) await ctx.db.delete(share._id)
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

function ownerOf(user: Doc<'users'> | null): SharedFolder['owner'] {
  const name = user?.first_name || user?.name?.split(' ')[0]
  return user && name ? { name, image: ownPicture(user.image_url) } : null
}

/** Only what is listed here ever leaves: no ids of people, emails, or what the owner has read. */
export async function readShared(
  ctx: QueryCtx,
  token: string,
  page: number,
): Promise<SharedFolder | null> {
  const share = await ctx.db
    .query('shares')
    .withIndex('by_token', (q) => q.eq('token', token))
    .unique()
  const collection = share && (await ctx.db.get(share.collection_id))
  if (!share || !collection) return null

  const saves = await ctx.db
    .query('saves')
    .withIndex('by_collection', (q) => q.eq('collection_id', collection._id))
    .order('desc')
    .collect()
  const shareable = saves.filter(isShareable)
  const pages = Math.max(1, Math.ceil(shareable.length / SHARED_PAGE_SIZE))
  if (!Number.isInteger(page) || page < 1 || page > pages) return null

  const start = (page - 1) * SHARED_PAGE_SIZE
  const links = shareable.slice(start, start + SHARED_PAGE_SIZE).map(async (save) => {
    const preview = await storedPreview(ctx, save.url)
    return {
      _id: save._id,
      url: save.url,
      host: save.host,
      title: save.title,
      note: save.note,
      saved_at: save.created_at,
      preview: preview && {
        description: preview.description,
        image: preview.image,
        video: preview.video,
      },
    }
  })
  return {
    name: collection.name,
    description: collection.description,
    owner: share.anonymous ? null : ownerOf(await ctx.db.get(share.user_id)),
    links: await Promise.all(links),
    total: shareable.length,
    page,
    pages,
  }
}
