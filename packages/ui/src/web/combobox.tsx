import type * as React from 'react'
import {
  Combobox,
  ComboboxArrow,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsOverflow,
  ComboboxClear,
  ComboboxContent as ComboboxContentPrimitive,
  ComboboxCreate as ComboboxCreatePrimitive,
  ComboboxEmpty as ComboboxEmptyPrimitive,
  ComboboxGroup as ComboboxGroupPrimitive,
  ComboboxGroupLabel as ComboboxGroupLabelPrimitive,
  ComboboxInput as ComboboxInputPrimitive,
  ComboboxItem as ComboboxItemPrimitive,
  ComboboxItemIcon as ComboboxItemIconPrimitive,
  ComboboxItemIndicator as ComboboxItemIndicatorPrimitive,
  ComboboxItems,
  ComboboxItemText as ComboboxItemTextPrimitive,
  ComboboxLabel,
  ComboboxList as ComboboxListPrimitive,
  ComboboxSelectAll,
  ComboboxSeparator as ComboboxSeparatorPrimitive,
  ComboboxStatus as ComboboxStatusPrimitive,
  ComboboxTrigger as ComboboxTriggerPrimitive,
  ComboboxValue,
  ComboboxValueIcon,
  createComboboxController,
} from '@ui-sdk/react/combobox'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowDown01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { cva } from 'class-variance-authority'
import { cn } from '../cn'

const comboboxItemClassName =
  "relative flex w-full cursor-default items-center gap-2 rounded-md py-2 pr-8 pl-2.5 text-copy-14 outline-hidden select-none data-highlighted:bg-tint-primary/10 data-highlighted:text-accent-foreground data-highlighted:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"

function ComboboxControl({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="combobox-control"
      className={cn(
        'relative flex w-fit max-w-full min-w-0 items-center',
        '*:data-[slot=combobox-trigger]:absolute *:data-[slot=combobox-trigger]:inset-y-0 *:data-[slot=combobox-trigger]:flex *:data-[slot=combobox-trigger]:items-center *:data-[slot=combobox-trigger]:justify-center *:data-[slot=combobox-trigger]:right-0 *:data-[slot=combobox-trigger]:w-9 *:data-[slot=combobox-trigger]:rounded-r-lg *:data-[slot=combobox-trigger]:text-muted-foreground has-data-[size=sm]:*:data-[slot=combobox-trigger]:w-8.5',
        className,
      )}
      {...props}
    />
  )
}

const comboboxInputVariants = cva(
  'peer w-full min-w-0 truncate rounded-lg border border-border bg-transparent text-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50',
  {
    variants: {
      size: {
        default: 'h-11 pr-9 pl-3.5 text-copy-15',
        sm: 'h-8.5 pr-8.5 pl-3 text-copy-14',
      },
    },
  },
)

function ComboboxInput({
  className,
  size = 'default',
  ...props
}: Omit<React.ComponentProps<typeof ComboboxInputPrimitive>, 'size'> & {
  size?: 'sm' | 'default'
}) {
  return (
    <ComboboxInputPrimitive
      data-size={size}
      skullet-block=""
      className={(state) =>
        cn(
          comboboxInputVariants({ size }),
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function ComboboxTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ComboboxTriggerPrimitive>) {
  return (
    <ComboboxTriggerPrimitive
      className={(state) =>
        cn(
          'disabled:cursor-not-allowed disabled:opacity-50',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      {children ?? <HugeiconsIcon icon={ArrowDown01Icon} className="pointer-events-none size-4" />}
    </ComboboxTriggerPrimitive>
  )
}

function ComboboxContent({
  className,
  side = 'bottom',
  sideOffset = 4,
  align = 'start',
  alignOffset = 0,
  ...props
}: React.ComponentProps<typeof ComboboxContentPrimitive>) {
  return (
    <ComboboxContentPrimitive
      container={document.body}
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      className={(state) =>
        cn(
          'relative isolate z-50 block max-h-[min(calc(--spacing(84)---spacing(9)),calc(var(--available-height)---spacing(9)))] w-max max-w-(--available-width) min-w-[max(--spacing(36),var(--anchor-width))] origin-(--transform-origin) overflow-x-hidden overflow-y-auto scroll-py-2 rounded-lg border border-border bg-popover backdrop-blur-xl backdrop-saturate-150 p-1.5 text-popover-foreground shadow-popup duration-150 data-ending-style:duration-100 ease-(--ease-out-quart) motion-reduce:scale-100! transition-[opacity,scale] data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-closed:scale-95 data-closed:opacity-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function ComboboxList({ className, ...props }: React.ComponentProps<typeof ComboboxListPrimitive>) {
  return (
    <ComboboxListPrimitive
      className={(state) =>
        cn('outline-hidden', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function ComboboxItem<T = string>({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxItemPrimitive<T>>, 'children'> & {
  children?: React.ReactNode
}) {
  return (
    <ComboboxItemPrimitive<T>
      className={(state) =>
        cn(comboboxItemClassName, typeof className === 'function' ? className(state) : className)
      }
      {...props}
    >
      {children}
      <ComboboxItemIndicator>
        <HugeiconsIcon icon={Tick02Icon} className="pointer-events-none" />
      </ComboboxItemIndicator>
    </ComboboxItemPrimitive>
  )
}

function ComboboxItemIcon({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxItemIconPrimitive>) {
  return (
    <ComboboxItemIconPrimitive
      className={(state) =>
        cn('flex shrink-0', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function ComboboxItemText({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxItemTextPrimitive>) {
  return (
    <ComboboxItemTextPrimitive
      className={(state) =>
        cn(
          'min-w-0 flex-1 break-words [&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-current',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function ComboboxItemIndicator({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxItemIndicatorPrimitive>) {
  return (
    <ComboboxItemIndicatorPrimitive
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

function ComboboxCreate({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxCreatePrimitive>) {
  return (
    <ComboboxCreatePrimitive
      className={(state) =>
        cn(
          comboboxItemClassName,
          'data-pending:opacity-60',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function ComboboxEmpty({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxEmptyPrimitive>) {
  return (
    <ComboboxEmptyPrimitive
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

function ComboboxStatus({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxStatusPrimitive>) {
  return (
    <ComboboxStatusPrimitive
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

function ComboboxGroup({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxGroupPrimitive>) {
  return (
    <ComboboxGroupPrimitive
      className={(state) =>
        cn('scroll-my-1 p-1', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function ComboboxGroupLabel({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxGroupLabelPrimitive>) {
  return (
    <ComboboxGroupLabelPrimitive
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

function ComboboxSeparator({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxSeparatorPrimitive>) {
  return (
    <ComboboxSeparatorPrimitive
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

export {
  Combobox,
  ComboboxArrow,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsOverflow,
  ComboboxClear,
  ComboboxContent,
  ComboboxControl,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIcon,
  ComboboxItemIndicator,
  ComboboxItems,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  ComboboxSelectAll,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
  ComboboxValueIcon,
  createComboboxController,
}
