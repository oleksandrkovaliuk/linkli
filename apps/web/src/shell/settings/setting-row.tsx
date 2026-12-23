import type * as React from 'react'

/** A setting with its control on the right. */
export function SettingRow({
  title,
  description,
  children,
}: {
  title: string
  description: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-x-6 gap-y-3 py-4 first:pt-0 max-sm:flex-wrap">
      <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground text-[13px]">{description}</span>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}
