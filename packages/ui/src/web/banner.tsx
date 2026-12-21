import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { cn } from '../cn'
import { Button } from './button'
import { Collapsible, CollapsiblePanel } from './collapsible'

const bannerVariants = cva('relative', {
  variants: {
    tone: {
      info: 'text-label-13 text-foreground border-primary/30 bg-tint-primary/15 border-b px-12 py-2 text-center [&_[data-slot=banner-icon]]:text-primary',
      danger:
        'text-label-13 text-foreground border-destructive/30 bg-tint-destructive/15 border-b px-12 py-2 text-center [&_[data-slot=banner-icon]]:text-destructive',
      urgent: 'bg-destructive px-4 py-2 text-white md:px-8',
    },
  },
  defaultVariants: { tone: 'info' },
})

const bannerContentVariants = cva('flex items-center', {
  variants: {
    tone: {
      info: 'justify-center gap-2',
      danger: 'justify-center gap-2',
      urgent: 'flex-wrap gap-x-3 gap-y-1',
    },
  },
  defaultVariants: { tone: 'info' },
})

type Banner = Omit<React.ComponentProps<'div'>, 'children'> &
  VariantProps<typeof bannerVariants> & {
    open: boolean
    children: React.ReactNode
  }

function Banner({ open, tone, className, children, ...props }: Banner) {
  return (
    <Collapsible open={open}>
      <CollapsiblePanel
        className={cn(
          'shrink-0 transition-[height] ease-[cubic-bezier(0.23,1,0.32,1)] data-closed:duration-150 data-open:duration-200 data-ending-style:opacity-100 data-starting-style:opacity-100',
          tone !== 'urgent' && 'data-open:delay-300',
        )}
      >
        <div data-slot="banner" className={cn(bannerVariants({ tone }), className)} {...props}>
          <div className={bannerContentVariants({ tone })}>{children}</div>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  )
}

type BannerIcon = { icon: IconSvgElement }

function BannerIcon({ icon }: BannerIcon) {
  return (
    <HugeiconsIcon data-slot="banner-icon" icon={icon} className="size-4 shrink-0" aria-hidden />
  )
}

function BannerTitle({ className, ...props }: React.ComponentProps<'span'>) {
  return <span data-slot="banner-title" className={className} {...props} />
}

function BannerActions({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="banner-actions"
      className={cn('ml-2 flex items-center gap-2', className)}
      {...props}
    />
  )
}

type BannerDismiss = { onDismiss: () => void }

function BannerDismiss({ onDismiss }: BannerDismiss) {
  return (
    <Button
      variant="quiet"
      size="icon-sm"
      onClick={onDismiss}
      className="absolute top-1/2 right-3 -translate-y-1/2"
      aria-label="Dismiss"
    >
      <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
    </Button>
  )
}

export { Banner, BannerActions, BannerDismiss, BannerIcon, BannerTitle }
