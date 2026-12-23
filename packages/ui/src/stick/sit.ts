import { rand, REDUCED, Stick } from './rig'

export type PerchMood = 'waiting' | 'busy' | 'glad'

/** Feet up and nothing going on, seat on the edge. */
const SEAT = { y: 1, knee: 1, toe: 0, gx: 0.3, gy: 0.15, tilt: 0, squash: 1, open: 1, happy: 0 }

/** Sits Stick down in an svg. */
export function sit(svg: SVGSVGElement) {
  const off = new AbortController()
  const timers = new Set<number>()
  const after = (ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      fn()
    }, ms)
    timers.add(id)
  }
  let mood: PerchMood = 'waiting'
  // How the legs go: how far, how fast, and how much one is behind the other.
  let swing = { far: 1, speed: 5, apart: Math.PI }
  let far = 0
  let phase = 0

  const rig = new Stick(svg, {
    small: true,
    start: 'stand',
    follow: document.documentElement,
    breathe: true,
  })
  rig.enter('roaming')
  rig.pose('stand', SEAT)
  rig.rider = (dt) => {
    far += ((mood === 'waiting' ? swing.far : 0) - far) * Math.min(1, dt * 4)
    phase += dt * swing.speed
    const l = Math.sin(phase),
      r = Math.sin(phase + swing.apart)
    // Seen from the front, a leg that swings forwards gets shorter and shows its foot.
    const tucked = mood === 'glad' ? 27 : 0
    rig.pose({
      ly: tucked + far * 7 * (1 + l),
      ry: tucked + far * 7 * (1 + r),
      tl: far * l * -26,
      tr: far * r * -26,
      lx: far * l * -3,
      rx: far * r * 3,
    })
    return true
  }

  const blink = () => {
    rig.pose({ open: 0 })
    after(90, () => rig.pose({ open: 1 }))
  }
  const live = () =>
    after(rand(900, 2200), () => {
      if (mood === 'waiting') {
        const what = Math.random()
        if (what < 0.45) {
          const gx = rand(0.6, 1) * (Math.random() < 0.5 ? -1 : 1)
          rig.pose({ gx, gy: rand(-0.6, 0.7), tilt: gx * 4 })
          after(rand(600, 1100), () => mood === 'waiting' && rig.pose(SEAT))
        } else if (what < 0.75) blink()
        else
          swing = {
            far: Math.random() < 0.25 ? 0.15 : rand(0.6, 1.1),
            speed: rand(3.6, 6.4),
            apart: Math.random() < 0.3 ? 0 : Math.PI,
          }
      }
      live()
    })
  if (!REDUCED.matches) live()

  svg.style.pointerEvents = 'none'
  Object.assign(rig.el.all.style, { pointerEvents: 'auto', cursor: 'pointer' })
  // Poking it must not take the focus from the card.
  svg.addEventListener('mousedown', (e) => e.preventDefault(), { signal: off.signal })
  svg.addEventListener(
    'click',
    () => {
      if (mood !== 'waiting') return
      rig.pose({ squash: 0.82, happy: 1 })
      swing = { far: 1.2, speed: 11, apart: Math.PI }
      after(130, () => rig.pose({ squash: 1 }))
      after(1100, () => {
        swing = { far: 1, speed: 5, apart: Math.PI }
        if (mood === 'waiting') rig.pose(SEAT)
      })
    },
    { signal: off.signal },
  )

  return {
    feel(next: PerchMood) {
      mood = next
      if (next === 'busy') rig.pose({ ...SEAT, gx: 0, gy: 1 })
      else if (next === 'glad') rig.pose({ ...SEAT, gx: 0, gy: 0, happy: 1 })
      else rig.pose(SEAT)
    },
    destroy() {
      off.abort()
      timers.forEach(clearTimeout)
      rig.destroy()
    },
  }
}
