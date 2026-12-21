import type * as React from 'react'
import { Label as LabelPrimitive } from '@ui-sdk/react/label'
import { cn } from '../cn'

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive>) {
  return (
    <LabelPrimitive
      data-slot="label"
      className={(state) =>
        cn(
          'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-disabled:pointer-events-none group-data-disabled:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { Label }
