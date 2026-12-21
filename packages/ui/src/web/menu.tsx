import type * as React from 'react'
import {
  createMenuController,
  Menu as MenuRoot,
  MenuCheckboxItem as MenuCheckboxItemPrimitive,
  MenuContextTrigger,
  MenuContent as MenuContentPrimitive,
  MenuGroup,
  MenuGroupLabel as MenuGroupLabelPrimitive,
  MenuItem as MenuItemPrimitive,
  MenuItemIcon,
  MenuItemIndicator as MenuItemIndicatorPrimitive,
  MenuItems,
  MenuRadioGroup,
  MenuRadioItem as MenuRadioItemPrimitive,
  MenuSeparator as MenuSeparatorPrimitive,
  MenuSub,
  MenuSubContent as MenuSubContentPrimitive,
  MenuSubTrigger as MenuSubTriggerPrimitive,
  MenuTrigger,
} from '@ui-sdk/react/menu'
import { cva } from 'class-variance-authority'
import { cn } from '../cn'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight01Icon, Tick02Icon } from '@hugeicons/core-free-icons'

const menuItemVariants = cva(
  "relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none data-highlighted:bg-tint-primary/10 data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      kind: {
        item: 'group/menu-item not-data-destructive:data-highlighted:**:text-accent-foreground data-destructive:text-destructive data-destructive:data-highlighted:bg-destructive/10 data-destructive:data-highlighted:text-destructive dark:data-destructive:data-highlighted:bg-destructive/20 data-destructive:*:[svg]:text-destructive',
        subTrigger:
          'data-highlighted:**:text-accent-foreground data-open:bg-tint-primary/10 data-open:text-accent-foreground',
        checkable: 'pr-8 data-highlighted:**:text-accent-foreground',
      },
    },
  },
)

function Menu(props: React.ComponentProps<typeof MenuRoot>) {
  return <MenuRoot container={document.body} {...props} />
}

function MenuContent({
  align = 'start',
  side = 'bottom',
  sideOffset = 4,
  className,
  ...props
}: React.ComponentProps<typeof MenuContentPrimitive>) {
  return (
    <MenuContentPrimitive
      align={align}
      side={side}
      sideOffset={sideOffset}
      className={(state) =>
        cn(
          'z-50 block max-h-(--available-height) w-max max-w-(--available-width) min-w-[max(var(--anchor-width),8rem)] origin-(--transform-origin) overflow-x-hidden overflow-y-auto scroll-py-2 rounded-[14px] border border-border bg-popover backdrop-blur-xl backdrop-saturate-150 p-1.5 text-popover-foreground shadow-popup duration-150 data-ending-style:duration-100 ease-(--ease-out-quart) motion-reduce:scale-100! outline-none data-ending-style:overflow-hidden transition-[opacity,scale] data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-closed:scale-95 data-closed:opacity-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function MenuGroupLabel({
  className,
  ...props
}: React.ComponentProps<typeof MenuGroupLabelPrimitive>) {
  return (
    <MenuGroupLabelPrimitive
      className={(state) =>
        cn(
          'px-1.5 py-1 text-xs font-medium text-muted-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function MenuItem({
  className,
  variant,
  ...props
}: React.ComponentProps<typeof MenuItemPrimitive> & { variant?: 'destructive' }) {
  return (
    <MenuItemPrimitive
      data-variant={variant}
      className={(state) =>
        cn(
          menuItemVariants({ kind: 'item' }),
          variant === 'destructive' &&
            'text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function MenuSubTrigger({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof MenuSubTriggerPrimitive>, 'children'> & {
  children?: React.ReactNode
}) {
  return (
    <MenuSubTriggerPrimitive
      className={(state) =>
        cn(
          menuItemVariants({ kind: 'subTrigger' }),
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      {children}
      <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" className="ml-auto" />
    </MenuSubTriggerPrimitive>
  )
}

function MenuSubContent({
  className,
  ...props
}: React.ComponentProps<typeof MenuSubContentPrimitive>) {
  return (
    <MenuSubContentPrimitive
      className={(state) =>
        cn(
          'z-50 block max-h-(--available-height) w-max max-w-(--available-width) min-w-[max(var(--anchor-width),8rem)] origin-(--transform-origin) overflow-x-hidden overflow-y-auto scroll-py-2 rounded-[14px] border border-border bg-popover backdrop-blur-xl backdrop-saturate-150 p-1.5 text-popover-foreground shadow-popup duration-150 data-ending-style:duration-100 ease-(--ease-out-quart) motion-reduce:scale-100! outline-none data-ending-style:overflow-hidden transition-[opacity,scale] data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-closed:scale-95 data-closed:opacity-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function MenuItemIndicator({
  className,
  ...props
}: React.ComponentProps<typeof MenuItemIndicatorPrimitive>) {
  return (
    <MenuItemIndicatorPrimitive
      className={(state) =>
        cn(
          'pointer-events-none absolute right-2 flex items-center justify-center',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function MenuCheckboxItem({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof MenuCheckboxItemPrimitive>, 'children'> & {
  children?: React.ReactNode
}) {
  return (
    <MenuCheckboxItemPrimitive
      className={(state) =>
        cn(
          menuItemVariants({ kind: 'checkable' }),
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      <MenuItemIndicator>
        <HugeiconsIcon icon={Tick02Icon} aria-hidden="true" />
      </MenuItemIndicator>
      {children}
    </MenuCheckboxItemPrimitive>
  )
}

function MenuRadioItem({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof MenuRadioItemPrimitive>, 'children'> & {
  children?: React.ReactNode
}) {
  return (
    <MenuRadioItemPrimitive
      className={(state) =>
        cn(
          menuItemVariants({ kind: 'checkable' }),
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      <MenuItemIndicator>
        <HugeiconsIcon icon={Tick02Icon} aria-hidden="true" />
      </MenuItemIndicator>
      {children}
    </MenuRadioItemPrimitive>
  )
}

function MenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof MenuSeparatorPrimitive>) {
  return (
    <MenuSeparatorPrimitive
      className={(state) =>
        cn(
          '-mx-1 my-1 h-px bg-border',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function MenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="menu-shortcut"
      className={cn(
        'ml-auto text-xs tracking-widest text-muted-foreground group-data-highlighted/menu-item:text-accent-foreground',
        className,
      )}
      {...props}
    />
  )
}

export {
  createMenuController,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuItemIndicator,
  MenuItems,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
}
