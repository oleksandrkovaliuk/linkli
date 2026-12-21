import * as React from 'react'
import { cn } from '../cn'

function SectionHeading({
  title,
  count,
  action,
  className,
  ...props
}: Omit<React.ComponentProps<'div'>, 'title' | 'children'> & {
  title: React.ReactNode
  count?: number
  action?: React.ReactNode
}) {
  return (
    <div
      data-slot="section-heading"
      className={cn('flex items-baseline gap-2', className)}
      {...props}
    >
      <h2 className="text-foreground/75 text-[16px] leading-[19px] font-medium">{title}</h2>{' '}
      {count != null && count > 0 ? (
        <span
          data-slot="section-heading-count"
          className="font-count text-foreground/65 text-[13px] leading-4"
        >
          {count}
        </span>
      ) : null}
      {action ? <div className="ml-auto">{action}</div> : null}
    </div>
  )
}

export { SectionHeading }
