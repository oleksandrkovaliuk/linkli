import { REDUCED, Stick } from '@linkly/ui/stick/rig'

/** In px: the box Stick lies in, how far down that its back is, and what it tosses. */
export const TOSS = { size: 46, back: 36, ball: 15 }

/** On its back, turned mostly to the ceiling, with one knee up. The box is turned a quarter to the left. */
const LYING = {
  yaw: 62,
  y: 1,
  gx: 0,
  gy: 0,
  open: 1,
  knee: 1,
  lx: -17,
  ly: 0,
  rx: -10,
  ry: 24,
  toe: 0,
  tilt: 0,
}
/** Of the hands, in the units of the viewBox: where the arms leave the chest, and how high they reach. */
const CHEST = 40
const REACH = 1
const ARMS = [57, 66]
const PALMS = [55, 65]
const UNIT = TOSS.size / 120

const RISE = 22 // px
const AIRTIME = 0.8 // seconds
/** How far the hands give, and how fast, so that the ball neither stops dead nor jumps off. */
const GIVE = 5 // px
const GIVE_TIME = (Math.PI / 2) * (GIVE / ((4 * RISE) / AIRTIME))
const HELD = 0.3 // seconds
const ROUND_TRIP = AIRTIME + 2 * GIVE_TIME + HELD

const NAP = 2500 // ms
const CHEER = 1400 // ms

/** How far below their highest the hands are, by the time since they threw. */
function handsAt(time: number) {
  const caughtFor = time - AIRTIME
  if (caughtFor < 0) return 0
  if (caughtFor < GIVE_TIME) return GIVE * Math.sin((Math.PI / 2) * (caughtFor / GIVE_TIME))
  const throwingFor = caughtFor - GIVE_TIME - HELD
  if (throwingFor < 0) return GIVE
  return GIVE * Math.cos((Math.PI / 2) * Math.min(1, throwingFor / GIVE_TIME))
}

/**
 * Stick lies on its back, throws a ball up and catches it. In the air the ball turns over like a coin and
 * comes down as the next one. After a round of all of them it naps for a bit.
 */
export function lieAndToss({
  body,
  arms,
  ball,
}: {
  body: SVGSVGElement
  arms: SVGPathElement
  ball: HTMLElement
}) {
  const faces = [...ball.children] as HTMLElement[]
  const rig = new Stick(body, { small: true, start: 'stand', breathe: true })
  let shown = 0
  let tossesLeft = 0
  let time = AIRTIME + GIVE_TIME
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
    const palm = REACH * UNIT + handsAt(time)
    const along = Math.min(1, time / AIRTIME)
    const height = 4 * RISE * along * (1 - along)
    const flip = Math.abs(Math.cos(Math.PI * along))
    ball.style.transform = `translateY(${palm - TOSS.ball - height}px) scaleX(${flip})`
    arms.setAttribute(
      'd',
      ARMS.map((x, i) => `M${x} ${CHEST}L${PALMS[i]} ${palm / UNIT + 5}`).join(''),
    )
  }

  function advance(seconds: number) {
    const isTurningOver = time < AIRTIME / 2 && time + seconds >= AIRTIME / 2
    time += seconds
    if (isTurningOver) show(shown + 1)
    if (time < ROUND_TRIP) return
    time -= ROUND_TRIP
    tossesLeft--
  }

  function run() {
    if (frame || !isVisible) return
    let last = performance.now()
    const tick = (now: number) => {
      const isHeld = time >= AIRTIME + GIVE_TIME && time < AIRTIME + GIVE_TIME + HELD
      frame = 0
      if (isHeld && tossesLeft <= 0 && !isAttended) return nap()
      advance(Math.min(0.05, (now - last) / 1000))
      last = now
      draw()
      if (isVisible) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }

  function nap() {
    rig.pose({ open: 0 })
    napping = window.setTimeout(play, NAP)
  }

  function play() {
    if (REDUCED.matches) return
    clearTimeout(napping)
    tossesLeft = faces.length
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
