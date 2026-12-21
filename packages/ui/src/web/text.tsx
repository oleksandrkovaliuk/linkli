import type * as React from 'react'
import { mergeProps, renderElement, type RenderProp } from '@ui-sdk/react/primitive'
import { cva } from 'class-variance-authority'
import { cn } from '../cn'

const textVariants = cva('', {
  variants: {
    variant: {
      'heading-28': 'text-heading-28 text-foreground',
      'heading-24': 'text-heading-24 text-foreground',
      'heading-20': 'text-heading-20 text-foreground',
      'heading-18': 'text-heading-18 text-foreground',
      'title-18': 'text-title-18 text-foreground',
      'section-label': 'text-section-label',
      'metric-26': 'text-metric-26 text-foreground',
      'heading-16': 'text-heading-16 text-foreground',
      'heading-15': 'text-heading-15 text-foreground',
      'label-14': 'text-label-14',
      'label-13': 'text-label-13',
      'label-12': 'text-label-12',
      'copy-15': 'text-copy-15',
      'copy-14': 'text-copy-14',
      'copy-13': 'text-copy-13',
      'caption-12': 'text-caption-12 text-muted-foreground',
      'caption-11': 'text-caption-11 text-muted-foreground',
    },
  },
})

const TAG = {
  'heading-28': 'h1',
  'heading-24': 'h2',
  'heading-20': 'h2',
  'heading-18': 'h2',
  'title-18': 'h2',
  'section-label': 'h2',
  'metric-26': 'p',
  'heading-16': 'h3',
  'heading-15': 'h3',
  'label-14': 'span',
  'label-13': 'span',
  'label-12': 'span',
  'copy-15': 'p',
  'copy-14': 'p',
  'copy-13': 'p',
  'caption-12': 'p',
  'caption-11': 'span',
} as const

type TextVariant = keyof typeof TAG

export function Text({
  variant = 'copy-14',
  className,
  render,
  ...props
}: React.ComponentProps<'p'> & { variant?: TextVariant; render?: RenderProp }) {
  return renderElement(
    TAG[variant],
    mergeProps({ className: cn(textVariants({ variant }), className) }, props),
    render,
  )
}
