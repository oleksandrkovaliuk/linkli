import * as React from 'react'
import { defaultRangeExtractor, useWindowVirtualizer } from '@tanstack/react-virtual'
import type { ListKeys } from '@/lib/list-keys'
import { DayHeading, HEADING_HEIGHT, ROW_HEIGHT } from './item-row'

type Entry<T> = { heading: string } | { item: T }

/**
 * The rows of a list, of which only those near the screen are in the page. They stay in the normal
 * flow, with empty space standing in for the rest, so that day headings can stick.
 */
export function RowList<T extends { _id: string }>({
  groups,
  list,
  children,
}: {
  /** A group without a label has no heading. */
  groups: Array<{ label?: string; items: T[] }>
  list: ListKeys
  children: (item: T) => React.ReactNode
}) {
  // The virtualizer is one object that changes inside, which the compiler would take for unchanged.
  'use no memo'
  const ref = React.useRef<HTMLUListElement>(null)
  const [top, setTop] = React.useState(0)
  const entries = groups.flatMap<Entry<T>>(({ label, items }) => [
    ...(label ? [{ heading: label }] : []),
    ...items.map((item) => ({ item })),
  ])
  const indexOf = (id: string | null) => entries.findIndex((e) => 'item' in e && e.item._id === id)
  const active = indexOf(list.activeId)

  const rows = useWindowVirtualizer({
    count: entries.length,
    estimateSize: (i) => {
      if ('item' in entries[i]!) return ROW_HEIGHT
      return i === 0 ? HEADING_HEIGHT.first : HEADING_HEIGHT.rest
    },
    getItemKey: (i) => {
      const entry = entries[i]!
      return 'item' in entry ? entry.item._id : `day-${entry.heading}`
    },
    overscan: 8,
    scrollMargin: top,
    // Clear of the stuck heading above and the toolbar or dock below.
    scrollPaddingStart: 48,
    scrollPaddingEnd: 88,
    rangeExtractor: (range) => {
      const shown = new Set(defaultRangeExtractor(range))
      // The day being read stays stuck to the top; the row in use keeps its focus and its menu.
      let day = range.startIndex
      while (day >= 0 && !('heading' in entries[day]!)) day--
      if (day >= 0) shown.add(day)
      if (active >= 0) shown.add(active)
      return [...shown].sort((a, b) => a - b)
    },
  })

  React.useLayoutEffect(() => {
    const measure = () => {
      if (ref.current) setTop(Math.round(ref.current.getBoundingClientRect().top + scrollY))
    }
    measure()
    // The header above wraps with the width, and its words can change.
    const watch = new ResizeObserver(measure)
    watch.observe(document.body)
    const header = document.querySelector('main header')
    if (header) watch.observe(header)
    return () => watch.disconnect()
  }, [])

  // A new order means new places.
  const order = entries.map((e) => ('item' in e ? e.item._id : e.heading)).join()
  React.useLayoutEffect(() => rows.measure(), [rows, order])

  React.useEffect(() => {
    list.reveal.current = (id) => {
      // The first row brings the page's title back with it.
      if (id === groups[0]?.items[0]?._id) window.scrollTo(0, 0)
      else rows.scrollToIndex(indexOf(id), { align: 'auto' })
    }
  })

  let end = top
  const shown = rows.getVirtualItems().map((row) => {
    const gap = row.start - end
    end = row.end
    const entry = entries[row.index]!
    return (
      <React.Fragment key={row.key}>
        {gap > 0 ? <li aria-hidden="true" style={{ height: gap }} /> : null}
        {'item' in entry ? (
          children(entry.item)
        ) : (
          <DayHeading label={entry.heading} first={row.index === 0} />
        )}
      </React.Fragment>
    )
  })

  return (
    <ul
      ref={ref}
      className="-mx-2 flex flex-col [overflow-anchor:none]"
      style={{ paddingBottom: Math.max(0, top + rows.getTotalSize() - end) }}
      onPointerLeave={() => list.setActiveId(null)}
    >
      {shown}
    </ul>
  )
}
