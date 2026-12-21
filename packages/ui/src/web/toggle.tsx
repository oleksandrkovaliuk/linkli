import type * as React from 'react'
import { createToggleController, Toggle as TogglePrimitive, ToggleIcon } from '@ui-sdk/react/toggle'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../cn'

const toggleVariants = cva(
  "group/toggle inline-flex items-center justify-center gap-1 rounded-lg text-sm font-medium whitespace-nowrap transition-[color,background-color] hover:bg-tint-primary/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-pressed:bg-tint-primary/14 data-[state=on]:bg-muted [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-transparent',
        outline: 'border border-border bg-transparent hover:bg-tint-primary/10',
        segmented:
          'border border-border bg-transparent text-foreground hover:border-foreground/25 hover:bg-tint-primary/10 aria-pressed:border-primary',
      },
      size: {
        default:
          'h-8 min-w-8 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        sm: "h-7 min-w-7 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-9 min-w-9 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
      },
    },
    compoundVariants: [{ variant: 'segmented', className: 'h-8.5 rounded-md px-2.5 text-copy-13' }],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Toggle({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: React.ComponentProps<typeof TogglePrimitive> & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-variant={variant}
      data-size={size}
      className={(state) =>
        cn(
          'data-orientation:shrink-0 data-orientation:focus-visible:z-10 group-data-[spacing=0]/toggle-group:rounded-none group-data-[spacing=0]/toggle-group:px-2 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pr-1.5 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:pl-1.5 group-data-[spacing=0]/toggle-group:data-[orientation=horizontal]:first:rounded-l-lg group-data-[spacing=0]/toggle-group:data-[orientation=vertical]:first:rounded-t-lg group-data-[spacing=0]/toggle-group:data-[orientation=horizontal]:last:rounded-r-lg group-data-[spacing=0]/toggle-group:data-[orientation=vertical]:last:rounded-b-lg group-data-[spacing=0]/toggle-group:data-[orientation=horizontal]:data-[variant=outline]:border-l-0 group-data-[spacing=0]/toggle-group:data-[orientation=vertical]:data-[variant=outline]:border-t-0 group-data-[spacing=0]/toggle-group:data-[orientation=horizontal]:data-[variant=outline]:first:border-l group-data-[spacing=0]/toggle-group:data-[orientation=vertical]:data-[variant=outline]:first:border-t',
          toggleVariants({ variant, size }),
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { createToggleController, Toggle, ToggleIcon, toggleVariants }
