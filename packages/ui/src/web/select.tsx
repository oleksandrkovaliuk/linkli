import type * as React from 'react'
import {
  createSelectController,
  Select,
  SelectArrow,
  SelectClear,
  SelectContent as SelectContentPrimitive,
  SelectEmpty as SelectEmptyPrimitive,
  SelectGroup as SelectGroupPrimitive,
  SelectGroupLabel as SelectGroupLabelPrimitive,
  SelectItem as SelectItemPrimitive,
  SelectItemIcon as SelectItemIconPrimitive,
  SelectItemIndicator as SelectItemIndicatorPrimitive,
  SelectInput as SelectInputPrimitive,
  SelectItems,
  SelectItemText as SelectItemTextPrimitive,
  SelectLabel,
  SelectList as SelectListPrimitive,
  SelectSelectAll,
  SelectSeparator as SelectSeparatorPrimitive,
  SelectStatus as SelectStatusPrimitive,
  SelectTrigger as SelectTriggerPrimitive,
  SelectValue as SelectValuePrimitive,
  SelectValueIcon,
} from '@ui-sdk/react/select'
import { cn } from '../cn'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowDown01Icon, Tick02Icon } from '@hugeicons/core-free-icons'

function SelectGroup({ className, ...props }: React.ComponentProps<typeof SelectGroupPrimitive>) {
  return (
    <SelectGroupPrimitive
      className={(state) =>
        cn('scroll-my-1 p-1', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function SelectValue({ className, ...props }: React.ComponentProps<typeof SelectValuePrimitive>) {
  return (
    <SelectValuePrimitive
      className={(state) =>
        cn(
          'min-w-0 flex-1 truncate text-left',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SelectTrigger({
  className,
  size = 'default',
  children,
  ...props
}: Omit<React.ComponentProps<typeof SelectTriggerPrimitive>, 'children'> & {
  children?: React.ReactNode
  size?: 'sm' | 'default'
}) {
  return (
    <SelectTriggerPrimitive
      data-size={size}
      skullet-block=""
      className={(state) =>
        cn(
          "flex w-fit max-w-full min-w-0 items-center justify-between gap-2 rounded-full border border-input bg-transparent shadow-[inset_0_1px_2px_light-dark(rgb(0_0_0/0.07),rgb(0_0_0/0.4))] text-foreground whitespace-nowrap transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive data-placeholder:text-muted-foreground data-[size=default]:h-9 data-[size=default]:pr-3 data-[size=default]:pl-4 data-[size=default]:text-[15px] data-[size=sm]:h-8 max-sm:data-[size=sm]:hit-area-y-1.25 data-[size=sm]:pr-3 data-[size=sm]:pl-3 data-[size=sm]:text-copy-14 dark:aria-invalid:border-destructive/50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      {children}
      <HugeiconsIcon
        icon={ArrowDown01Icon}
        className="pointer-events-none size-4 text-muted-foreground"
      />
    </SelectTriggerPrimitive>
  )
}

function SelectContent({
  className,
  side = 'bottom',
  sideOffset = 4,
  align = 'start',
  alignOffset = 0,
  ...props
}: React.ComponentProps<typeof SelectContentPrimitive>) {
  return (
    <SelectContentPrimitive
      container={document.body}
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      className={(state) =>
        cn(
          'relative isolate z-50 block max-h-[min(calc(--spacing(84)---spacing(9)),calc(var(--available-height)---spacing(9)))] w-max max-w-(--available-width) min-w-[max(--spacing(36),var(--anchor-width))] origin-(--transform-origin) overflow-x-hidden overflow-y-auto scroll-py-2 rounded-[14px] border border-border bg-popover backdrop-blur-xl backdrop-saturate-150 p-1.5 text-popover-foreground shadow-popup duration-150 data-ending-style:duration-100 ease-(--ease-out-quart) motion-reduce:scale-100! transition-[opacity,scale] data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-closed:scale-95 data-closed:opacity-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SelectGroupLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectGroupLabelPrimitive>) {
  return (
    <SelectGroupLabelPrimitive
      className={(state) =>
        cn(
          'px-2.5 pt-2 pb-1 text-caption-12 text-muted-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SelectItem<T = string>({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof SelectItemPrimitive<T>>, 'children'> & {
  children?: React.ReactNode
}) {
  return (
    <SelectItemPrimitive<T>
      className={(state) =>
        cn(
          "relative flex w-full cursor-default items-center gap-2 rounded-[8px] py-2 pr-8 pl-2.5 text-copy-14 outline-hidden select-none data-highlighted:bg-tint-primary/10 data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      {children}
      <SelectItemIndicator>
        <HugeiconsIcon icon={Tick02Icon} className="pointer-events-none" />
      </SelectItemIndicator>
    </SelectItemPrimitive>
  )
}

function SelectItemIcon({
  className,
  ...props
}: React.ComponentProps<typeof SelectItemIconPrimitive>) {
  return (
    <SelectItemIconPrimitive
      className={(state) =>
        cn('flex shrink-0', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function SelectItemText({
  className,
  ...props
}: React.ComponentProps<typeof SelectItemTextPrimitive>) {
  return (
    <SelectItemTextPrimitive
      className={(state) =>
        cn(
          'flex min-w-0 flex-1 gap-2 break-words',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SelectItemIndicator({
  className,
  ...props
}: React.ComponentProps<typeof SelectItemIndicatorPrimitive>) {
  return (
    <SelectItemIndicatorPrimitive
      className={(state) =>
        cn(
          'pointer-events-none absolute right-2.5 flex size-4 items-center justify-center',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectSeparatorPrimitive>) {
  return (
    <SelectSeparatorPrimitive
      className={(state) =>
        cn(
          'pointer-events-none -mx-1 my-1 h-px bg-border',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SelectInput({ className, ...props }: React.ComponentProps<typeof SelectInputPrimitive>) {
  return (
    <SelectInputPrimitive
      className={(state) =>
        cn(
          'mb-1.5 h-9 w-full shrink-0 rounded-md border border-border bg-transparent px-2.5 text-copy-14 text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SelectList({ className, ...props }: React.ComponentProps<typeof SelectListPrimitive>) {
  return (
    <SelectListPrimitive
      className={(state) =>
        cn(
          'max-h-72 min-h-0 scroll-py-2 overflow-y-auto',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SelectEmpty({ className, ...props }: React.ComponentProps<typeof SelectEmptyPrimitive>) {
  return (
    <SelectEmptyPrimitive
      className={(state) =>
        cn(
          'px-2.5 py-2 text-copy-14 text-muted-foreground empty:hidden',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SelectStatus({ className, ...props }: React.ComponentProps<typeof SelectStatusPrimitive>) {
  return (
    <SelectStatusPrimitive
      className={(state) =>
        cn(
          'px-2.5 py-2 text-copy-14 text-muted-foreground empty:hidden',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  createSelectController,
  Select,
  SelectArrow,
  SelectClear,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectGroupLabel,
  SelectInput,
  SelectItem,
  SelectItemIcon,
  SelectItemIndicator,
  SelectItems,
  SelectItemText,
  SelectLabel,
  SelectList,
  SelectSelectAll,
  SelectSeparator,
  SelectStatus,
  SelectTrigger,
  SelectValue,
  SelectValueIcon,
}
