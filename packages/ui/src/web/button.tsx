import * as React from 'react'
import { Button as ButtonPrimitive } from '@ui-sdk/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../cn'

const buttonVariants = cva(
  [
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none data-disabled:not-aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed disabled:not-aria-busy:opacity-50 data-disabled:not-aria-busy:opacity-50 disabled:delay-300 data-disabled:delay-300',
  ],
  {
    variants: {
      layout: {
        true: "group/button relative inline-flex shrink-0 items-center justify-center rounded-full border border-transparent text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,scale,opacity] duration-160 ease-out select-none active:not-aria-[haspopup]:scale-98 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        false: '',
      },
      variant: {
        default: 'face-primary-fill [--face-fg:var(--primary-foreground)]',
        outline:
          'border-border bg-transparent hover:border-foreground/25 hover:bg-tint-primary/10 hover:text-foreground aria-expanded:border-foreground/25 aria-expanded:bg-tint-primary/10 aria-expanded:text-foreground',
        'outline-destructive':
          'border-border bg-transparent text-destructive hover:border-destructive/40 hover:bg-destructive/10 aria-expanded:border-destructive/40 aria-expanded:bg-destructive/10 dark:hover:bg-destructive/20 dark:aria-expanded:bg-destructive/20',
        secondary: 'face-card',
        ghost:
          'hover:bg-tint-primary/10 hover:text-foreground aria-expanded:bg-tint-primary/10 aria-expanded:text-foreground',
        destructive:
          'bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 dark:bg-destructive/20 dark:hover:bg-destructive/30',
        link: 'link-line text-muted-foreground transition-colors hover:text-foreground',
        danger: 'face-destructive-solid font-semibold [--face-fg:white]',
        line: 'bg-secondary dark:bg-white/7 text-foreground hover:bg-tint-primary/10',
        quiet:
          'text-muted-foreground hover:bg-tint-primary/10 hover:text-foreground bg-transparent',
        pill: 'bg-secondary dark:bg-white/7 text-foreground hover:bg-tint-primary/10',
        'pill-danger': 'bg-destructive/10 text-destructive hover:bg-destructive/20',
        clear: '',
      },
      size: {
        default:
          'h-9 gap-1.5 px-4 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 max-sm:hit-area-y-1.5',
        xs: "max-sm:hit-area-y-2.5 h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "max-sm:hit-area-y-2 h-8 gap-1 px-3 text-[13px] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-11 gap-2 px-5 text-[15px] has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4',
        icon: 'size-9 max-sm:hit-area-1',
        'icon-xs':
          "max-sm:hit-area-2.5 size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8 in-data-[slot=button-group]:rounded-lg max-sm:hit-area-2',
        'icon-lg': 'size-11',
        xl: 'h-11 gap-2 px-5 text-[15px]',
        compact: 'h-8.5 gap-1.5 rounded-lg px-3 text-copy-13 font-semibold max-sm:hit-area-y-1.25',
        inline: 'h-auto rounded-sm p-0 align-baseline hit-area-y-0.5',
      },
    },
    compoundVariants: [
      {
        variant: ['pill', 'pill-danger'],
        className:
          'h-8.5 gap-1.5 rounded-lg px-3 text-copy-13 font-semibold max-sm:hit-area-y-1.25',
      },
    ],
    defaultVariants: {
      layout: true,
      variant: 'default',
      size: 'default',
    },
  },
)

type Button = React.ComponentProps<typeof ButtonPrimitive> &
  VariantProps<typeof buttonVariants> & {
    /** Keeps the button's size and label, overlays a spinner after a short delay. */
    loading?: boolean
  }

function Button({
  className,
  variant = 'default',
  size = 'default',
  loading,
  disabled,
  children,
  ...props
}: Button) {
  const variantProps =
    variant === 'clear' ? { layout: false, variant, size: null } : { variant, size }

  return (
    <ButtonPrimitive
      data-slot="button"
      disabled={disabled || loading}
      focusableWhenDisabled={loading === undefined ? undefined : true}
      aria-busy={loading || undefined}
      data-loading={loading || undefined}
      className={(state) =>
        cn(
          buttonVariants(variantProps),
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    >
      {loading === undefined || typeof children === 'function' ? (
        children
      ) : (
        <>
          <span className="inline-flex items-center gap-[inherit] transition-opacity duration-150 group-data-loading/button:opacity-0 group-data-loading/button:delay-150">
            {children}
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-150 group-data-loading/button:opacity-100 group-data-loading/button:delay-150"
          >
            <svg viewBox="0 0 16 16" className="size-4 animate-spin [animation-duration:.6s]">
              <circle
                cx="8"
                cy="8"
                r="6"
                fill="none"
                stroke="currentColor"
                strokeOpacity=".25"
                strokeWidth="2"
              />
              <path
                d="M14 8a6 6 0 0 0-6-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </>
      )}
    </ButtonPrimitive>
  )
}

const textLink = buttonVariants({ layout: false, variant: 'link', size: 'inline' })

export { Button, buttonVariants, textLink }
