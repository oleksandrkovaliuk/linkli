import * as React from 'react'
import { cn } from '@linkly/ui/cn'
import { HoverCardTrigger, type HoverCardController } from '@linkly/ui/web/hover-card'
import { CheckMark, EmptyCheckbox, Favicon } from './favicon'

/** RowList counts on these to know where every row is. */
export const ROW_HEIGHT = 56
export const HEADING_HEIGHT = { first: 24, rest: 44 }

type ItemRowProps = {
  id: string
  url: string
  title: string
  meta: React.ReactNode
  time: string
  unread: boolean
  active: boolean
  selected?: boolean
  onActivate: () => void
  onOpen?: () => void
  /** Without it, the row can't be selected. */
  onToggleSelect?: () => void
  /** The checkbox was pressed with a mouse, which may go on into a drag. */
  onPaintSelect?: () => void
  actions?: React.ReactNode
  /** Shows the actions on a touch screen too, where a row otherwise has none. */
  hasTouchActions?: boolean
  /** Opens something here instead of the page at `url`. */
  opensDialog?: boolean
  /** Shown in place of the site's icon, 36px square. */
  thumbnail?: React.ReactNode
  /** The card that opens on hovering the link. */
  card?: { controller: HoverCardController<any>; payload: unknown }
}

export function ItemRow({
  id,
  url,
  title,
  meta,
  time,
  unread,
  active,
  selected = false,
  onActivate,
  onOpen,
  onToggleSelect,
  onPaintSelect,
  actions,
  hasTouchActions = false,
  opensDialog = false,
  thumbnail,
  card,
}: ItemRowProps) {
  const text = (
    <>
      <span
        className={cn(
          'block truncate text-[15px] leading-6',
          unread ? 'font-semibold' : 'text-muted-foreground',
        )}
      >
        {title}
      </span>
      <span className="text-faint block truncate text-[13px] leading-5">{meta}</span>
    </>
  )
  const link = {
    href: url,
    target: '_blank',
    rel: 'noreferrer',
    onClick: onOpen,
    onFocus: onActivate,
    className: 'min-w-0 flex-1 rounded-md outline-none',
  }
  return (
    <li
      id={`row-${id}`}
      data-row-id={id}
      data-active={active || undefined}
      data-selected={selected || undefined}
      onPointerMove={active ? undefined : onActivate}
      className={cn(
        'group/row relative flex h-14 shrink-0 items-center gap-3 rounded-[14px] pr-2 pl-3',
        // The row lights up for focus on its link, which has no ring of its own.
        'data-active:bg-secondary data-selected:bg-secondary has-focus-visible:bg-secondary',
        unread && 'tab-marker',
      )}
    >
      {onToggleSelect ? (
        <button
          type="button"
          aria-label={selected ? `Deselect ${title}` : `Select ${title}`}
          aria-pressed={selected}
          onPointerDown={(event) => {
            // Mouse and pen select on press so a drag can carry on down the list; touch keeps tap.
            if (event.pointerType === 'touch' || event.button !== 0) return
            event.preventDefault()
            onPaintSelect?.()
          }}
          // Keyboard (detail 0) and touch taps; a mouse press already toggled on pointerdown.
          onClick={(event) => {
            if (event.detail === 0 || (event.nativeEvent as PointerEvent).pointerType === 'touch')
              onToggleSelect()
          }}
          // Hit area: the whole left gutter, full row height, up to the title.
          className="group/select relative -mr-3 -ml-3 flex shrink-0 cursor-pointer items-center self-stretch rounded-l-[14px] pr-3 pl-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {thumbnail ? (
            // Takes the room of an icon, so titles line up with the other lists.
            <span className="relative -mx-0.5 size-9">
              <span
                className={cn(
                  'block transition-opacity duration-150',
                  selected
                    ? 'opacity-0'
                    : 'group-hover/select:opacity-0 group-focus-visible/select:opacity-0',
                )}
              >
                {thumbnail}
              </span>
              <span
                className={cn(
                  'absolute inset-0 grid place-items-center rounded-[10px] transition-opacity duration-150',
                  selected
                    ? 'bg-foreground'
                    : 'bg-card opacity-0 group-hover/select:opacity-100 group-focus-visible/select:opacity-100',
                )}
              >
                {selected ? <CheckMark /> : <EmptyCheckbox />}
              </span>
            </span>
          ) : (
            <Favicon url={url} selected={selected} />
          )}
        </button>
      ) : thumbnail ? (
        <span className="-mx-0.5 shrink-0">{thumbnail}</span>
      ) : (
        <Favicon url={url} />
      )}
      {opensDialog ? (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpen}
          onFocus={onActivate}
          className="min-w-0 flex-1 cursor-pointer self-stretch rounded-md text-left outline-none"
        >
          {text}
        </button>
      ) : card ? (
        <HoverCardTrigger {...card} {...link}>
          {text}
        </HoverCardTrigger>
      ) : (
        <a {...link}>{text}</a>
      )}
      <div className="relative grid shrink-0 items-center justify-items-end">
        <span
          className={cn(
            'text-faint pointer-events-none col-start-1 row-start-1 pr-2 text-xs tabular-nums',
            !!actions &&
              'pointer-fine:group-has-focus-visible/row:opacity-0 pointer-fine:group-data-active/row:opacity-0',
          )}
        >
          {time}
        </span>
        <div
          className={cn(
            'pointer-events-none col-start-1 row-start-1 opacity-0 group-has-focus-visible/row:pointer-events-auto group-data-active/row:pointer-events-auto group-has-focus-visible/row:opacity-100 group-data-active/row:opacity-100',
            hasTouchActions
              ? 'pointer-coarse:pointer-events-auto pointer-coarse:col-start-2 pointer-coarse:opacity-100'
              : 'pointer-coarse:hidden',
          )}
        >
          {actions}
        </div>
      </div>
    </li>
  )
}

export function DayHeading({ label, first }: { label: string; first: boolean }) {
  const ref = React.useRef<HTMLLIElement>(null)
  const [covers, setCovers] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current!
    // A later heading slides over the one stuck before it, so it needs its backdrop that much sooner.
    const edge = (parseFloat(getComputedStyle(el).top) || 0) + (first ? 1 : HEADING_HEIGHT.rest)
    const watch = new IntersectionObserver(
      ([entry]) => setCovers(entry!.boundingClientRect.top < edge),
      // Everything below the screen counts as in sight, or a jump from there to the top goes unnoticed.
      { rootMargin: `${-edge}px 0px 99999px`, threshold: 1 },
    )
    watch.observe(el)
    return () => watch.disconnect()
  }, [first])

  return (
    <li
      ref={ref}
      style={{ height: first ? HEADING_HEIGHT.first : HEADING_HEIGHT.rest }}
      className="sticky top-[env(safe-area-inset-top)] z-10 flex shrink-0 items-end px-3 pb-2"
    >
      {/* Fades out below, so rows slide under it without an edge. Off while nothing is under it. */}
      <span
        aria-hidden="true"
        className={cn(
          'bg-card/90 pointer-events-none absolute -inset-x-3 top-0 -bottom-2.5 mask-b-from-60% mask-b-to-100% backdrop-blur-md transition-opacity duration-150',
          !covers && 'opacity-0',
        )}
      />
      <span className="text-faint relative text-xs font-medium">{label}</span>
    </li>
  )
}
