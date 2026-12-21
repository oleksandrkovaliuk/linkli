import type * as React from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Alert02Icon, AlertCircleIcon, InformationCircleIcon } from '@hugeicons/core-free-icons'
import { cn } from '../cn'

const TONES = {
  warning: { icon: Alert02Icon, className: 'text-warning' },
  info: { icon: InformationCircleIcon, className: 'text-muted-foreground' },
  destructive: { icon: AlertCircleIcon, className: 'text-destructive' },
} as const

function InlineNote({
  tone = 'warning',
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { tone?: keyof typeof TONES }) {
  const { icon, className: iconClassName } = TONES[tone]
  return (
    <div
      data-slot="inline-note"
      data-tone={tone}
      className={cn('text-copy-13 flex items-start gap-2 text-foreground', className)}
      {...props}
    >
      <HugeiconsIcon
        icon={icon}
        aria-hidden
        className={cn('mt-0.5 size-4 shrink-0', iconClassName)}
      />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  )
}

export { InlineNote }
