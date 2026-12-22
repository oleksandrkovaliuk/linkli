import * as React from 'react'
import { convexQuery } from '@convex-dev/react-query'
import { queryOptions, useQueries, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import type { PaginatedQueryArgs, PaginatedQueryItem, PaginatedQueryReference } from 'convex/react'
import type { PaginationResult } from 'convex/server'

const PAGE_SIZE = 50

/** The page of a paginated Convex query that starts at `cursor`; for a loader, the first one. */
export function pageQuery<Query extends PaginatedQueryReference>(
  query: Query,
  args: PaginatedQueryArgs<Query>,
  cursor: string | null = null,
) {
  type Page = PaginationResult<PaginatedQueryItem<Query>>
  const { queryKey } = convexQuery(query as PaginatedQueryReference, {
    ...args,
    paginationOpts: { cursor, numItems: PAGE_SIZE },
  })
  return queryOptions<Page, Error, Page, readonly unknown[]>({
    queryKey,
    // Convex pushes changes; there is nothing to refetch.
    staleTime: Infinity,
  })
}

/** How far ahead of the end the next page is asked for. */
const AHEAD = '1200px'

/**
 * A list that loads on as its end comes near. Every page is a live Convex query of its own, so the
 * rows already there keep up with changes.
 *
 * convex/react's usePaginatedQuery would do too, but it starts empty on every visit; these pages
 * can be fetched by the route's loader and stay in the query cache.
 */
export function useInfiniteScroll<Query extends PaginatedQueryReference>(
  query: Query,
  args: PaginatedQueryArgs<Query>,
) {
  const client = useQueryClient()
  const pageAt = (cursor: string | null) => pageQuery(query, args, cursor)
  const id = JSON.stringify(pageAt(null).queryKey)

  /** The pages after the first. Those still cached from an earlier visit come back at once. */
  const cached = () => {
    const cursors: string[] = []
    let page = client.getQueryData(pageAt(null).queryKey)
    while (page && !page.isDone) {
      const cursor = page.continueCursor
      page = client.getQueryData(pageAt(cursor).queryKey)
      if (page) cursors.push(cursor)
    }
    return { id, cursors }
  }
  const [state, setState] = React.useState(cached)
  let current = state
  if (state.id !== id) {
    current = cached()
    setState(current)
  }

  const first = useSuspenseQuery(pageAt(null)).data
  const rest = useQueries({ queries: current.cursors.map((cursor) => pageAt(cursor)) })

  const pages = [first]
  for (const { data } of rest) {
    if (!data) break
    pages.push(data)
  }
  const failed = rest.some((page) => page.isError && !page.data)
  const loading = !failed && pages.length <= rest.length
  const last = pages.at(-1)!
  const next = failed || loading || last.isDone ? null : last.continueCursor

  // Watching afresh for every page reports at once whether the end is still near, as it is after a
  // page of which nothing is shown.
  const end = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (next === null || !end.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry!.isIntersecting) return
        observer.disconnect()
        setState((s) => (s.id === id ? { id, cursors: [...s.cursors, next] } : s))
      },
      { rootMargin: `${AHEAD} 0px` },
    )
    observer.observe(end.current)
    return () => observer.disconnect()
  }, [id, next])

  return {
    items: pages.flatMap((page) => page.page),
    /** Nothing more to come. */
    done: last.isDone,
    /** For ListEnd, which goes right after the rows. */
    end: { ref: end, loading, onRetry: failed ? () => setState({ id, cursors: [] }) : undefined },
  }
}
