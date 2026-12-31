import { api } from '@linkly/backend/api'
import type { Doc, Id } from '@linkly/backend/data-model'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { convex } from '@/api/query-client'

type PreviewId = Id<'posts'> | Id<'saves'> | Id<'sources'>
type Stored = Pick<Doc<'previews'>, 'description' | 'image' | 'video' | 'fetched_at'>
/** Anything with a page of its own. */
export type Page = {
  _id: PreviewId
  url: string
  title: string
  /** For an update about a changed page. Shown in place of what the page says about itself. */
  change?: Doc<'posts'>['change']
  /** What its owner wrote about it. */
  note?: string
  /** Comes with the list when anyone has looked at the page before; null when nobody has. */
  preview: Stored | null
}

const FRESH_FOR = 7 * 86_400_000

/** Runs a few at a time: a screenful of rows asks at once, often all of one site. */
function limited<Args extends unknown[], T>(limit: number, run: (...args: Args) => Promise<T>) {
  const waiting: Array<() => void> = []
  let running = 0
  return async (...args: Args): Promise<T> => {
    if (running >= limit) await new Promise<void>((resolve) => waiting.push(resolve))
    else running++
    try {
      return await run(...args)
    } finally {
      const next = waiting.shift()
      if (next) next()
      else running--
    }
  }
}

const readPreview = limited(6, (of: PreviewId) => convex.action(api.previews.read, { of }))

const previewQuery = (of: PreviewId) =>
  queryOptions({
    queryKey: ['preview', of],
    queryFn: () => readPreview(of),
    staleTime: Infinity,
    retry: false,
  })

/** What the list brought, or for a page nobody has looked at lately, what the page says now. */
export function usePreview(page: Page, enabled = true) {
  const { preview } = page
  const fresh = !!preview && Date.now() - preview.fetched_at < FRESH_FOR
  const { data, isPending } = useQuery({ ...previewQuery(page._id), enabled: enabled && !fresh })
  return { data: data ?? preview, isPending: !preview && isPending }
}
