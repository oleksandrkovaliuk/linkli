import type * as React from 'react'

type EmptyStateProps = {
  title: string
  children?: React.ReactNode
  /** What to do next: a button under the text. */
  action?: React.ReactNode
}

export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 py-24 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      <div className="text-muted-foreground max-w-sm text-sm leading-7 text-pretty [&_kbd]:mx-0.5">
        {children}
      </div>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  )
}
