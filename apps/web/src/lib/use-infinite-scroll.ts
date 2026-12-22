import * as React from 'react'
import { convexQuery } from '@convex-dev/react-query'
import { queryOptions, useQueries, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import type { PaginatedQueryArgs, PaginatedQueryItem, PaginatedQueryReference } from 'convex/react'
import type { PaginationResult } from 'convex/server'

/** What fills the screen, and no more. The same for every list, and for as long as the page is open. */
const FIRST_PAGE = Math.max(20, Math.ceil(screen.height / 56))
/** Someone who scrolls is likely to go on. */
const NEXT_PAGE = 50

/** The page of a paginated Convex query from `cursor`, up to `endCursor` once another follows it. */
function pageQuery<Query extends PaginatedQueryReference>(
  query: Query,
  args: PaginatedQueryArgs<Query>,
  cursor: string | null,
  endCursor?: string,
) {
  type Page = PaginationResult<PaginatedQueryItem<Query>>
  const { queryKey } = convexQuery(query as PaginatedQueryReference, {
    ...args,
    paginationOpts: {
      cursor,
      numItems: cursor === null ? FIRST_PAGE : NEXT_PAGE,
      ...(endCursor === undefined ? {} : { endCursor }),
    },
  })
  return queryOptions<Page, Error, Page, readonly unknown[]>({
    queryKey,
    // Convex pushes changes; there is nothing to refetch.
    staleTime: Infinity,
  })
}

/** For a loader. */
export const firstPageQuery = <Query extends PaginatedQueryReference>(
  query: Query,
  args: PaginatedQueryArgs<Query>,
) => pageQuery(query, args, null)

/** How far ahead of the end the next page is asked for. */
const AHEAD = '400px'

/** Where the pages after the first began, by list, to come back to a list as it was left. */
const left = new Map<string, string[]>()

/**
 * A list that loads on as its end comes near. Every page is a live Convex query of its own, so the
 * rows already there keep up with changes. A page with another after it is asked for up to where that
 * one starts, so that nothing falls between them when rows are added.
 *
 * convex/react's usePaginatedQuery would do too, but it starts empty on every visit; these pages
 * can be fetched by the route's loader and stay in the query cache.
 */
export function useInfiniteScroll<Query extends PaginatedQueryReference>(
  query: Query,
  args: PaginatedQueryArgs<Query>,
) {
  const client = useQueryClient()
  const id = JSON.stringify(pageQuery(query, args, null).queryKey)
  const queriesFor = (cursors: string[]) =>
    [null, ...cursors].map((cursor, i) => pageQuery(query, args, cursor, cursors[i]))

  const restored = () => {
    const cursors = left.get(id) ?? []
    // Only if all of it is still cached: it comes back at once or not at all.
    const whole = queriesFor(cursors).every(({ queryKey }) => client.getQueryData(queryKey))
    return { id, cursors: whole ? cursors : [] }
  }
  const [state, setState] = React.useState(restored)
  let current = state
  if (state.id !== id) {
    current = restored()
    setState(current)
  }
  const { cursors } = current
  const [firstQuery, ...restQueries] = queriesFor(cursors)
  const first = useSuspenseQuery(firstQuery!).data
  const rest = useQueries({ queries: restQueries })

  const pages = [first]
  for (const { data } of rest) {
    if (!data) break
    pages.push(data)
  }
  const failed = rest.some((page) => page.isError && !page.data)
  const loading = !failed && pages.length <= rest.length
  const last = pages.at(-1)!
  const next = failed || loading || last.isDone ? null : last.continueCursor

  const open = (cursors: string[]) => {
    left.set(id, cursors)
    setState({ id, cursors })
  }
  const loadMore = () => {
    if (next === null) return
    // The last page gets an end, which makes it another query: it starts out with what is there.
    client.setQueryData(pageQuery(query, args, cursors.at(-1) ?? null, next).queryKey, last)
    open([...cursors, next])
  }

  // Watching afresh for every page reports at once whether the end is still near, as it is after a
  // page of which nothing is shown.
  const end = React.useRef<HTMLDivElement>(null)
  const onNear = React.useEffectEvent(loadMore)
  React.useEffect(() => {
    if (next === null || !end.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry!.isIntersecting) return
        observer.disconnect()
        onNear()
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
    /** For a list that knows by itself when its end is near. Does nothing while a page is on its way. */
    loadMore,
    /** For ListEnd, which goes right after the rows. */
    end: { ref: end, loading, onRetry: failed ? () => open([]) : undefined },
  }
}
