import type * as React from 'react'
import { cn } from '@linkly/ui/cn'

/** The app's window: the sidebar and the sheet beside it. Shared by the app and its loading frame.
    Where the scrollbar is ours, the 8px kept free for it is the gap on the right. */
export function ShellWindow({
  sidebar,
  children,
}: {
  sidebar?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div
      data-shell-window
      className={cn(
        'max-md:bg-card md:bg-canvas flex min-h-dvh md:p-2 md:supports-[selector(::-webkit-scrollbar)]:pr-0',
        !!sidebar && 'md:pl-0',
      )}
    >
      {sidebar}
      <main className="bg-card md:ring-border min-w-0 flex-1 overflow-x-clip px-4 pt-10 pb-[calc(env(safe-area-inset-bottom)+7rem)] md:rounded-[28px] md:px-12 md:pt-14 md:pb-28 md:ring-1">
        <div className="mx-auto w-full max-w-[720px]">{children}</div>
      </main>
    </div>
  )
}
