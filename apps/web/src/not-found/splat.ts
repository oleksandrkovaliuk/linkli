import { clamp, mix } from '@linkly/ui/stick/rig'

/** Where the roll is on the glass, from its middle, in pixels. */
export type Flight = { x: number; y: number; width: number; done: number }

const RADIUS = 0.525 // of the roll, and
const SHEET = 0.6 // the length of a sheet, both in widths of the drawing
const THIN = 0.7 // what is left of the roll by the time it is out of sight

/** The roll itself, `turn`ed to show its end, wound down to `thick`, its paper gone `round` by so much. */
function wind(roll: SVGElement, turn: number, thick: number, round: number) {
  const [body, , , end, spiral, core, hole] = roll.children as unknown as SVGElement[]
  const left = 4 + 32 * turn
  const bulge = 28 * turn * thick
  const half = 105 * thick
  body!.setAttribute(
    'd',
    `M${left} ${109 - half}H${196 - bulge}c${bulge * 0.57} 0 ${bulge} ${half * 0.45} ${bulge} ${half}s${-bulge * 0.43} ${half} ${-bulge} ${half}H${left}z`,
  )
  for (const [ring, rx, x] of [
    [end, 32 * thick, 0],
    [core, 13, 0],
    [hole, 9, 2],
  ] as const) {
    ring!.setAttribute('cx', `${left + x * turn}`)
    ring!.setAttribute('rx', `${rx * turn}`)
  }
  end!.setAttribute('ry', `${half}`)
  // The edge of the paper winds inwards, so you can see it go round.
  let d = ''
  for (let i = 0; i <= 48; i++) {
    const r = mix(half - 3, 46, i / 48)
    const a = round - (i / 48) * 4 * Math.PI
    d += `${d ? 'L' : 'M'}${(left - 0.305 * r * turn * Math.cos(a)).toFixed(1)} ${(109 + r * Math.sin(a)).toFixed(1)}`
  }
  spiral!.setAttribute('d', d)
}

/** One and the same roll from the hand to the floor: it turns to show its end as it comes at you. */
export function fly(glass: HTMLElement, { x, y, width, done }: Flight) {
  const roll = glass.lastElementChild as SVGElement
  if (!glass.style.visibility) {
    for (const old of glass.getAnimations({ subtree: true })) old.cancel()
    glass.style.visibility = 'visible'
    ;(glass.firstElementChild as HTMLElement).style.height = '0'
  }
  glass.style.setProperty('--roll', `${width}px`)
  roll.style.transform = `translate(${x}px, ${y}px)`
  roll.style.translate = ''

  const turn = done * done * (3 - 2 * done)
  // The loose sheet goes round with it, and is at the top when it lands, to slap onto the glass.
  const round = mix(0.1 - 2 * Math.PI, -Math.PI / 2, done)
  wind(roll, turn, 1, round)
  const [, flap, edge] = roll.children as unknown as SVGElement[]
  const top = 109 + 104 * Math.sin(round)
  const sheet = 4 + 62 * turn
  const front = Math.max(0, Math.cos(round))
  const long = (64 + 176 * (1 - done) ** 4) * Math.min(1, front * 1.2)
  flap!.setAttribute('d', `M${sheet} ${top}H196v${long}H${sheet}z`)
  edge!.setAttribute('d', `M${sheet} ${top}H196`)
  flap!.style.opacity = edge!.style.opacity = front > 0.02 ? '1' : '0'
}

/** The roll hits the glass, its loose end sticks, and it rolls down on its own paper, unwinding all the way. */
export function splat(room: HTMLElement, glass: HTMLElement) {
  const [strip, burst, roll] = glass.children as unknown as [HTMLElement, SVGElement, SVGElement]
  const width = roll.clientWidth
  const down = room.clientHeight / 2 + width
  // How far above the middle the loose end lands: always in sight.
  const loose = Math.max(0.6, Math.min(0.86, (0.44 * room.clientHeight) / width))
  fly(glass, { x: 0, y: 0, width, done: 1 })
  roll.style.transform = ''
  const [, flap, edge] = roll.children as unknown as SVGElement[]
  flap!.style.opacity = '0'
  edge!.style.opacity = '1'

  let start = 0
  const unroll = (now: number) => {
    start ||= now
    const t = (now - start) / 1000
    const slap = 1 - (1 - clamp(t / 0.12, 0, 1)) ** 3
    // It sticks for a blink, then its own weight takes it.
    const u = clamp((t - 0.14) / 0.95, 0, 1)
    const gone = down * (0.2 * u + 0.8 * u * u)
    const thick = mix(1, THIN, gone / down)
    const above = mix(RADIUS * 0.8, loose, slap) * width
    strip.style.top = `${-above}px`
    strip.style.height = `${above + gone}px`
    roll.style.translate = `0 ${gone}px`

    // Paper that is `ahead` of where the roll touches the glass comes round from the front, underneath.
    const paid = loose + gone / width
    const radius = RADIUS * thick
    wind(roll, 1, thick, -Math.PI / 2 + gone / width / (RADIUS * mix(1, thick, 0.5)))
    let lines = ''
    for (let n = Math.ceil(paid / SHEET); ; n++) {
      const angle = Math.PI - (n * SHEET - paid) / radius
      if (angle < -Math.PI / 2) break
      const front = Math.cos(angle)
      if (front < 0.05) continue
      const y = 109 + 105 * thick * Math.sin(angle)
      lines += `M${36 + 32 * thick * front} ${y}H${168 + 28 * front * thick}`
    }
    edge!.setAttribute('d', lines || 'M0 0')
    if (u < 1 && roll.isConnected) requestAnimationFrame(unroll)
  }
  requestAnimationFrame(unroll)

  glass.animate([{ visibility: 'visible' }, { visibility: 'visible' }], 2300)
  glass.style.visibility = ''
  room.animate(
    [0, 14, -10, 6, -3, 0].map((y, i) => ({
      transform: `translate(${i % 2 ? y / 2 : -y / 2}px, ${y}px) scale(1.03)`,
    })),
    320,
  )
  roll.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'scale(1.22, 0.8)', offset: 0.16, easing: 'ease-in-out' },
      { transform: 'scale(0.96, 1.05)', offset: 0.5, easing: 'ease-in-out' },
      { transform: 'none' },
    ],
    340,
  )
  burst.animate(
    [
      { transform: 'scale(0.55)', opacity: 1 },
      { transform: 'scale(1)', opacity: 1, offset: 0.6 },
      { transform: 'scale(1.08)', opacity: 0 },
    ],
    { duration: 300, easing: 'cubic-bezier(0.19, 1, 0.22, 1)', fill: 'forwards' },
  )
  // The strip lets go last, one corner first.
  strip.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'rotate(5deg)', offset: 0.3, easing: 'cubic-bezier(0.55, 0, 0.9, 0.5)' },
      { transform: `translateY(${down * 1.6}px) rotate(-9deg)` },
    ],
    { duration: 750, delay: 1120, fill: 'forwards' },
  )
}
