import type * as React from 'react'

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-24 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      <div className="text-muted-foreground max-w-sm text-sm leading-7 text-pretty [&_kbd]:mx-0.5">
        {children}
      </div>
    </div>
  )
}
