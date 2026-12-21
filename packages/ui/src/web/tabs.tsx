import type * as React from 'react'
import {
  createTabsController,
  Tabs as TabsRoot,
  TabsIndicator as TabsIndicatorPrimitive,
  TabsList as TabsListPrimitive,
  TabsPanel as TabsPanelPrimitive,
  TabsTab as TabsTabPrimitive,
  TabsTabIcon,
} from '@ui-sdk/react/tabs'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../cn'

function Tabs({
  className,
  orientation = 'horizontal',
  ...props
}: React.ComponentProps<typeof TabsRoot>) {
  return (
    <TabsRoot
      orientation={orientation}
      className={(state) =>
        cn(
          'group/tabs flex gap-2 data-[orientation=horizontal]:flex-col',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

const tabsListVariants = cva(
  'group/tabs-list relative isolate inline-flex w-fit items-center justify-center gap-0.5 rounded-lg p-[2px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-8.5 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'border border-foreground/15',
        line: 'gap-1 bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function TabsList({
  className,
  children,
  variant = 'default',
  ...props
}: React.ComponentProps<typeof TabsListPrimitive> & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsListPrimitive
      data-variant={variant}
      className={(state) =>
        cn(
          tabsListVariants({ variant }),
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      {(state) => (
        <>
          {typeof children === 'function' ? children(state) : children}
          <TabsIndicator />
        </>
      )}
    </TabsListPrimitive>
  )
}

function TabsTab({ className, ...props }: React.ComponentProps<typeof TabsTabPrimitive>) {
  return (
    <TabsTabPrimitive
      className={(state) =>
        cn(
          "relative inline-flex max-sm:hit-area-y-2 h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-3 py-0.5 text-copy-13 whitespace-nowrap text-muted-foreground transition-[color,background-color,border-color,box-shadow] group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          'data-selected:text-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function TabsPanel({ className, ...props }: React.ComponentProps<typeof TabsPanelPrimitive>) {
  return (
    <TabsPanelPrimitive
      className={(state) =>
        cn(
          'flex-1 text-sm outline-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function TabsIndicator() {
  return (
    <TabsIndicatorPrimitive className="pointer-events-none absolute top-0 left-0 -z-1 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) translate-y-(--active-tab-top) transition-[translate,width,height] duration-200 ease-(--ease-out-quart) not-data-visible:invisible group-data-[variant=default]/tabs-list:rounded-md group-data-[variant=default]/tabs-list:bg-foreground/8 after:absolute after:bg-foreground group-data-[variant=default]/tabs-list:after:hidden group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:-bottom-1.25 group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 motion-reduce:transition-none data-[activation-direction=none]:transition-none" />
  )
}

export { createTabsController, Tabs, TabsList, tabsListVariants, TabsPanel, TabsTab, TabsTabIcon }
