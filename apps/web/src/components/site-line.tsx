import type * as React from 'react'
import { faviconOf } from '@linkly/shared'

/** Where something is from: the site's icon and name, then whatever else there is to say. */
export function SiteLine({
  url,
  host,
  children,
}: {
  url: string
  host: string
  children?: React.ReactNode
}) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <img src={faviconOf(url, 64)} alt="" className="size-3.5 shrink-0 rounded-[4px] grayscale" />
      <span className="truncate">
        {host}
        {children}
      </span>
    </span>
  )
}
