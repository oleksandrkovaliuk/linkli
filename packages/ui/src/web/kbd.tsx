import { cn } from '../cn'

const apple = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.userAgent)

const modifierKeys = apple
  ? { mod: '⌘', shift: '⇧', alt: '⌥' }
  : { mod: 'Ctrl', shift: 'Shift', alt: 'Alt' }

function Kbd({ className, ...props }: React.ComponentProps<'kbd'>) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "kbd-surface pointer-events-none inline-flex h-[1.75em] min-w-[1.75em] w-fit items-center justify-center gap-[0.2em] px-[0.4em] pt-px font-sans text-[11px] leading-none font-medium select-none [font-size-adjust:0.49] [&_svg:not([class*='size-'])]:size-3",
        className,
      )}
      {...props}
    />
  )
}

function KbdGroup({ className, ...props }: React.ComponentProps<'kbd'>) {
  return (
    <kbd
      data-slot="kbd-group"
      className={cn('inline-flex items-center gap-1', className)}
      {...props}
    />
  )
}

export { Kbd, KbdGroup, apple as isApplePlatform, modifierKeys }
