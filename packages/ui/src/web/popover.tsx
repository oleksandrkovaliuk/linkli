import type * as React from 'react'
import {
  createPopoverController,
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent as PopoverContentPrimitive,
  PopoverDescription,
  PopoverShortcut,
  PopoverTitle as PopoverTitlePrimitive,
  PopoverTrigger,
} from '@ui-sdk/react/popover'
import { cn } from '../cn'

function PopoverContent({
  className,
  ...props
}: React.ComponentProps<typeof PopoverContentPrimitive>) {
  return (
    <PopoverContentPrimitive
      className={(state) =>
        cn(
          'z-50 bg-popover backdrop-blur-xl backdrop-saturate-150 text-popover-foreground border-border flex max-h-(--available-height) w-72 origin-(--transform-origin) flex-col gap-3 overflow-y-auto rounded-lg border p-3 shadow-popup outline-hidden transition-[opacity,scale] duration-150 data-ending-style:duration-100 ease-(--ease-out-quart) motion-reduce:scale-100! data-closed:scale-95 data-closed:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function PopoverTitle({ className, ...props }: React.ComponentProps<typeof PopoverTitlePrimitive>) {
  return (
    <PopoverTitlePrimitive
      className={(state) =>
        cn(
          'text-label-14 font-sans',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  createPopoverController,
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverShortcut,
  PopoverTitle,
  PopoverTrigger,
}
