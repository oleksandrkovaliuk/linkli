import * as React from 'react'
import { useHotkeys } from './hotkeys'

type ListActions<T> = {
  onOpen: (item: T) => void
  onToggleRead?: (items: T[]) => void
  onSave?: (item: T) => void
  onSnooze?: (item: T) => void
  onRemove?: (items: T[]) => void
  onWatch?: (item: T) => void
}

export function useListKeys<T extends { _id: string }>(items: T[], actions: ListActions<T>) {
  const [activeId, setActiveId] = React.useState<string | null>(null)
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(() => new Set())
  const index = items.findIndex((item) => item._id === activeId)
  const active = index >= 0 ? items[index] : undefined
  const targets =
    selected.size > 0 ? items.filter((item) => selected.has(item._id)) : active ? [active] : []

  function move(delta: number) {
    if (items.length === 0) return
    const next = items[Math.max(0, Math.min(items.length - 1, (index < 0 ? -1 : index) + delta))]
    if (!next) return
    setActiveId(next._id)
    document.getElementById(`row-${next._id}`)?.scrollIntoView({ block: 'nearest' })
  }

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const clear = () => setSelected(new Set())

  useHotkeys({
    j: () => move(1),
    ArrowDown: () => move(1),
    k: () => move(-1),
    ArrowUp: () => move(-1),
    Enter: () => active && actions.onOpen(active),
    o: () => active && actions.onOpen(active),
    x: () => active && toggle(active._id),
    Escape: clear,
    e: () => {
      if (targets.length === 0 || !actions.onToggleRead) return
      actions.onToggleRead(targets)
      clear()
    },
    s: () => active && actions.onSave?.(active),
    b: () => active && actions.onSnooze?.(active),
    w: () => active && actions.onWatch?.(active),
    '#': () => {
      if (targets.length === 0 || !actions.onRemove) return
      actions.onRemove(targets)
      clear()
    },
  })

  return { activeId, setActiveId, selected, toggle, clear, targets }
}
