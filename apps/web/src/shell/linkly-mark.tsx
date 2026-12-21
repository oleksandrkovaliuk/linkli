import { cn } from '@linkly/ui/cn'

/**
 * Linkly's mark: an "l" drawn as the ink tab that marks unread rows, with a dot
 * for the one new thing waiting. Reads as "l." at 16px and as a tab + badge large.
 */
export function LinklyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-6', className)}>
      <rect width="32" height="32" rx="9.5" className="fill-foreground" />
      <rect x="10" y="7.5" width="4.75" height="17" rx="2.375" className="fill-background" />
      <circle cx="20.75" cy="22.125" r="2.375" className="fill-background" />
    </svg>
  )
}
