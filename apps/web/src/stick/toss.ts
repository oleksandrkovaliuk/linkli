import { clamp, mix, REDUCED, smooth, Stick } from '@linkly/ui/stick/rig'

/** The mouth, in the units of the viewBox: where it is on the face, and how thick each lip is. */
const MOUTH = { x: 58, y: 31, lip: 11 }
const SIZE = 46 // px
const UNIT = SIZE / 120

/** In px but for the lip: the box Stick lies in, how far down that its back is, and what it blows up. */
export const TOSS = { size: SIZE, back: 35, ball: 15, mouth: MOUTH.x * UNIT, lip: MOUTH.lip }

/** On its back with its legs flat, turned mostly to the ceiling. The box is turned a quarter to the left. */
const LYING = {
  yaw: 66,
  y: 1,
  gx: 0,
  gy: 0,
  open: 1,
  knee: 0,
  lx: -21,
  ly: 0,
  rx: -47,
  ry: 0,
  toe: 0,
  tilt: 0,
  squash: 1,
}

/** How far the lips come out of the face: pursed to blow, and drawn in under the ball. */
const PURSED = 12
const DRAWN_IN = 5

const RISE = 26 // px
const AIRTIME = 0.8 // seconds
const LAND_TIME = 0.12 // seconds, for the lips to give under the ball
const INHALE = 0.5
const PUSH_TIME = 0.08
const ROUND_TRIP = AIRTIME + LAND_TIME + INHALE + PUSH_TIME
const BLOW_TIME = 0.34 // seconds, of the air that lifts it

/** Its chest full of air, and its eyes as it lets that out. */
const SWOLLEN = 1.1
const SQUINT = 0.45

const NAP = 2500 // ms
const CHEER = 1400 // ms

const ease = (value: number) => smooth(clamp(value, 0, 1))

/** How far out the lips are, by the time since they blew: they purse just before and ease back after. */
function lipsAt(time: number) {
  const pursing = ease((time - ROUND_TRIP + PUSH_TIME) / PUSH_TIME)
  const easing = ease((BLOW_TIME + 0.15 - time) / 0.15)
  return mix(DRAWN_IN, PURSED, pursing + easing)
}

/** How far the lips are apart: open for as long as they blow. */
const gapAt = (time: number) => ease(time / 0.06) * ease((BLOW_TIME - time) / 0.12)

function lipsPath(time: number) {
  const { x, y, lip } = MOUTH
  const tip = y - lipsAt(time) + lip / 2
  const apart = lip / 2 + 4 * gapAt(time)
  return [-1, 1]
    .map(
      (side) =>
        `M${x + (side * lip) / 2} ${y + 4}Q${x + (side * lip) / 2} ${tip + 3} ${x + side * apart} ${tip}`,
    )
    .join('')
}

/** Three lines of air that leave the lips and thin out. */
function drawBreath(breath: SVGPathElement, time: number) {
  const along = clamp(time / BLOW_TIME, 0, 1)
  const from = 4 + 16 * along
  const top = MOUTH.y - PURSED
  breath.style.opacity = String(ease(time / 0.05) * (1 - along))
  breath.setAttribute(
    'd',
    [-0.45, 0, 0.45]
      .map((angle) => {
        const [x, y] = [Math.sin(angle), -Math.cos(angle)]
        return `M${MOUTH.x + x * from} ${top + y * from}l${x * 8} ${y * 8}`
      })
      .join(''),
  )
}

/**
 * Stick lies on its back, breathes in and blows a ball up from its lips. In the air the ball turns over like
 * a coin and comes down on them as the next one. After a round of all of them it naps for a bit.
 */
export function lieAndBlow({
  body,
  lips,
  breath,
  ball,
}: {
  body: SVGSVGElement
  lips: SVGPathElement
  breath: SVGPathElement
  ball: HTMLElement
}) {
  const faces = [...ball.children] as HTMLElement[]
  const rig = new Stick(body, { small: true, start: 'stand', breathe: true })
  let shown = 0
  let blowsLeft = 0
  let time = AIRTIME + LAND_TIME
  let frame = 0
  let napping = 0
  let cheering = 0
  let isAttended = false
  let isVisible = false

  function show(index: number) {
    shown = index % faces.length
    faces.forEach((face, i) => (face.style.opacity = i === shown ? '1' : '0'))
  }

  function draw() {
    const along = Math.min(1, time / AIRTIME)
    const height = 4 * RISE * along * (1 - along)
    const flip = Math.abs(Math.cos(Math.PI * along))
    const out = time < AIRTIME ? mix(PURSED, DRAWN_IN, along) : lipsAt(time)
    const rest = (MOUTH.y - out) * UNIT
    ball.style.transform = `translateY(${rest - TOSS.ball - height}px) scaleX(${flip})`
    lips.setAttribute('d', lipsPath(time))
    drawBreath(breath, time)
  }

  function advance(seconds: number) {
    const passes = (moment: number) => time < moment && time + seconds >= moment
    if (passes(AIRTIME / 2)) show(shown + 1)
    if (passes(AIRTIME + LAND_TIME)) rig.pose({ squash: SWOLLEN, open: 1 })
    time += seconds
    if (time < ROUND_TRIP) return
    time -= ROUND_TRIP
    blowsLeft--
    rig.pose({ squash: 1, open: SQUINT })
  }

  function run() {
    if (frame || !isVisible) return
    let last = performance.now()
    const tick = (now: number) => {
      const isHeld = time >= AIRTIME + LAND_TIME && time < ROUND_TRIP - PUSH_TIME
      frame = 0
      if (isHeld && blowsLeft <= 0 && !isAttended) return nap()
      advance(Math.min(0.05, (now - last) / 1000))
      last = now
      draw()
      if (isVisible) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }

  function nap() {
    rig.pose({ open: 0, squash: 1 })
    napping = window.setTimeout(play, NAP)
  }

  function play() {
    if (REDUCED.matches) return
    clearTimeout(napping)
    blowsLeft = faces.length
    rig.pose({ open: 1 })
    run()
  }

  const seen = new IntersectionObserver(([entry]) => {
    isVisible = !!entry?.isIntersecting
    if (isVisible) play()
    else clearTimeout(napping)
  })

  rig.enter('roaming')
  // It is lying from the start, and not on its way there.
  Object.assign(rig.p, LYING)
  rig.pose(LYING)
  rig.paint()
  show(0)
  draw()
  seen.observe(body)

  return {
    /** Goes on for as long as someone is at the button. */
    attend() {
      isAttended = true
      play()
    },
    leave() {
      isAttended = false
    },
    cheer() {
      clearTimeout(cheering)
      rig.pose({ happy: 1 })
      cheering = window.setTimeout(() => rig.pose({ happy: 0 }), CHEER)
    },
    destroy() {
      seen.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(napping)
      clearTimeout(cheering)
      rig.destroy()
    },
  }
}
