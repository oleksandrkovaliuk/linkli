import * as React from 'react'
import {
  AlertDialog as AlertDialogRoot,
  AlertDialogShortcut,
  createAlertDialogController,
  createConfirm,
  AlertDialogBackdrop as AlertDialogBackdropPrimitive,
  AlertDialogClose as AlertDialogClosePrimitive,
  AlertDialogContent as AlertDialogContentPrimitive,
  AlertDialogDescription as AlertDialogDescriptionPrimitive,
  AlertDialogTitle as AlertDialogTitlePrimitive,
  AlertDialogTrigger,
} from '@ui-sdk/react/alert-dialog'
import { cn } from '../cn'

import { Button } from './button'

function AlertDialog(props: React.ComponentProps<typeof AlertDialogRoot>) {
  return <AlertDialogRoot container={document.body} {...props} />
}

function AlertDialogBackdrop({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogBackdropPrimitive>) {
  return (
    <AlertDialogBackdropPrimitive
      className={(state) =>
        cn(
          'fixed inset-0 z-50 block isolate bg-black/50 backdrop-blur-[2px] transition-opacity duration-150 data-ending-style:duration-100 data-starting-style:opacity-0 data-ending-style:opacity-0 data-closed:opacity-0',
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
            'group/alert-dialog-content fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-full overflow-y-auto overscroll-contain -translate-x-1/2 -translate-y-1/2 gap-6 rounded-xl bg-popover p-6 text-popover-foreground ring-1 ring-border duration-150 data-ending-style:duration-100 ease-(--ease-out-quart) motion-reduce:scale-100! outline-none data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-sm transition-[opacity,scale] data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-closed:scale-95 data-closed:opacity-0',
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

function AlertDialogMedia({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        "mb-2 inline-flex size-10 items-center justify-center rounded-md bg-muted sm:group-data-[size=default]/alert-dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-6",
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
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogShortcut,
  AlertDialogTitle,
  AlertDialogTrigger,
  createAlertDialogController,
  createConfirm,
}
