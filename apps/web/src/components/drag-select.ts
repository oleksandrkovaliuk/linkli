/**
 * Press a row's checkbox and drag across others to set them all the same way, like
 * selecting cells in a spreadsheet: drag back toward the start and rows let go again.
 * Works on the list's order, not the DOM, which holds only the rows near the screen.
 */
export function paintSelection(
  anchor: string,
  order: string[],
  before: ReadonlySet<string>,
  select: (next: ReadonlySet<string>) => void,
) {
  const value = !before.has(anchor)
  const from = order.indexOf(anchor)
  let last = -1

  // Rows between the anchor and the pointer take the drag's value (so a fast drag skips none);
  // rows outside it, like ones dragged back over, return to how they were at press.
  const extend = (to: number) => {
    if (to < 0 || to === last) return
    last = to
    const next = new Set(before)
    for (const id of order.slice(Math.min(from, to), Math.max(from, to) + 1)) {
      if (value) next.add(id)
      else next.delete(id)
    }
    select(next)
  }
  const track = (event: PointerEvent) => {
    const el = document.elementFromPoint(event.clientX, event.clientY)
    const id = el?.closest<HTMLElement>('[data-row-id]')?.dataset.rowId
    if (id) extend(order.indexOf(id))
  }
  const end = (event: PointerEvent) => {
    track(event)
    window.removeEventListener('pointermove', track)
    window.removeEventListener('pointerup', end)
    window.removeEventListener('pointercancel', end)
  }
  extend(from)
  window.addEventListener('pointermove', track)
  window.addEventListener('pointerup', end)
  window.addEventListener('pointercancel', end)
}
