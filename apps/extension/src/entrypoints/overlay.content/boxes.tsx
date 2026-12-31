import * as React from 'react'
import { cn } from '@linkly/ui/cn'

/** An empty collection: press it and type its name where the name goes. */
export function NewBox({
  name,
  busy,
  onName,
}: {
  name: string | null
  busy: boolean
  onName: (name: string | null) => void
}) {
  const tile = (
    <span className="border-foreground/15 text-muted-foreground group-hover:border-foreground/30 group-hover:text-foreground grid aspect-[4/3] place-items-center rounded-[9px] border border-dashed transition-colors">
      <svg
        viewBox="0 0 16 16"
        className={cn('size-4', busy && 'motion-safe:animate-pulse')}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M8 3v10M3 8h10" />
      </svg>
    </span>
  )
  if (name === null)
    return (
      <button
        type="button"
        data-toss
        aria-keyshortcuts="n"
        data-own-enter="true"
        onClick={() => onName('')}
        className="group hover:bg-secondary flex flex-col gap-1.5 rounded-[14px] p-1.5 text-left transition-[scale] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[.97]"
      >
        {tile}
        <span className="text-muted-foreground group-hover:text-foreground truncate px-0.5 text-[12px] leading-4 font-medium transition-colors">
          New folder
        </span>
      </button>
    )
  return (
    <label
      data-toss
      className="raised flex cursor-text flex-col gap-1.5 rounded-[14px] p-1.5 shadow-[0_0_0_2px_var(--foreground)]!"
    >
      {tile}
      <input
        autoFocus
        aria-label="Folder name"
        placeholder="Stick's picks"
        value={name}
        readOnly={busy}
        maxLength={60}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onName(event.target.value)}
        onBlur={() => {
          if (!name.trim()) onName(null)
        }}
        className="placeholder:text-faint h-4 w-full min-w-0 bg-transparent px-0.5 text-[12px] leading-4 font-medium outline-none"
      />
    </label>
  )
}

/** A collection drawn like the app's cards: a 2×2 tile preview over its name. */
export function CollectionBox({
  name,
  hosts,
  readLater,
  selected,
  hint,
  onSelect,
}: {
  name: string
  hosts: string[]
  readLater: boolean
  selected: boolean
  hint?: string
  onSelect: () => void
}) {
  const box = React.useRef<HTMLButtonElement>(null)
  // A collection just made, or picked with the keys, may sit below the fold.
  React.useEffect(() => {
    if (selected) box.current?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  return (
    <button
      ref={box}
      type="button"
      data-toss
      role="radio"
      aria-checked={selected}
      aria-keyshortcuts={hint}
      data-own-enter="true"
      onClick={onSelect}
      className={cn(
        'group relative flex flex-col gap-1.5 rounded-[14px] p-1.5 text-left transition-[scale] duration-150 active:scale-[.97]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        selected ? 'raised shadow-[0_0_0_2px_var(--foreground)]!' : 'hover:bg-secondary',
      )}
    >
      <span className="sunken grid aspect-[4/3] grid-cols-2 gap-1 rounded-[9px] p-1">
        {readLater ? (
          <span className="col-span-2 row-span-2 grid place-items-center">
            <svg
              viewBox="0 0 24 24"
              className="text-muted-foreground size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z" />
            </svg>
          </span>
        ) : (
          Array.from({ length: 4 }, (_, i) => hosts[i]).map((host, i) =>
            host ? (
              <span
                key={i}
                className="bg-card text-muted-foreground grid place-items-center rounded-[5px] text-[10px] font-semibold"
              >
                {host.charAt(0).toUpperCase()}
              </span>
            ) : (
              <span key={i} className="border-foreground/10 rounded-[5px] border border-dashed" />
            ),
          )
        )}
      </span>
      <span className="truncate px-0.5 text-[12px] leading-4 font-medium">{name}</span>
      {selected ? (
        <span className="bg-foreground text-background absolute top-0.5 right-0.5 grid size-4.5 place-items-center rounded-full">
          <svg
            viewBox="0 0 16 16"
            className="size-2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
        </span>
      ) : null}
    </button>
  )
}
