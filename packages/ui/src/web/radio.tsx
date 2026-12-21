import type * as React from 'react'
import {
  createRadioGroupController,
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  RadioIndicator as RadioIndicatorPrimitive,
} from '@ui-sdk/react/radio'
import { cn } from '../cn'

function RadioGroup<T extends string = string>({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive<T>>) {
  return (
    <RadioGroupPrimitive<T>
      className={(state) =>
        cn('grid w-full gap-2', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function Radio({ className, ...props }: React.ComponentProps<typeof RadioPrimitive>) {
  return (
    <RadioPrimitive
      className={(state) =>
        cn(
          'peer relative flex aspect-square size-4 shrink-0 items-center justify-center rounded-full border border-border transition-[background-color,border-color] duration-150 ease-out after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive dark:bg-input/30 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      <RadioIndicator />
    </RadioPrimitive>
  )
}

function RadioIndicator({
  className,
  ...props
}: React.ComponentProps<typeof RadioIndicatorPrimitive>) {
  return (
    <RadioIndicatorPrimitive
      className={(state) =>
        cn(
          'size-2 rounded-full bg-current transition-[opacity,scale] duration-150 ease-out data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-50 data-ending-style:opacity-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { createRadioGroupController, Radio, RadioGroup, RadioIndicator }
