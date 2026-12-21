import * as React from 'react'
import {
  createDialogController,
  Dialog as DialogRoot,
  DialogBackdrop as DialogBackdropPrimitive,
  DialogClose,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  DialogShortcut,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger,
  DialogViewport,
} from '@ui-sdk/react/dialog'
import { cn } from '../cn'

import { Button } from './button'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'

function Dialog(props: React.ComponentProps<typeof DialogRoot>) {
  return <DialogRoot container={document.body} presentation="auto" {...props} />
}

function DialogBackdrop({
  className,
  ...props
}: React.ComponentProps<typeof DialogBackdropPrimitive>) {
  return (
    <DialogBackdropPrimitive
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

function DialogContent({
  className,
  children,
  showCloseButton = true,
  closeButtonClassName,
  size = 'default',
  instant = false,
  ref,
  ...props
}: Omit<React.ComponentProps<typeof DialogContentPrimitive>, 'children'> & {
  children?: React.ReactNode
  showCloseButton?: boolean
  closeButtonClassName?: string
  size?: 'default' | 'large'
  /** No open/close motion, for dialogs opened by a shortcut many times a day. */
  instant?: boolean
}) {
  return (
    <>
      <DialogBackdrop className={instant ? 'transition-none' : undefined} />
      <DialogViewport className="z-50 as-dialog:fixed as-dialog:inset-0 as-dialog:grid as-dialog:place-items-center as-dialog:overflow-y-auto as-dialog:overscroll-none as-dialog:p-4">
        <DialogContentPrimitive
          ref={ref}
          className={(state) =>
            cn(
              'relative z-50 grid w-full gap-6 rounded-[20px] bg-popover backdrop-blur-xl backdrop-saturate-150 p-6 text-sm text-popover-foreground ring-1 ring-border outline-none',
              size === 'default' && 'sm:max-w-lg',
              size === 'large' &&
                'flex h-[min(90dvh,960px)] flex-col gap-0 p-0 sm:max-w-dialog-wide',
              !instant &&
                'as-dialog:transition-[opacity,scale] as-dialog:duration-150 as-dialog:data-ending-style:duration-100 as-dialog:ease-(--ease-out-quart) as-dialog:motion-reduce:scale-100! as-dialog:data-starting-style:scale-95 as-dialog:data-starting-style:opacity-0 as-dialog:data-ending-style:scale-95 as-dialog:data-ending-style:opacity-0 as-dialog:data-closed:scale-95 as-dialog:data-closed:opacity-0',
              'as-sheet:relative as-sheet:inset-auto as-sheet:max-w-none as-sheet:rounded-t-2xl as-sheet:rounded-b-none as-sheet:border-t as-sheet:border-border as-sheet:pb-[max(1.5rem,env(safe-area-inset-bottom))] as-sheet:shadow-[0_3rem_0_var(--popover)] as-sheet:ring-0',
              "as-sheet:before:mx-auto as-sheet:before:-mt-1 as-sheet:before:h-1 as-sheet:before:w-10 as-sheet:before:shrink-0 as-sheet:before:rounded-full as-sheet:before:bg-muted-foreground/30 as-sheet:before:content-['']",
              typeof className === 'function' ? className(state) : className,
            )
          }
          {...props}
        >
          {children}
          {showCloseButton && (
            <DialogClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className={cn(
                    'text-muted-foreground hover:text-foreground absolute top-4.5 right-4.5 z-10 rounded-full',
                    closeButtonClassName,
                  )}
                />
              }
            >
              <HugeiconsIcon icon={Cancel01Icon} />
              <span className="sr-only">Close</span>
            </DialogClose>
          )}
        </DialogContentPrimitive>
      </DialogViewport>
    </>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2 pr-10', className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        '-mx-6 flex flex-col-reverse gap-2 border-t border-border px-6 pt-5 sm:flex-row sm:justify-end',
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && <DialogClose render={<Button variant="outline" />}>Close</DialogClose>}
    </div>
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogTitlePrimitive>) {
  return (
    <DialogTitlePrimitive
      className={(state) =>
        cn(
          'text-title-18 text-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogDescriptionPrimitive>) {
  return (
    <DialogDescriptionPrimitive
      className={(state) =>
        cn(
          'text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export type { DialogController } from '@ui-sdk/react/dialog'

export {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
}
