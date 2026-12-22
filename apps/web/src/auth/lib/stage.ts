import { inkLines, type Room, type Shelf, type Stage } from '@/stilts'

/** Reads the sign-in page as a place to stand on: the headline, the form's fields and the bottom edge. */
export function readStage(main: HTMLElement, size: number): Stage {
  const origin = main.getBoundingClientRect()
  const half = size * 0.34
  const card = main.querySelector<HTMLElement>('[data-stage=card]')!.getBoundingClientRect()
  const pane = main.querySelector<HTMLElement>('[data-stage=pane]')!
  const wide = pane.offsetWidth > 0
  const shelf = (id: string, y: number, left: number, right: number): Shelf => {
    const middle = (left + right) / 2
    return {
      id,
      y: y - origin.top,
      x0: Math.min(left + half, middle) - origin.left,
      x1: Math.max(right - half, middle) - origin.left,
    }
  }
  const room = (x0: number, y0: number, x1: number, y1: number): Room => ({
    x0: x0 - origin.left,
    y0: y0 - origin.top,
    x1: x1 - origin.left,
    y1: y1 - origin.top,
  })

  const form: Shelf[] = []
  for (const el of main.querySelectorAll<HTMLElement>('[data-stage=card] :is(h2, input, button)')) {
    if (el.tagName === 'H2') {
      const line = inkLines(el)[0]
      if (line) form.push(shelf('form-title', line.top, line.left, line.right))
      continue
    }
    const r = el.getBoundingClientRect()
    if (r.width > 200 && r.height > 30)
      form.push(shelf(`form-${form.length}`, r.top, r.left, r.right))
  }
  form.sort((a, b) => b.y - a.y)

  if (!wide) {
    const low = Math.max(
      0,
      ...[...main.querySelectorAll('[data-stage=card] :is(input, button)')].map(
        (el) => el.getBoundingClientRect().bottom,
      ),
    )
    const gap = card.bottom - size * 0.9 - low
    return {
      width: origin.width,
      floor: shelf('floor', card.bottom, card.left + 8, card.right - 8),
      form,
      rooms: gap > 60 ? [room(card.left + 30, low + 34, card.right - 30, card.bottom - size)] : [],
    }
  }

  const title = inkLines(pane.querySelector('h1')!)
  const text = [...title, ...inkLines(pane.querySelector('p')!)]
  const edge = Math.max(...text.map((l) => l.right))
  const top = title[0]!
  const rooms = [
    room(
      origin.left + 60,
      Math.max(origin.top + 110, top.top - size * 3.4),
      Math.max(edge, top.right) - 20,
      top.top - size * 1.05,
    ),
  ]
  if (card.left - edge > size * 1.6)
    rooms.push(
      room(edge + size * 0.7, origin.top + 110, card.left - size * 0.5, card.bottom - size * 1.3),
    )
  return {
    width: origin.width,
    floor: shelf('floor', card.bottom, edge + 12, card.right - 28),
    headline: shelf('headline', top.top, top.left, top.right),
    form,
    rooms,
  }
}
