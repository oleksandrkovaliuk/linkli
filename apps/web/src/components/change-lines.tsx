import type { Doc } from '@linkly/backend/data-model'
import { cn } from '@linkly/ui/cn'

type Change = NonNullable<Doc<'posts'>['change']>

const SHOWN = 4

/** The line that says most about a change: what is there now, or else what is gone. */
export function headline({ added, removed }: Change): string {
  return added[0] ? `+ ${added[0]}` : `− ${removed[0] ?? ''}`
}

export function ChangeLines({ change }: { change: Change }) {
  const { added, removed, more } = change
  const left = more + Math.max(0, added.length - SHOWN) + Math.max(0, removed.length - SHOWN)
  return (
    <div className="flex flex-col gap-1 text-[13px] leading-snug">
      {removed.slice(0, SHOWN).map((text) => (
        <Line key={text} sign="−" label="Removed" text={text} className="text-muted-foreground" />
      ))}
      {added.slice(0, SHOWN).map((text) => (
        <Line key={text} sign="+" label="Added" text={text} className="bg-secondary font-medium" />
      ))}
      {left > 0 ? (
        <p className="text-faint px-2">
          and {left} more {left === 1 ? 'line' : 'lines'}
        </p>
      ) : null}
    </div>
  )
}

function Line({
  sign,
  label,
  text,
  className,
}: {
  sign: string
  label: string
  text: string
  className: string
}) {
  return (
    <p className={cn('flex gap-1.5 rounded-md px-2 py-1', className)}>
      <span aria-hidden="true">{sign}</span>
      <span className="sr-only">{label}: </span>
      <span className="line-clamp-3 min-w-0 break-words">{text}</span>
    </p>
  )
}
