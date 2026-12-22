import type * as React from 'react'
import { Button } from '@linkly/ui/web/button'

/** The end of a list that useInfiniteScroll loads. */
export function ListEnd({
  ref,
  loading,
  onRetry,
}: {
  ref: React.Ref<HTMLDivElement>
  loading: boolean
  onRetry?: () => void
}) {
  return (
    <div ref={ref} role="status" className="text-faint text-center text-[13px]">
      {loading ? <p className="py-4">Loading more…</p> : null}
      {onRetry ? (
        <p className="flex items-center justify-center gap-1 py-2">
          Couldn’t load more.
          <Button variant="ghost" onClick={onRetry}>
            Try again
          </Button>
        </p>
      ) : null}
    </div>
  )
}
