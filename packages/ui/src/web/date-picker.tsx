import type * as React from 'react'
import {
  createDatePickerController,
  DatePicker as DatePickerPrimitive,
  DatePickerClear as DatePickerClearPrimitive,
  DatePickerContent as DatePickerContentPrimitive,
  DatePickerHint,
  DatePickerInput as DatePickerInputPrimitive,
  DatePickerPreset,
  DatePickerTrigger as DatePickerTriggerPrimitive,
} from '@ui-sdk/react/date-picker'
import { cn } from '../cn'
import { buttonVariants } from './button'

function DatePicker({ className, ...props }: React.ComponentProps<typeof DatePickerPrimitive>) {
  return (
    <DatePickerPrimitive
      className={(state) =>
        cn(
          'flex min-w-0 items-center data-disabled:opacity-50 has-[input]:h-11 has-[input]:rounded-lg has-[input]:border has-[input]:border-border has-[input]:bg-field has-[input]:pr-1.5 has-[input]:transition-[border-color,opacity] has-[input:focus-visible]:border-primary has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[input]:data-invalid:border-destructive has-[input[aria-invalid=true]]:border-destructive',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function DatePickerInput({
  className,
  ...props
}: React.ComponentProps<typeof DatePickerInputPrimitive>) {
  return (
    <DatePickerInputPrimitive
      className={(state) =>
        cn(
          'text-copy-15 text-foreground placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent px-3.5 tabular-nums outline-none disabled:cursor-not-allowed',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function DatePickerTrigger({
  className,
  ...props
}: React.ComponentProps<typeof DatePickerTriggerPrimitive>) {
  return (
    <DatePickerTriggerPrimitive
      className={(state) =>
        cn(
          buttonVariants({ variant: 'ghost', size: 'icon' }),
          'text-muted-foreground shrink-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function DatePickerContent({
  className,
  ...props
}: React.ComponentProps<typeof DatePickerContentPrimitive>) {
  return (
    <DatePickerContentPrimitive
      className={(state) =>
        cn(
          'z-50 bg-popover backdrop-blur-xl backdrop-saturate-150 text-popover-foreground ring-border flex flex-col gap-2 rounded-lg p-2 shadow-md ring-1 outline-hidden transition-[opacity,scale] duration-150 data-ending-style:duration-100 ease-(--ease-out-quart) motion-reduce:scale-100! origin-(--transform-origin) data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-closed:scale-95 data-closed:opacity-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function DatePickerClear({
  className,
  ...props
}: React.ComponentProps<typeof DatePickerClearPrimitive>) {
  return (
    <DatePickerClearPrimitive
      className={(state) =>
        cn(
          buttonVariants({ variant: 'ghost', size: 'sm' }),
          'self-end data-empty:pointer-events-none data-empty:text-muted-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  createDatePickerController,
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
}
