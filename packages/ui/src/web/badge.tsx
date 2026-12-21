import type * as React from 'react'
import { mergeProps, renderElement, type RenderProp } from '@ui-sdk/react/primitive'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../cn'

const badgeVariants = cva(
  'group/badge inline-flex h-5.5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-sm border border-transparent px-2 py-0 text-xs font-semibold whitespace-nowrap transition-[color,background-color,border-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive [&>svg]:pointer-events-none [&>svg]:size-3!',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground [a]:hover:bg-primary/80',
        secondary: 'bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80',
        destructive: 'bg-destructive-soft text-destructive-soft-foreground',
        success: 'bg-success-soft text-success-soft-foreground',
        warning: 'bg-warning-soft text-warning-soft-foreground',
        info: 'bg-info-soft text-info-soft-foreground',
        outline: 'border-border text-foreground [a]:hover:bg-tint-primary/10',
        ghost: 'hover:bg-tint-primary/10',
        link: 'text-primary underline-offset-4 hover:underline',
        neutral: 'bg-secondary text-secondary-foreground',
        brand: 'bg-tint-primary/14 text-primary',
      },
      shape: {
        default: '',
        pill: "h-5.5 gap-1.5 rounded-sm px-2 py-0 text-xs font-semibold before:size-1.5 before:rounded-full before:bg-current before:content-['']",
        chip: 'h-6.5 gap-1.5 rounded-full px-2.5 py-0 text-xs font-semibold',
      },
    },
    defaultVariants: {
      variant: 'default',
      shape: 'default',
    },
  },
)

function Badge({
  className,
  variant = 'default',
  shape = 'default',
  render,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { render?: RenderProp }) {
  return renderElement(
    'span',
    mergeProps(
      {
        className: cn(badgeVariants({ variant, shape }), className),
        'data-slot': 'badge',
        'data-variant': variant,
      },
      props,
    ),
    render,
  )
}

export { Badge, badgeVariants }
