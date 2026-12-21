import type * as React from 'react'
import {
  createToggleGroupController,
  ToggleGroup as ToggleGroupPrimitive,
} from '@ui-sdk/react/toggle'
import { cn } from '../cn'

function ToggleGroup<T extends string>({
  className,
  spacing = 2,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive<T>> & { spacing?: number }) {
  return (
    <ToggleGroupPrimitive
      data-spacing={spacing}
      style={{ '--gap': spacing } as React.CSSProperties}
      className={(state) =>
        cn(
          'group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] rounded-lg data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { createToggleGroupController, ToggleGroup }
