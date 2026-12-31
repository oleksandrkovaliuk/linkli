import type { Id } from '@linkly/backend/data-model'
import type { SharedLink } from '@linkly/shared'
import type { Page } from '@/lib/previews'

/** Always fresh: nobody but its owner can have us look at the page, so what came along is all there is. */
export const asPage = ({
  _id,
  preview,
  ...link
}: Pick<SharedLink, '_id' | 'url' | 'title' | 'note' | 'preview'>): Page => ({
  ...link,
  _id: _id as Id<'saves'>,
  preview: { ...preview, fetched_at: Infinity },
})
