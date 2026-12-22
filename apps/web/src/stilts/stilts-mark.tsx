import * as React from 'react'
import { cn } from '@linkly/ui/cn'
import { rand, REDUCED, Stilts } from '@linkly/ui/stilts/rig'
import { Wanderer } from './wanderer'

const NS = 'http://www.w3.org/2000/svg'

/**
 * Linkly's living logo. It stands about, watches the pointer, jumps when pressed and falls asleep if
 * left alone. With `roams`, it goes for a walk around the page now and then. Given `unread`, it gets the dot when something new arrives, kicks it
 * away once that is read, and celebrates when nothing is left.
 */
export function StiltsMark({
  className,
  unread,
  roams = false,
}: {
  className?: string
  unread?: number
  roams?: boolean
}) {
  const ref = React.useRef<SVGSVGElement>(null)
  const rig = React.useRef<Stilts>(null)
  const outing = React.useRef<{ end: Wanderer; after?: () => void }>(null)
  const last = React.useRef<number>(undefined)

  React.useEffect(() => {
    const svg = ref.current!
    const stilts = new Stilts(svg, {
      small: true,
      start: 'stand',
      sleepAfter: 45,
      follow: document.documentElement,
      trigger: svg.closest('a, button') ?? svg,
    })
    rig.current = stilts
    return () => stilts.destroy()
  }, [])

  React.useEffect(() => {
    if (!roams || REDUCED.matches) return
    const svg = ref.current!
    let timer = 0
    const plan = (from: number, to: number) => {
      timer = window.setTimeout(() => leave(), rand(from, to) * 1000)
    }
    const leave = (hand?: PointerEvent) => {
      if (!hand && !mayLeave(svg, rig.current!)) return plan(6, 10)
      clearTimeout(timer)
      const body = document.createElementNS(NS, 'svg')
      body.setAttribute('aria-hidden', 'true')
      body.setAttribute(
        'class',
        'text-foreground z-20 overflow-visible select-none [--stilts-eye:var(--card)]',
      )
      document.body.append(body)
      const back = () => {
        const next = outing.current?.after
        outing.current?.end.destroy()
        outing.current = null
        body.remove()
        svg.style.visibility = ''
        return next
      }
      svg.style.visibility = 'hidden'
      const end = new Wanderer(body, {
        size: svg.getBoundingClientRect().width,
        home: svg,
        onhome: () => {
          const next = back()
          rig.current?.rest()
          next?.()
          plan(50, 110)
        },
      })
      outing.current = { end }
      stop = back
      if (hand) end.grab(hand)
    }

    // It can be dragged out of its place, too. The link it sits in must not take that for a click or a drag of its own.
    const trigger = svg.closest('a, button') ?? svg
    const off = new AbortController()
    const { signal } = off
    let down: PointerEvent | null = null
    const on = (target: EventTarget, type: string, fn: (e: PointerEvent) => void) =>
      target.addEventListener(type, fn as EventListener, { signal, capture: true })
    on(trigger, 'dragstart', (e) => e.preventDefault())
    on(trigger, 'pointerdown', (e) => {
      down = e.button || outing.current ? null : e
    })
    on(window, 'pointerup', () => {
      down = null
    })
    on(window, 'pointercancel', () => {
      down = null
    })
    on(window, 'pointermove', (e) => {
      if (!down || Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 5) return
      const from = down
      down = null
      rig.current?.letGo()
      window.addEventListener('pointerup', swallowClick, { once: true, capture: true })
      leave(from)
    })
    let stop: (() => unknown) | undefined
    plan(10, 16)
    return () => {
      clearTimeout(timer)
      off.abort()
      stop?.()
    }
  }, [roams])

  React.useEffect(() => {
    const before = last.current
    last.current = unread
    if (before === undefined || unread === undefined || before === unread) return
    const react = () => {
      if (unread > before) rig.current?.news()
      else if (unread === 0) rig.current?.done()
      else rig.current?.read()
    }
    if (!outing.current) return react()
    // It is out: tells it to come home, and it reacts there.
    outing.current.after = react
    outing.current.end.call()
  }, [unread])

  return (
    <svg
      ref={ref}
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={cn(
        'text-foreground size-7 overflow-visible [--stilts-eye:var(--canvas)]',
        className,
      )}
    />
  )
}

/** Only when it would not be in the way: someone is there, can see it leave, and is not in the middle of something. */
function mayLeave(svg: SVGSVGElement, rig: Stilts) {
  const focus = document.activeElement
  const { width, bottom } = svg.getBoundingClientRect()
  return (
    !document.hidden &&
    rig.state === 'idle' &&
    !rig.attended &&
    width > 0 &&
    bottom > 0 &&
    !document.querySelector('[role=dialog], [role=alertdialog], [role=menu]') &&
    !(focus instanceof HTMLElement && focus.matches('input, textarea, [contenteditable=true]'))
  )
}

/** The click that ends a drag is not a click. */
function swallowClick() {
  const swallow = (e: Event) => {
    e.preventDefault()
    e.stopPropagation()
  }
  window.addEventListener('click', swallow, { once: true, capture: true })
  setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
}
