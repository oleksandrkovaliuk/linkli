import * as React from 'react'
import { cn } from '../cn'
import { sit, type PerchMood } from './sit'

export type { PerchMood }

/** Its size in px, and how far down that the seat is: put the edge there. */
export const PERCH = { size: 48, seat: 28 }
/** Half of it is over someone else's page: a rim in the card's colour keeps it in sight there. */
export const RIM =
  'text-foreground overflow-visible select-none [--stick-eye:var(--card)] [filter:drop-shadow(1px_0_var(--card))_drop-shadow(-1px_0_var(--card))_drop-shadow(0_-1px_var(--card))_drop-shadow(0_1px_var(--card))]'

/** Stick sitting on an edge with its legs over it: swings them, looks about, watches the cursor. */
export function StickPerch({ mood, className }: { mood: PerchMood; className?: string }) {
  const ref = React.useRef<SVGSVGElement>(null)
  const sitter = React.useRef<ReturnType<typeof sit>>(null)

  React.useEffect(() => {
    const made = sit(ref.current!)
    sitter.current = made
    return () => made.destroy()
  }, [])
  React.useEffect(() => sitter.current?.feel(mood), [mood])

  return (
    <svg
      ref={ref}
      viewBox="0 0 120 120"
      aria-hidden="true"
      style={{ width: PERCH.size, height: PERCH.size }}
      className={cn(RIM, className)}
    />
  )
}
