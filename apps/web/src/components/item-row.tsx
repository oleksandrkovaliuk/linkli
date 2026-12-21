import type * as React from 'react'
import { cn } from '@linkly/ui/cn'
import { Favicon } from './favicon'

type ItemRowProps = {
  id: string
  url: string
  title: string
  meta: React.ReactNode
  time: string
  unread: boolean
  active: boolean
  selected: boolean
  onActivate: () => void
  onOpen: () => void
  onToggleSelect: () => void
  actions: React.ReactNode
}

export function ItemRow({
  id,
  url,
  title,
  meta,
  time,
  unread,
  active,
  selected,
  onActivate,
  onOpen,
  onToggleSelect,
  actions,
}: ItemRowProps) {
  return (
    <li
      id={`row-${id}`}
      data-active={active || undefined}
      data-selected={selected || undefined}
      onPointerMove={active ? undefined : onActivate}
      className={cn(
        'group/row relative flex h-14 items-center gap-3 rounded-[14px] pr-2 pl-3',
        'data-active:bg-secondary data-selected:bg-secondary',
        unread && 'tab-marker',
      )}
    >
      <button
        type="button"
        aria-label={selected ? `Deselect ${title}` : `Select ${title}`}
        aria-pressed={selected}
        onClick={onToggleSelect}
        // Hit area: the whole left gutter, full row height, up to the title.
        className="group/select relative -mr-3 -ml-3 flex shrink-0 cursor-pointer items-center self-stretch rounded-l-[14px] pr-3 pl-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <Favicon url={url} selected={selected} />
      </button>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        onClick={onOpen}
        onFocus={onActivate}
        className="min-w-0 flex-1 rounded-md"
      >
        <span
          className={cn(
            'block truncate text-[15px] leading-6',
            unread ? 'font-semibold' : 'text-muted-foreground',
          )}
        >
          {title}
        </span>
        <span className="text-faint block truncate text-[13px] leading-5">{meta}</span>
      </a>
      <div className="relative grid shrink-0 place-items-end">
        <span className="text-faint pointer-events-none col-start-1 row-start-1 pr-2 text-xs tabular-nums pointer-fine:group-has-focus-visible/row:opacity-0 pointer-fine:group-data-active/row:opacity-0">
          {time}
        </span>
        <div className="pointer-events-none col-start-1 row-start-1 opacity-0 pointer-coarse:hidden group-has-focus-visible/row:pointer-events-auto group-data-active/row:pointer-events-auto group-has-focus-visible/row:opacity-100 group-data-active/row:opacity-100">
          {actions}
        </div>
      </div>
    </li>
  )
}

export function DayHeading({ label }: { label: string }) {
  return (
    <li className="bg-card/85 sticky top-14 z-10 md:top-0 -mx-1 flex items-center gap-3 px-4 pt-5 pb-2 backdrop-blur-md first:pt-0">
      <span className="text-faint text-xs font-medium tracking-wide uppercase">{label}</span>
      <span className="bg-border h-px flex-1" />
    </li>
  )
}
