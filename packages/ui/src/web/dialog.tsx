import * as React from 'react'
import {
  createDialogController,
  Dialog as DialogRoot,
  DialogBackdrop as DialogBackdropPrimitive,
  DialogClose,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger,
} from '@ui-sdk/react/dialog'
import { cn } from '../cn'

import { Button } from './button'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'

/** A sheet on a phone. Open it with a trigger, or give its controller the event: touch then leaves the keyboard down. */
function Dialog(props: React.ComponentProps<typeof DialogRoot>) {
  return <DialogRoot presentation="auto" {...props} />
}

function DialogBackdrop({
  className,
  ...props
}: React.ComponentProps<typeof DialogBackdropPrimitive>) {
  return (
    <DialogBackdropPrimitive
      className={(state) =>
        cn(
          'fixed inset-0 bg-black/50 backdrop-blur-[2px] as-dialog:transition-opacity as-dialog:duration-150 as-dialog:data-ending-style:duration-100 as-dialog:data-starting-style:opacity-0 as-dialog:data-ending-style:opacity-0',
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
  instant = false,
  ...props
}: Omit<React.ComponentProps<typeof DialogContentPrimitive>, 'children'> & {
  children?: React.ReactNode
  showCloseButton?: boolean
  /** No open/close motion, for dialogs opened by a shortcut many times a day. */
  instant?: boolean
}) {
  return (
    <>
      <DialogBackdrop className={instant ? 'transition-none' : undefined} />
      <DialogContentPrimitive
        className={(state) =>
          cn(
            'grid max-h-[var(--available-height,calc(100dvh-2rem))] w-full gap-6 overflow-y-auto overscroll-contain rounded-[20px] bg-popover backdrop-blur-xl backdrop-saturate-150 p-6 text-sm text-popover-foreground ring-1 ring-border outline-none sm:max-w-lg',
            'as-dialog:fixed as-dialog:inset-0 as-dialog:m-auto as-dialog:h-fit as-dialog:w-[calc(100%-2rem)]',
            !instant &&
              'as-dialog:transition-[opacity,scale] as-dialog:duration-150 as-dialog:data-ending-style:duration-100 as-dialog:ease-(--ease-out-quart) as-dialog:motion-reduce:transition-[opacity] as-dialog:data-starting-style:scale-95 as-dialog:data-starting-style:opacity-0 as-dialog:data-ending-style:scale-95 as-dialog:data-ending-style:opacity-0',
            // The shadow fills in below the sheet when it is pulled up past its end.
            'as-sheet:max-w-none as-sheet:rounded-t-2xl as-sheet:rounded-b-none as-sheet:border-t as-sheet:border-border as-sheet:pb-[max(1.5rem,env(safe-area-inset-bottom))] as-sheet:shadow-[0_7.5rem_0_var(--popover)] as-sheet:ring-0',
            "as-sheet:before:mx-auto as-sheet:before:-mt-1 as-sheet:before:h-1 as-sheet:before:w-10 as-sheet:before:shrink-0 as-sheet:before:rounded-full as-sheet:before:bg-muted-foreground/30 as-sheet:before:content-['']",
            typeof className === 'function' ? className(state) : className,
          )
        }
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogClose
            aria-label="Close"
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground absolute top-4.5 right-4.5 z-10 rounded-full"
              />
            }
          >
            <HugeiconsIcon icon={Cancel01Icon} />
          </DialogClose>
        )}
      </DialogContentPrimitive>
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
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
}
