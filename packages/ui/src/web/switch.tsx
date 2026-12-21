import type * as React from 'react'
import {
  createSwitchController,
  Switch as SwitchPrimitive,
  SwitchThumb as SwitchThumbPrimitive,
} from '@ui-sdk/react/switch'
import { cn } from '../cn'

function Switch({
  className,
  size = 'default',
  ...props
}: React.ComponentProps<typeof SwitchPrimitive> & {
  size?: 'sm' | 'default'
}) {
  return (
    <SwitchPrimitive
      data-size={size}
      className={(state) =>
        cn(
          'peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.165,0.84,0.44,1)] motion-reduce:transition-none group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:outline-0 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] dark:aria-invalid:border-destructive/50 data-checked:bg-foreground data-unchecked:bg-foreground/15 dark:data-unchecked:bg-foreground/20 ring-1 ring-inset ring-foreground/10 data-checked:ring-0 shadow-[inset_0_1px_2px_rgb(0_0_0/0.2)] data-disabled:cursor-not-allowed data-disabled:opacity-50',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      <SwitchThumb />
    </SwitchPrimitive>
  )
}

function SwitchThumb({ className, ...props }: React.ComponentProps<typeof SwitchThumbPrimitive>) {
  return (
    <SwitchThumbPrimitive
      className={(state) =>
        cn(
          'pointer-events-none block w-full rounded-full bg-white group-data-checked/switch:bg-background shadow-knob ring-0 transition-[margin] duration-200 ease-[cubic-bezier(0.165,0.84,0.44,1)] motion-reduce:transition-none',
          'group-data-[size=default]/switch:h-4 group-data-[size=default]/switch:data-checked:ml-3.5 group-data-[size=default]/switch:data-unchecked:mr-3.5',
          'group-data-[size=default]/switch:group-not-data-disabled/switch:group-active/switch:data-checked:ml-2.75 group-data-[size=default]/switch:group-not-data-disabled/switch:group-active/switch:data-unchecked:mr-2.75',
          'group-data-[size=default]/switch:group-not-data-disabled/switch:in-[label:active]:data-checked:ml-2.75 group-data-[size=default]/switch:group-not-data-disabled/switch:in-[label:active]:data-unchecked:mr-2.75',
          'group-data-[size=sm]/switch:h-3 group-data-[size=sm]/switch:data-checked:ml-2.5 group-data-[size=sm]/switch:data-unchecked:mr-2.5',
          'group-data-[size=sm]/switch:group-not-data-disabled/switch:group-active/switch:data-checked:ml-2 group-data-[size=sm]/switch:group-not-data-disabled/switch:group-active/switch:data-unchecked:mr-2',
          'group-data-[size=sm]/switch:group-not-data-disabled/switch:in-[label:active]:data-checked:ml-2 group-data-[size=sm]/switch:group-not-data-disabled/switch:in-[label:active]:data-unchecked:mr-2',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { createSwitchController, Switch, SwitchThumb }
