import * as React from 'react'
import { Link } from '@tanstack/react-router'
import { REDUCED } from '@linkly/ui/stick/rig'
import { Button } from '@linkly/ui/web/button'
import { Caught } from './caught'
import { HallLeft, HallRight } from './hall'
import { fly, splat } from './splat'
import './not-found.css'

/** You walk in on Stick, on the toilet with its phone. It sees you and shuts the door, and the door is the 404 page.
 * The handle works, and it likes that less every time. */
export function NotFound() {
  const room = React.useRef<HTMLDivElement>(null)
  const hall = React.useRef<HTMLDivElement>(null)
  const glass = React.useRef<HTMLDivElement>(null)
  const door = React.useRef<HTMLDivElement>(null)
  const scene = React.useRef<Caught>(null)
  const [shut, setShut] = React.useState(REDUCED.matches)
  const [works, setWorks] = React.useState(!REDUCED.matches)

  // Before the first paint: that would show the hall.
  React.useLayoutEffect(() => {
    if (REDUCED.matches) return
    try {
      scene.current = new Caught(
        room.current!,
        hall.current!,
        door.current!,
        (at) => fly(glass.current!, at),
        () => splat(room.current!, glass.current!),
        setShut,
      )
    } catch (error) {
      // Nothing to see without WebGL: the door was shut all along.
      console.warn(error)
      setShut(true)
      setWorks(false)
    }
    // Nobody has to sit through it: a click or a key gives you away at once.
    const off = new AbortController()
    const hurry = () => scene.current?.hurry()
    window.addEventListener('pointerdown', hurry, { signal: off.signal })
    window.addEventListener('keydown', hurry, { signal: off.signal })
    window.addEventListener(
      'pointermove',
      (e) =>
        scene.current?.look((2 * e.clientX) / innerWidth - 1, (2 * e.clientY) / innerHeight - 1),
      { signal: off.signal },
    )
    return () => {
      off.abort()
      scene.current?.destroy()
      scene.current = null
    }
  }, [])

  return (
    <main data-edge-to-edge data-shut={shut} className="nf">
      <h1 className="sr-only">Page not found</h1>
      <div ref={room} aria-hidden="true" className="nf-room" />
      <div ref={hall} className="nf-hall">
        <div aria-hidden="true" className="nf-floor" />
        <div aria-hidden="true" className="nf-bricks" />
        <HallLeft />
        <HallRight />
        <div className="nf-frame">
          <div ref={door} className="nf-door">
            <svg className="nf-defs" aria-hidden="true">
              <filter id="nf-soften" x="-10%" width="120%">
                <feGaussianBlur stdDeviation="2.4 0" />
              </filter>
            </svg>
            <span aria-hidden="true" className="nf-strap" />
            <span aria-hidden="true" className="nf-strap" />
            <span aria-hidden="true" className="nf-404">
              404
            </span>
            <Button render={<Link to="/" />}>Back to Updates</Button>
            <button
              type="button"
              aria-label="Open the door"
              className="nf-handle"
              disabled={!works}
              onClick={() => scene.current?.open()}
            >
              <Lock />
            </button>
          </div>
        </div>
      </div>
      <div ref={glass} aria-hidden="true" className="nf-glass">
        <div className="nf-strip" />
        <svg className="nf-burst" viewBox="-100 -100 200 200">
          {Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x="-2.5"
              y={i % 2 ? -92 : -98}
              width="5"
              height={i % 2 ? 14 : 24}
              rx="2.5"
              transform={`rotate(${i * 30 + 8})`}
            />
          ))}
        </svg>
        <svg className="nf-roll" viewBox="0 0 200 220">
          <path d="M36 4h132c16 0 28 47 28 106s-12 104-28 104H36z" fill="#fcfbf7" />
          <path d="M66 150h130v64H66z" fill="#ebe8e1" />
          <path d="M66 150h130" stroke="#d3cec3" strokeWidth="3" strokeDasharray="9 7" />
          <ellipse cx="36" cy="109" rx="32" ry="105" fill="#ebe7dd" />
          <ellipse cx="36" cy="109" rx="22" ry="74" fill="none" stroke="#dcd7cb" strokeWidth="3" />
          <ellipse cx="36" cy="109" rx="13" ry="42" fill="#c39a72" />
          <ellipse cx="38" cy="109" rx="9" ry="34" fill="#7d5d42" />
        </svg>
      </div>
    </main>
  )
}

/** A bar of metal sticking out of the door. Its size is in CSS, in units of `--u`. */
const Bar = ({ of }: { of: string }) => (
  <span className={`nf-bar ${of}`}>
    <i />
    <i />
    <i />
    <i />
    <i />
  </span>
)

/** A disc with some thickness to it: the same circle over and over. */
const Rose = ({ low }: { low?: boolean }) =>
  Array.from({ length: 9 }, (_, i) => (
    <span
      key={i}
      className={`nf-rose${low ? ' nf-low' : ''}${i === 8 ? ' nf-face' : ''}`}
      style={{ '--z': (i * 5) / 8 } as React.CSSProperties}
    />
  ))

/** A lever, and under it the kind of lock whose little window turns red. */
function Lock() {
  return (
    <span className="nf-lock" aria-hidden="true">
      <Rose />
      <span className="nf-lever">
        <Bar of="nf-neck" />
        <Bar of="nf-grip" />
      </span>
      <Rose low />
      <svg className="nf-window" viewBox="74 116 76 76">
        <defs>
          <clipPath id="nf-window">
            <path d="M87.2 137.6a30 30 0 0 1 49.6 0l-9.9 6.7a18 18 0 0 0-29.8 0z" />
          </clipPath>
        </defs>
        <path
          className="nf-under"
          d="M84.7 135.9a33 33 0 0 1 54.6 0l-14.9 10.1a15 15 0 0 0-24.8 0z"
        />
        <g clipPath="url(#nf-window)">
          <g className="nf-wheel">
            <path d="M72 154a40 40 0 0 1 80 0z" fill="#d9453a" />
            <path d="M72 154a40 40 0 0 0 80 0z" fill="#3f9d68" />
          </g>
        </g>
      </svg>
      <span className="nf-turn">
        <Bar of="nf-knob" />
      </span>
    </span>
  )
}
