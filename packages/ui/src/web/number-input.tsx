import type * as React from 'react'
import {
  createNumberInputController,
  NumberInput,
  NumberInputControl as NumberInputControlPrimitive,
  NumberInputDecrement as NumberInputDecrementPrimitive,
  NumberInputGroup as NumberInputGroupPrimitive,
  NumberInputIncrement as NumberInputIncrementPrimitive,
  NumberInputScrubArea as NumberInputScrubAreaPrimitive,
  NumberInputScrubAreaCursor,
} from '@ui-sdk/react/number-input'
import { cn } from '../cn'

function NumberInputGroup({
  className,
  ...props
}: React.ComponentProps<typeof NumberInputGroupPrimitive>) {
  return (
    <NumberInputGroupPrimitive
      className={(state) =>
        cn(
          'border-border bg-field has-[input:focus-visible]:border-primary has-[[aria-invalid=true]]:border-destructive flex h-11 w-full min-w-0 items-center rounded-lg border px-3.5 transition-colors has-data-[slot=number-input-decrement]:w-fit has-data-[slot=number-input-decrement]:p-1 data-disabled:opacity-50',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function NumberInputControl({
  className,
  ...props
}: React.ComponentProps<typeof NumberInputControlPrimitive>) {
  return (
    <NumberInputControlPrimitive
      className={(state) =>
        cn(
          'text-copy-15 text-foreground h-full w-full min-w-0 bg-transparent tabular-nums outline-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

const stepButton =
  'text-muted-foreground hover:bg-tint-primary/10 hover:text-foreground will-change-[scale] active:scale-98 grid size-9 shrink-0 place-items-center rounded-[calc(var(--radius-lg)-4px)] transition-[color,background-color,scale] duration-160 ease-out data-disabled:pointer-events-none data-disabled:opacity-40 [&_svg]:size-4'

function NumberInputDecrement({
  className,
  ...props
}: React.ComponentProps<typeof NumberInputDecrementPrimitive>) {
  return (
    <NumberInputDecrementPrimitive
      className={(state) =>
        cn(stepButton, typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function NumberInputIncrement({
  className,
  ...props
}: React.ComponentProps<typeof NumberInputIncrementPrimitive>) {
  return (
    <NumberInputIncrementPrimitive
      className={(state) =>
        cn(stepButton, typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function NumberInputScrubArea({
  className,
  ...props
}: React.ComponentProps<typeof NumberInputScrubAreaPrimitive>) {
  return (
    <NumberInputScrubAreaPrimitive
      className={(state) =>
        cn(
          'text-copy-14 text-muted-foreground hover:text-foreground data-scrubbing:text-foreground -ml-1 shrink-0 cursor-ew-resize self-stretch content-center px-1 pr-2 transition-colors select-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  createNumberInputController,
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
}
