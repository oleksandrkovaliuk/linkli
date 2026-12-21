import type * as React from 'react'
import {
  createResizableController,
  Resizable,
  ResizableHandle as ResizableHandlePrimitive,
  ResizablePanel,
} from '@ui-sdk/react/resizable'
import { cn } from '../cn'

function ResizableHandle({
  className,
  ...props
}: React.ComponentProps<typeof ResizableHandlePrimitive>) {
  return (
    <ResizableHandlePrimitive
      className={(state) =>
        cn(
          'bg-border/60 data-hovering:bg-primary data-dragging:bg-primary focus-visible:outline-ring w-px transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { createResizableController, Resizable, ResizableHandle, ResizablePanel }
