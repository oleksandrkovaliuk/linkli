import * as React from 'react'
import {
  createOTPInputController,
  OTPInput as OTPInputPrimitive,
  OTPInputGroup as OTPInputGroupPrimitive,
  OTPInputSeparator as OTPInputSeparatorPrimitive,
  OTPInputSlot as OTPInputSlotPrimitive,
} from '@ui-sdk/react/otp-input'
import { cn } from '../cn'

function OTPInput({ className, ...props }: React.ComponentProps<typeof OTPInputPrimitive>) {
  return (
    <OTPInputPrimitive
      className={(state) =>
        cn(
          'flex items-center justify-center gap-2.5 has-disabled:opacity-50',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function OTPInputGroup({
  className,
  ...props
}: React.ComponentProps<typeof OTPInputGroupPrimitive>) {
  return (
    <OTPInputGroupPrimitive
      className={(state) =>
        cn('flex gap-1.5', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function OTPInputSlot({ className, ...props }: React.ComponentProps<typeof OTPInputSlotPrimitive>) {
  return (
    <OTPInputSlotPrimitive
      className={(state) =>
        cn(
          'relative grid h-14 w-11 shrink-0 place-items-center rounded-lg border border-border bg-field font-mono text-heading-24 font-medium text-foreground tabular-nums transition-colors data-active:border-primary data-filled:border-muted-foreground/40 aria-invalid:border-destructive',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function OTPInputSeparator({
  className,
  ...props
}: React.ComponentProps<typeof OTPInputSeparatorPrimitive>) {
  return (
    <OTPInputSeparatorPrimitive
      className={(state) =>
        cn(
          'h-px w-2.5 shrink-0 rounded-full bg-muted-foreground/40',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { createOTPInputController, OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot }
