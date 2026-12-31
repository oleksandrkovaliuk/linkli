import * as React from 'react'
import { together } from 'skullet'
import { Skeleton, SkeletonSuspense, SkulletProvider } from 'skullet/react'
import { skeletonTheme } from '@linkly/shared'
import { cn } from '@linkly/ui/cn'

/** The colours of every skeleton inside. */
export function SkeletonTheme({ children }: { children: React.ReactNode }) {
  return <SkulletProvider theme={skeletonTheme}>{children}</SkulletProvider>
}

/** The app opens on a frame that already shows a skeleton, so the first one may not wait to appear. */
const AT_ONCE = { ...together, hold: 0 }
let opened = false

/** While what's inside waits for its data, shows `skeleton` as bars, then brings the content in over it, all of it together. */
export function Loading({
  skeleton,
  children,
}: {
  skeleton: React.ReactNode
  children: React.ReactNode
}) {
  const [reveal] = React.useState(() => (opened ? together : AT_ONCE))
  React.useEffect(() => {
    opened = true
  }, [])
  return (
    <SkulletProvider reveal={reveal}>
      <SkeletonSuspense label="Loading" skeleton={skeleton}>
        {children}
      </SkeletonSuspense>
    </SkulletProvider>
  )
}

/** Draws what's inside as bars, for as long as it is there. */
export function Placeholder({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <SkulletProvider reveal={AT_ONCE}>
      <Skeleton loading label={label}>
        {children}
      </Skeleton>
    </SkulletProvider>
  )
}

const TITLES = [
  'A title of a usual length for a post',
  'A shorter one here',
  'Something in between the two',
  'The longest of them all, which goes on for a while',
  'A short title',
  'One more of a usual length',
]

/** Stand-ins for a list's rows, of the same size. */
export function SampleRows({ className, count }: { className?: string; count?: number }) {
  return (
    <ul className="-mx-2 flex flex-col">
      {TITLES.slice(0, count).map((title) => (
        <li key={title} className={cn('flex h-14 items-center gap-3 px-2.5', className)}>
          <span skullet-block="" className="size-9 shrink-0 rounded-[8px]" />
          <span className="min-w-0">
            <span className="block truncate text-[15px] leading-6">{title}</span>
            <span className="block text-[13px] leading-5">example.com</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
