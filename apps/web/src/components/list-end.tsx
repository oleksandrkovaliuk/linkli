import type * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { Placeholder, SampleRows } from './loading'

/** The end of a list that loads as one scrolls. */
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
    <div ref={ref} role="status" className="text-faint text-[13px]">
      {loading ? (
        <Placeholder label="Loading more">
          <SampleRows count={3} />
        </Placeholder>
      ) : null}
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
