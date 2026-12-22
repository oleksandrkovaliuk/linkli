import type * as React from 'react'
import {
  Command as CommandPrimitive,
  CommandEmpty as CommandEmptyPrimitive,
  CommandGroup as CommandGroupPrimitive,
  CommandGroupLabel as CommandGroupLabelPrimitive,
  CommandInput as CommandInputPrimitive,
  CommandItem as CommandItemPrimitive,
  CommandItemIcon,
  CommandItems,
  CommandItemText,
  CommandList as CommandListPrimitive,
  CommandPage,
  CommandSeparator as CommandSeparatorPrimitive,
  CommandShortcut as CommandShortcutPrimitive,
  CommandStatus,
  createCommandController,
} from '@ui-sdk/react/command'
import { cn } from '../cn'

function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      className={(state) =>
        cn(
          'flex size-full flex-col overflow-hidden bg-popover backdrop-blur-xl backdrop-saturate-150 text-popover-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandInputPrimitive>) {
  return (
    <CommandInputPrimitive
      className={(state) =>
        cn(
          'w-full min-w-0 bg-transparent text-sm text-foreground outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CommandEmpty({ className, ...props }: React.ComponentProps<typeof CommandEmptyPrimitive>) {
  return (
    <CommandEmptyPrimitive
      className={(state) =>
        cn(
          'text-center text-sm data-empty:py-6',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CommandList({ className, ...props }: React.ComponentProps<typeof CommandListPrimitive>) {
  return (
    <CommandListPrimitive
      className={(state) =>
        cn(
          'max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto outline-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandGroupPrimitive>) {
  return (
    <CommandGroupPrimitive
      className={(state) =>
        cn(
          'overflow-hidden p-1 text-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CommandGroupLabel({
  className,
  ...props
}: React.ComponentProps<typeof CommandGroupLabelPrimitive>) {
  return (
    <CommandGroupLabelPrimitive
      className={(state) =>
        cn(
          'px-2 py-1.5 text-xs font-medium text-muted-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandItemPrimitive>) {
  return (
    <CommandItemPrimitive
      className={(state) =>
        cn(
          "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-tint-primary/10 data-highlighted:text-foreground data-pending:opacity-70 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CommandSeparator({
  className,
  ...props
}: React.ComponentProps<typeof CommandSeparatorPrimitive>) {
  return (
    <CommandSeparatorPrimitive
      className={(state) =>
        cn('-mx-1 h-px bg-border', typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function CommandShortcut({
  className,
  ...props
}: React.ComponentProps<typeof CommandShortcutPrimitive>) {
  return (
    <CommandShortcutPrimitive
      className={(state) =>
        cn(
          'ml-auto text-xs tracking-widest text-muted-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItems,
  CommandItemText,
  CommandList,
  CommandPage,
  CommandSeparator,
  CommandShortcut,
  CommandStatus,
  createCommandController,
}
