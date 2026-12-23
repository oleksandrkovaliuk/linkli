import * as React from 'react'
import { cn } from '../cn'
import { PERCH, RIM } from './perch'
import { clamp, rand, smooth, Stilts } from './rig'

type Point = [number, number]
/** One landing: where its feet come down, and everything that goes flying when they do. */
interface Stop {
  at: Point
  pieces: HTMLElement[]
}

const SIZE = PERCH.size
const PULL = 2000 // px/s², for it and for what it throws
const HOP = 30 // px it rises above the higher end of a jump
const STOPS = 7 // landings at most, so a long list doesn't take all day

/**
 * Stilts gets up from the card's edge and jumps through everything marked data-toss, which flies off the
 * page. Then it settles down on the bottom of the empty card. Lay it over the card, in the same box.
 */
export function StiltsWrecker({
  card,
  onDone,
}: {
  card: React.RefObject<HTMLElement | null>
  onDone: () => void
}) {
  const ref = React.useRef<SVGSVGElement>(null)
  const done = React.useEffectEvent(onDone)
  React.useEffect(() => wreck(ref.current!, card.current!, () => done()), [card])
  return (
    <svg
      ref={ref}
      viewBox="0 0 120 120"
      aria-hidden="true"
      style={{ width: SIZE, height: SIZE }}
      className={cn('absolute top-0 left-0', RIM)}
    />
  )
}

function wreck(svg: SVGSVGElement, card: HTMLElement, onDone: () => void) {
  const off = new AbortController()
  const base = card.getBoundingClientRect()
  let sole: Point = [base.width - 52 - SIZE / 2, 0]
  let lean = 0
  let ready = false
  let flight: ((dt: number) => void) | null = null

  const rig = new Stilts(svg, {
    small: true,
    start: 'stand',
    follow: document.documentElement,
    breathe: true,
    // It paints once while it is still being made.
    onpaint: () => ready && place(),
  })
  function place() {
    svg.style.transformOrigin = `50% ${(rig.sole / 120) * 100}%`
    svg.style.transform = `translate(${sole[0] - SIZE / 2}px, ${sole[1] - (SIZE * rig.sole) / 120}px) rotate(${lean}deg)`
  }
  rig.enter('roaming')
  rig.rider = (dt) => {
    flight?.(dt)
    rig.absorbed = !!flight
    return !!flight
  }
  svg.style.pointerEvents = 'none'
  Object.assign(rig.el.all.style, { pointerEvents: 'auto', cursor: 'pointer' })
  svg.addEventListener('mousedown', (e) => e.preventDefault(), { signal: off.signal })
  ready = true
  place()
  rig.run()

  function jump(to: Point) {
    const from = sole,
      rise = Math.max(HOP, from[1] - to[1] + HOP),
      v = Math.sqrt(2 * PULL * rise),
      T = v / PULL + Math.sqrt((2 * (to[1] - from[1] + rise)) / PULL),
      vx = (to[0] - from[0]) / T,
      gx = clamp(vx / 260, -1, 1)
    return new Promise<void>((land) => {
      rig.enter('roaming')
      rig.leap(620, gx, 30, () => {
        let t = 0,
          leg = ''
        flight = (dt) => {
          t = Math.min(T, t + dt)
          const u = t / T,
            now = u < 0.2 ? 'rise' : u < 0.65 ? 'tuck' : 'reach'
          if (now !== leg) rig.pose((leg = now) as 'rise', { gx, mad: 0.7 })
          lean = clamp(vx / 24, -16, 16) * Math.sin(Math.PI * smooth(u))
          sole = [from[0] + vx * t, from[1] - v * t + (PULL * t * t) / 2]
          if (t < T) return
          flight = null
          lean = 0
          sole = to
          rig.alight(420)
          card.animate([{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 0' }], {
            duration: 180,
            easing: 'ease-out',
          })
          land()
        }
      })
    })
  }

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
  void (async () => {
    await wait(120)
    const stops = plan(card, base)
    for (const [i, stop] of stops.entries()) {
      await jump(stop.at)
      if (off.signal.aborted) return
      // Whatever it lands on goes the other way from where it is headed next.
      const next = stops[i + 1]?.at[0] ?? base.width / 2
      stop.pieces.forEach((piece) => toss(piece, next > stop.at[0] ? -1 : 1))
      await wait(40)
      if (off.signal.aborted) return
    }
    await jump([base.width / 2, base.height - 14])
    if (off.signal.aborted) return
    onDone()
    await wait(260)
    if (off.signal.aborted) return
    rig.pose({ happy: 1 })
    await wait(1400)
    if (off.signal.aborted) return
    rig.pose({ happy: 0 })
    rig.rest()
  })()

  return () => {
    off.abort()
    flight = null
    rig.destroy()
  }
}

/** Row by row, going back and forth, with rows past the limit sharing the last landing. */
function plan(card: HTMLElement, base: DOMRect) {
  const rows: { top: number; items: { piece: HTMLElement; box: DOMRect }[] }[] = []
  for (const piece of card.querySelectorAll<HTMLElement>('[data-toss]')) {
    const box = piece.getBoundingClientRect(),
      row = rows.find((r) => Math.abs(r.top - box.top) < 12)
    if (row) row.items.push({ piece, box })
    else rows.push({ top: box.top, items: [{ piece, box }] })
  }
  rows.sort((a, b) => a.top - b.top)
  const stops: Stop[] = rows.flatMap(({ items }, i) =>
    items
      .sort((a, b) => (i % 2 ? a.box.left - b.box.left : b.box.left - a.box.left))
      .map(({ piece, box }) => ({
        at: [box.left + Math.min(box.width / 2, 130) - base.left, box.top - base.top + 4] as Point,
        pieces: [piece],
      })),
  )
  while (stops.length > STOPS) {
    // The two nearest the end go together.
    const last = stops.pop()!
    stops.at(-1)!.pieces.push(...last.pieces)
  }
  return stops
}

/** Off it goes: up, over and down past the bottom of the window. */
function toss(piece: HTMLElement, side: number) {
  const box = piece.getBoundingClientRect(),
    wide = box.width > 200,
    vx = side * rand(140, 380),
    vy = -rand(430, 680),
    spin = side * (wide ? rand(60, 150) : rand(200, 520)),
    drop = innerHeight - box.top + box.width,
    T = (-vy + Math.sqrt(vy * vy + 2 * PULL * drop)) / PULL,
    frames = Array.from({ length: 31 }, (_, i) => {
      const t = (T * i) / 30
      return {
        transform: `translate(${vx * t}px, ${vy * t + (PULL * t * t) / 2}px) rotate(${spin * t}deg)`,
      }
    })
  piece.style.zIndex = '1'
  piece.animate(frames, { duration: T * 1000, fill: 'forwards' }).onfinish = () => {
    piece.style.visibility = 'hidden'
  }
}
