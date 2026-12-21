import type * as React from 'react'
import {
  createTimeInputController,
  TimeInput as TimeInputPrimitive,
  TimeInputSegment,
} from '@ui-sdk/react/time-input'
import { cn } from '../cn'

function TimeInput({ className, ...props }: React.ComponentProps<typeof TimeInputPrimitive>) {
  return (
    <TimeInputPrimitive
      className={(state) =>
        cn(
          'border-border bg-field text-copy-15 text-foreground flex h-11 min-w-0 items-center rounded-lg border px-3.5 tabular-nums transition-colors has-focus-visible:border-primary data-disabled:pointer-events-none data-disabled:opacity-50 data-invalid:border-destructive aria-invalid:border-destructive',
          '*:data-[slot=time-input-segment]:rounded-sm *:data-[slot=time-input-segment]:bg-transparent *:data-[slot=time-input-segment]:px-0.5 *:data-[slot=time-input-segment]:text-center *:data-[slot=time-input-segment]:outline-none *:data-[slot=time-input-segment]:placeholder:text-muted-foreground *:data-[slot=time-input-segment]:focus:bg-tint-primary/14 *:data-[slot=time-input-segment]:data-[type=literal]:px-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { createTimeInputController, TimeInput, TimeInputSegment }
