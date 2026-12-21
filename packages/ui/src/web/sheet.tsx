import * as React from 'react'
import {
  createDrawerController,
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHandle,
  DrawerOutlet,
  DrawerShortcut,
  DrawerTitle,
  DrawerTrigger,
} from '@ui-sdk/react/drawer'
import { cn } from '../cn'
import { Button } from './button'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'

function Sheet(props: React.ComponentProps<typeof Drawer>) {
  return <Drawer container={document.body} {...props} />
}

function SheetBackdrop({ className, ...props }: React.ComponentProps<typeof DrawerBackdrop>) {
  return (
    <DrawerBackdrop
      className={(state) =>
        cn(
          'fixed inset-0 z-50 min-h-dvh bg-black/50 backdrop-blur-[2px]',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: Omit<React.ComponentProps<typeof DrawerContent>, 'children'> & {
  children?: React.ReactNode
  showCloseButton?: boolean
}) {
  return (
    <>
      <DrawerContent
        className={(state) =>
          cn(
            'border-border bg-popover backdrop-blur-xl backdrop-saturate-150 text-popover-foreground z-50 flex flex-col gap-4 overscroll-contain text-sm shadow-lg outline-none',
            'w-3/4 sm:max-w-sm',
            'data-[side=right]:h-full data-[side=right]:border-l data-[side=right]:shadow-[3rem_0_0_var(--popover)]',
            'data-[side=left]:h-full data-[side=left]:border-r data-[side=left]:shadow-[-3rem_0_0_var(--popover)]',
            'data-[side=bottom]:w-full data-[side=bottom]:max-w-none data-[side=bottom]:max-h-[85dvh] data-[side=bottom]:rounded-t-xl data-[side=bottom]:border-t data-[side=bottom]:shadow-[0_3rem_0_var(--popover)]',
            'data-[side=top]:w-full data-[side=top]:max-w-none data-[side=top]:max-h-[85dvh] data-[side=top]:rounded-b-xl data-[side=top]:border-b data-[side=top]:shadow-[0_-3rem_0_var(--popover)]',
            typeof className === 'function' ? className(state) : className,
          )
        }
        {...props}
      >
        {children}
        {showCloseButton && (
          <DrawerClose
            render={<Button variant="ghost" className="absolute top-3 right-3" size="icon-sm" />}
          >
            <HugeiconsIcon icon={Cancel01Icon} />
            <span className="sr-only">Close</span>
          </DrawerClose>
        )}
      </DrawerContent>
    </>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-header"
      className={cn('flex flex-col gap-0.5 p-4', className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn('mt-auto flex flex-col gap-2 p-4', className)}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof DrawerTitle>) {
  return (
    <DrawerTitle
      className={(state) =>
        cn(
          'text-base font-medium text-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof DrawerDescription>) {
  return (
    <DrawerDescription
      className={(state) =>
        cn(
          'text-sm text-muted-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  createDrawerController as createSheetController,
  Sheet,
  SheetBackdrop,
  DrawerClose as SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  DrawerHandle as SheetHandle,
  SheetHeader,
  DrawerOutlet as SheetOutlet,
  DrawerShortcut as SheetShortcut,
  SheetTitle,
  DrawerTrigger as SheetTrigger,
}
