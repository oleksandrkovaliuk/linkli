import { api } from '@linkly/backend/api'
import type { Doc, Id } from '@linkly/backend/data-model'
import { queryOptions } from '@tanstack/react-query'
import { convex } from '@/api/query-client'

type PreviewId = Id<'posts'> | Id<'saves'> | Id<'sources'>
/** Anything with a page of its own. */
export type Page = {
  _id: PreviewId
  url: string
  title: string
  /** For an update about a changed page. Shown in place of what the page says about itself. */
  change?: Doc<'posts'>['change']
}

export const PREVIEW = 'preview'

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

export const previewQuery = (of: PreviewId) =>
  queryOptions({
    queryKey: [PREVIEW, of],
    queryFn: () => readPreview(of),
    staleTime: Infinity,
    retry: false,
  })
