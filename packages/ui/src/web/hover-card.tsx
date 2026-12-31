import type * as React from 'react'
import {
  createHoverCardController,
  HoverCard,
  HoverCardContent as HoverCardContentPrimitive,
  HoverCardTrigger,
} from '@ui-sdk/react/hover-card'
import { cn } from '../cn'

function HoverCardContent<Payload>({
  className,
  ...props
}: React.ComponentProps<typeof HoverCardContentPrimitive<Payload>>) {
  return (
    <HoverCardContentPrimitive<Payload>
      className={(state) =>
        cn(
          'bg-card text-popover-foreground border-border w-72 origin-(--transform-origin) overflow-hidden rounded-2xl border shadow-popup-soft transition-[opacity,scale] duration-150 data-ending-style:duration-100 ease-(--ease-out-quart) motion-reduce:transition-[opacity] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 data-instant:transition-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export type { HoverCardController } from '@ui-sdk/react/hover-card'
export { createHoverCardController, HoverCard, HoverCardContent, HoverCardTrigger }
