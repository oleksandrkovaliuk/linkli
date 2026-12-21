import type * as React from 'react'
import {
  Checkbox as CheckboxPrimitive,
  CheckboxGroup,
  CheckboxIndicator as CheckboxIndicatorPrimitive,
  createCheckboxController,
  createCheckboxGroupController,
} from '@ui-sdk/react/checkbox'
import { cn } from '../cn'
import { HugeiconsIcon } from '@hugeicons/react'
import { MinusSignIcon, Tick02Icon } from '@hugeicons/core-free-icons'

function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive>) {
  return (
    <CheckboxPrimitive
      className={(state) =>
        cn(
          'peer relative flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-foreground/25 transition-colors shadow-[inset_0_1px_2px_light-dark(rgb(0_0_0/0.07),rgb(0_0_0/0.4))] data-checked:shadow-none group-has-disabled/field:opacity-50 group-has-[:focus-visible]/field-label:outline-0 group-has-[:focus-visible]/field-label:not-data-checked:border-border after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive aria-invalid:aria-checked:border-primary dark:aria-invalid:border-destructive/50 data-checked:border-transparent data-checked:bg-foreground data-checked:text-background data-indeterminate:border-transparent data-indeterminate:bg-foreground data-indeterminate:text-background group-has-[:focus-visible]/field-label:data-checked:border-transparent',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      <CheckboxIndicator />
    </CheckboxPrimitive>
  )
}

function CheckboxIndicator({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxIndicatorPrimitive>) {
  return (
    <CheckboxIndicatorPrimitive
      className={(state) =>
        cn(
          'grid place-content-center text-current transition-none [&>svg]:size-3 [&_path]:stroke-[2.6]',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      {(state) => <HugeiconsIcon icon={state.indeterminate ? MinusSignIcon : Tick02Icon} />}
    </CheckboxIndicatorPrimitive>
  )
}

export {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
  createCheckboxController,
  createCheckboxGroupController,
}
