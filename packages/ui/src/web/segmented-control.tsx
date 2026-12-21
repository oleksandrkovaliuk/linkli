import * as React from 'react'
import {
  SegmentedControl as SegmentedControlPrimitive,
  SegmentedControlIndicator as SegmentedControlIndicatorPrimitive,
  SegmentedControlItem as SegmentedControlItemPrimitive,
} from '@ui-sdk/react/segmented-control'
import { cn } from '../cn'

function SegmentedControl<T extends string>({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SegmentedControlPrimitive<T>>) {
  return (
    <SegmentedControlPrimitive<T>
      className={(state) =>
        cn(
          'relative isolate inline-flex h-9 w-fit items-center gap-0.5 sunken rounded-full p-[3px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring text-muted-foreground data-[orientation=vertical]:h-fit data-[orientation=vertical]:flex-col',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      {(state) => (
        <>
          <SegmentedControlIndicatorPrimitive className="pointer-events-none absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-1 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) raised rounded-full transition-indicator duration-200 ease-(--ease-out-quart) not-data-visible:invisible motion-reduce:transition-none data-[activation-direction=none]:transition-none" />
          {typeof children === 'function' ? children(state) : children}
        </>
      )}
    </SegmentedControlPrimitive>
  )
}

function SegmentedControlItem({
  className,
  ...props
}: React.ComponentProps<typeof SegmentedControlItemPrimitive>) {
  return (
    <SegmentedControlItemPrimitive
      className={(state) =>
        cn(
          'relative inline-flex h-full flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground outline-none disabled:pointer-events-none disabled:opacity-50 data-checked:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { SegmentedControl, SegmentedControlItem }
