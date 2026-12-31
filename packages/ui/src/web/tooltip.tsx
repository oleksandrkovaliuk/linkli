import type * as React from 'react'
import {
  createTooltipController,
  Tooltip as TooltipRoot,
  TooltipContent as TooltipContentPrimitive,
  TooltipShortcut,
  TooltipTrigger,
} from '@ui-sdk/react/tooltip'
import { cn } from '../cn'

function Tooltip(props: React.ComponentProps<typeof TooltipRoot>) {
  return <TooltipRoot container={document.body} {...props} />
}

function TooltipContent<Payload>({
  className,
  side = 'top',
  sideOffset = 4,
  align = 'center',
  alignOffset = 0,
  ...props
}: React.ComponentProps<typeof TooltipContentPrimitive<Payload>>) {
  return (
    <TooltipContentPrimitive<Payload>
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      className={(state) =>
        cn(
          'z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-md border border-foreground/10 bg-popover/80 px-3 py-1.5 text-xs text-popover-foreground shadow-tooltip backdrop-blur-md has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 transition-[opacity,scale] ease-(--ease-out-quart) motion-reduce:scale-100! data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-closed:scale-95 data-closed:opacity-0 data-instant:transition-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { createTooltipController, Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger }
