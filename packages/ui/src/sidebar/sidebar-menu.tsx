import * as React from 'react'
import { mergeProps, renderElement, type RenderProp } from '@ui-sdk/react/primitive'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../cn'
import { SkeletonBlock } from '../web/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '../web/tooltip'
import { useSidebar } from './sidebar-provider'

export function SidebarMenu({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn('flex w-full min-w-0 flex-col gap-0', className)}
      {...props}
    />
  )
}

export function SidebarMenuItem({ className, ...props }: React.ComponentProps<'li'>) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn('group/menu-item relative', className)}
      {...props}
    />
  )
}

const sidebarMenuButtonVariants = cva(
  'peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm transition-colors group-has-data-[sidebar=menu-action]/menu-item:pr-8 hover:bg-tint-primary/10 hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:bg-tint-primary/14 active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:hover:bg-tint-primary/10 data-open:hover:text-sidebar-accent-foreground data-active:bg-tint-primary/14 data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&>span]:whitespace-nowrap [&>span]:transition-reveal group-data-[collapsible=icon]:[&>span]:opacity-0',
  {
    variants: {
      variant: {
        default: 'hover:bg-tint-primary/10 hover:text-sidebar-accent-foreground',
        outline:
          'bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-tint-primary/10 hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]',
      },
      size: {
        default: 'h-8 text-sm',
        sm: 'h-7 text-xs',
        lg: 'h-12 text-sm',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

type SidebarMenuButton = React.ComponentProps<'button'> &
  VariantProps<typeof sidebarMenuButtonVariants> & {
    render?: RenderProp
    isActive?: boolean
    tooltip?: string | React.ComponentProps<typeof TooltipContent>
  }

export function SidebarMenuButton({
  render,
  isActive = false,
  variant = 'default',
  size = 'default',
  tooltip,
  className,
  ...props
}: SidebarMenuButton) {
  const { isMobile, state } = useSidebar()

  const tooltipProps = typeof tooltip === 'string' ? { children: tooltip } : tooltip

  const button = renderElement(
    'button',
    mergeProps(
      {
        className: cn(sidebarMenuButtonVariants({ variant, size }), className),
        'data-slot': 'sidebar-menu-button',
        'data-sidebar': 'menu-button',
        'data-size': size,
        'data-active': isActive ? '' : undefined,
      },
      props,
    ),
    tooltip ? <TooltipTrigger render={render} /> : render,
  )

  if (!tooltip) {
    return button
  }

  return (
    <Tooltip disabled={state !== 'collapsed' || isMobile}>
      {button}
      <TooltipContent side="right" align="center" {...tooltipProps} />
    </Tooltip>
  )
}

type SidebarMenuAction = React.ComponentProps<'button'> & {
  render?: RenderProp
  showOnHover?: boolean
}

export function SidebarMenuAction({
  className,
  render,
  showOnHover = false,
  ...props
}: SidebarMenuAction) {
  return renderElement(
    'button',
    mergeProps(
      {
        className: cn(
          'absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground transition-transform group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 after:absolute after:-inset-2 hover:bg-tint-primary/10 hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0',
          showOnHover &&
            'group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0',
          className,
        ),
        'data-slot': 'sidebar-menu-action',
        'data-sidebar': 'menu-action',
      },
      props,
    ),
    render,
  )
}

export function SidebarMenuBadge({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      className={cn(
        'pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium text-sidebar-foreground tabular-nums transition-reveal select-none group-data-[collapsible=icon]:opacity-0 peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 peer-data-active/menu-button:text-sidebar-accent-foreground',
        className,
      )}
      {...props}
    />
  )
}

type SidebarMenuSkeleton = React.ComponentProps<'div'> & {
  showIcon?: boolean
}

export function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: SidebarMenuSkeleton) {
  const [width] = React.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`
  })

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn('flex h-8 items-center gap-2 rounded-md px-2', className)}
      {...props}
    >
      {showIcon && (
        <SkeletonBlock className="size-4 rounded-md" data-sidebar="menu-skeleton-icon" />
      )}
      <SkeletonBlock
        className="h-4 max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={
          {
            '--skeleton-width': width,
          } as React.CSSProperties
        }
      />
    </div>
  )
}

export function SidebarMenuSub({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={cn(
        'mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden',
        className,
      )}
      {...props}
    />
  )
}

export function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<'li'>) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn('group/menu-sub-item relative', className)}
      {...props}
    />
  )
}

type SidebarMenuSubButton = React.ComponentProps<'a'> & {
  render?: RenderProp
  size?: 'sm' | 'md'
  isActive?: boolean
}

export function SidebarMenuSubButton({
  render,
  size = 'md',
  isActive = false,
  className,
  ...props
}: SidebarMenuSubButton) {
  return renderElement(
    'a',
    mergeProps(
      {
        className: cn(
          'flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground group-data-[collapsible=icon]:hidden hover:bg-tint-primary/10 hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:bg-tint-primary/14 active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs data-active:bg-tint-primary/14 data-active:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground',
          className,
        ),
        'data-slot': 'sidebar-menu-sub-button',
        'data-sidebar': 'menu-sub-button',
        'data-size': size,
        'data-active': isActive ? '' : undefined,
      },
      props,
    ),
    render,
  )
}
