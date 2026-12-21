import type * as React from 'react'
import {
  Collapsible,
  CollapsiblePanel as CollapsiblePanelPrimitive,
  CollapsibleTrigger,
  createCollapsibleController,
} from '@ui-sdk/react/collapsible'
import { cn } from '../cn'

function CollapsiblePanel({
  className,
  ...props
}: React.ComponentProps<typeof CollapsiblePanelPrimitive>) {
  return (
    <CollapsiblePanelPrimitive
      className={(state) =>
        cn(
          '-m-1 h-(--collapsible-panel-height) overflow-hidden p-1 transition-[height,opacity] duration-180 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { Collapsible, CollapsiblePanel, CollapsibleTrigger, createCollapsibleController }
