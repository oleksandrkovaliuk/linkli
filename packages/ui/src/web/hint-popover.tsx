import type * as React from 'react'
import { cn } from '../cn'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from './popover'

function HintPopover(props: React.ComponentProps<typeof Popover>) {
  return <Popover openOnHover delay={150} closeDelay={100} {...props} />
}

function HintPopoverTrigger({ className, ...props }: React.ComponentProps<typeof PopoverTrigger>) {
  return (
    <PopoverTrigger
      className={(state) =>
        cn('cursor-help', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function HintPopoverContent({ className, ...props }: React.ComponentProps<typeof PopoverContent>) {
  return (
    <PopoverContent
      className={(state) =>
        cn(
          'z-50 block border-foreground/10 bg-popover/80 text-popover-foreground shadow-tooltip w-max max-w-xs gap-0.5 rounded-md px-3 py-1.5 text-xs backdrop-blur-md',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function HintPopoverTitle({ className, ...props }: React.ComponentProps<typeof PopoverTitle>) {
  return (
    <PopoverTitle
      className={(state) =>
        cn('text-label-12', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function HintPopoverDescription({
  className,
  ...props
}: React.ComponentProps<typeof PopoverDescription>) {
  return (
    <PopoverDescription
      className={(state) =>
        cn(
          'text-caption-12 text-pretty opacity-80',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  HintPopover,
  HintPopoverContent,
  HintPopoverDescription,
  HintPopoverTitle,
  HintPopoverTrigger,
}
