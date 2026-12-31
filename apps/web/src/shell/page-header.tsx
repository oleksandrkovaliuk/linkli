import type * as React from 'react'

export function PageHeader({
  title,
  count,
  description,
  children,
}: {
  title: React.ReactNode
  count?: number
  description?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <header className="mb-8 flex flex-col gap-3">
      <div className="flex min-h-10 flex-wrap has-data-perched:gap-y-16 items-center justify-between gap-x-4 gap-y-3">
        <h1 className="font-display flex min-w-0 items-baseline gap-3 text-[32px] leading-10 font-semibold tracking-[-0.035em] md:text-[40px]">
          {title}
          {count ? (
            <span className="text-faint text-xl font-medium tracking-tight tabular-nums md:text-2xl">
              {count}
            </span>
          ) : null}
        </h1>
        {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
      </div>
      {description ? (
        <p className="text-muted-foreground max-w-[60ch] text-[15px] text-pretty">{description}</p>
      ) : null}
    </header>
  )
}
