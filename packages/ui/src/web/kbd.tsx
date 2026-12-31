import { cn } from '../cn'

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

export { Kbd }
