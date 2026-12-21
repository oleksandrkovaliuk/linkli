import type * as React from 'react'
import { mergeProps, renderElement, type RenderProp } from '@ui-sdk/react/primitive'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../cn'

const emptyVariants = cva('flex w-full min-w-0 rounded-xl border-dashed', {
  variants: {
    variant: {
      default: 'flex-1 flex-col items-center justify-center gap-4 p-6 text-center text-balance',
      page: 'min-h-72 flex-1 flex-col items-center justify-center gap-4 border border-border p-6 text-center text-balance',
      row: 'items-center justify-between gap-3.5 border px-4.5 py-3.5 text-copy-13 text-muted-foreground [a]:transition-colors [a]:hover:border-foreground/25 [a]:hover:text-foreground [a]:focus-visible:outline-2 [a]:focus-visible:outline-offset-2 [a]:focus-visible:outline-ring',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
})

function Empty({
  className,
  variant = 'default',
  render,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof emptyVariants> & { render?: RenderProp }) {
  return renderElement(
    'div',
    mergeProps(
      {
        className: cn(emptyVariants({ variant }), className),
        'data-slot': 'empty',
        'data-variant': variant,
      },
      props,
    ),
    render,
  )
}

function EmptyHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="empty-header"
      className={cn('flex max-w-sm flex-col items-center gap-2', className)}
      {...props}
    />
  )
}

const emptyMediaVariants = cva(
  'mb-2 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-transparent',
        icon: "flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground/10 text-foreground [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function EmptyMedia({
  className,
  variant = 'default',
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof emptyMediaVariants>) {
  return (
    <div
      data-slot="empty-icon"
      data-variant={variant}
      className={cn(emptyMediaVariants({ variant, className }))}
      {...props}
    />
  )
}

function EmptyTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="empty-title"
      className={cn('text-sm font-medium tracking-tight', className)}
      {...props}
    />
  )
}

function EmptyDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="empty-description"
      className={cn(
        'text-sm/relaxed text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary',
        className,
      )}
      {...props}
    />
  )
}

function EmptyContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="empty-content"
      className={cn(
        'flex w-full max-w-sm min-w-0 flex-col items-center gap-2.5 text-sm text-balance',
        className,
      )}
      {...props}
    />
  )
}

export { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia }
