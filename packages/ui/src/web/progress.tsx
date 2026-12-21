import type * as React from 'react'
import {
  Progress as ProgressRoot,
  ProgressIndicator as ProgressIndicatorPrimitive,
  ProgressLabel as ProgressLabelPrimitive,
  ProgressTrack as ProgressTrackPrimitive,
  ProgressValue as ProgressValuePrimitive,
} from '@ui-sdk/react/progress'
import { cn } from '../cn'

function Progress({ className, ...props }: React.ComponentProps<typeof ProgressRoot>) {
  return (
    <ProgressRoot
      className={(state) =>
        cn('flex flex-wrap gap-3', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function ProgressTrack({
  className,
  ...props
}: React.ComponentProps<typeof ProgressTrackPrimitive>) {
  return (
    <ProgressTrackPrimitive
      className={(state) =>
        cn(
          'relative flex h-2 w-full items-center overflow-x-hidden rounded-full bg-secondary',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function ProgressIndicator({
  className,
  ...props
}: React.ComponentProps<typeof ProgressIndicatorPrimitive>) {
  return (
    <ProgressIndicatorPrimitive
      className={(state) =>
        cn(
          'h-full rounded-full bg-primary transition-[width]',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function ProgressLabel({
  className,
  ...props
}: React.ComponentProps<typeof ProgressLabelPrimitive>) {
  return (
    <ProgressLabelPrimitive
      className={(state) =>
        cn('text-sm font-medium', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function ProgressValue({
  className,
  ...props
}: React.ComponentProps<typeof ProgressValuePrimitive>) {
  return (
    <ProgressValuePrimitive
      className={(state) =>
        cn(
          'ml-auto text-sm text-muted-foreground tabular-nums',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { Progress, ProgressTrack, ProgressIndicator, ProgressLabel, ProgressValue }
