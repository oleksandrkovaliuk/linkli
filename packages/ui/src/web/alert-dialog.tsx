import * as React from 'react'
import {
  AlertDialog,
  AlertDialogBackdrop as AlertDialogBackdropPrimitive,
  AlertDialogClose as AlertDialogClosePrimitive,
  AlertDialogContent as AlertDialogContentPrimitive,
  AlertDialogDescription as AlertDialogDescriptionPrimitive,
  AlertDialogTitle as AlertDialogTitlePrimitive,
} from '@ui-sdk/react/alert-dialog'
import { cn } from '../cn'

import { Button } from './button'

function AlertDialogBackdrop({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogBackdropPrimitive>) {
  return (
    <AlertDialogBackdropPrimitive
      className={(state) =>
        cn(
          'fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity duration-150 data-ending-style:duration-100 data-starting-style:opacity-0 data-ending-style:opacity-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function AlertDialogContent({
  className,
  size = 'default',
  ...props
}: React.ComponentProps<typeof AlertDialogContentPrimitive> & {
  size?: 'default' | 'sm'
}) {
  return (
    <>
      <AlertDialogBackdrop />
      <AlertDialogContentPrimitive
        data-size={size}
        className={(state) =>
          cn(
            'group/alert-dialog-content fixed inset-0 m-auto grid h-fit max-h-[calc(100dvh-2rem)] w-full overflow-y-auto overscroll-contain gap-6 rounded-xl bg-popover p-6 text-popover-foreground ring-1 ring-border duration-150 data-ending-style:duration-100 ease-(--ease-out-quart) motion-reduce:transition-[opacity] outline-none data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-sm transition-[opacity,scale] data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0',
            typeof className === 'function' ? className(state) : className,
          )
        }
        {...props}
      />
    </>
  )
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        'grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-4 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]',
        className,
      )}
      {...props}
    />
  )
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        '-mx-6 flex flex-col-reverse gap-2 border-t border-border px-6 pt-5 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end',
        className,
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogTitlePrimitive>) {
  return (
    <AlertDialogTitlePrimitive
      className={(state) =>
        cn(
          'text-base font-medium sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogDescriptionPrimitive>) {
  return (
    <AlertDialogDescriptionPrimitive
      className={(state) =>
        cn(
          'text-sm text-balance text-muted-foreground md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function AlertDialogClose({
  variant = 'outline',
  size = 'default',
  ...props
}: React.ComponentProps<typeof AlertDialogClosePrimitive> &
  Pick<React.ComponentProps<typeof Button>, 'variant' | 'size'>) {
  return <AlertDialogClosePrimitive render={<Button variant={variant} size={size} />} {...props} />
}

export {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
}
