/* Stick, Linkli's mascot and logo: a tab that got up and walked. One SVG rig, no library.
 Body parts are springs, so any action can interrupt any other without a jump.
 Feet are planted and the knees are solved from them. Air time is plain gravity.
 The body is a solid in one flat colour: only its outline and the eyes show it turning.
 That idea follows Open Bot Avatar by Dominik Scholz (MIT). */

export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)')
export const rand = (a: number, b: number) => a + Math.random() * (b - a)
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const TAU = Math.PI * 2,
  GRAVITY = 1350,
  DOT = 9
const MOUTH = -11 // on the face, measured up from the underside of the head
const STRIDE = 19,
  STANCE = 0.6 // each foot is down for 60% of a step, so both are down as weight changes over
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const smooth = (v: number) => v * v * (3 - 2 * v)

interface Geometry {
  W: number
  H: number
  top: number
  foot: number
  hip: number
  leg: number
  toe: number
  ground: number
  stand: number
  tabs: number
  eyeX: number
  rx: number
  ry: number
  deep: number
  round: number
  solid?: Point3[]
}
type Point = [number, number]
type Point3 = [number, number, number]

const REGULAR: Geometry = {
  W: 88,
  H: 50,
  top: 28,
  foot: 12,
  hip: 25,
  leg: 11,
  toe: 11,
  ground: 114,
  stand: 48,
  tabs: 6,
  eyeX: 13,
  rx: 4.4,
  ry: 8.4,
  deep: 18,
  round: 13,
}
// Below 28px: thicker legs, bigger eyes, shorter, or it turns to fuzz.
const SMALL: Geometry = {
  W: 104,
  H: 60,
  top: 32,
  foot: 14,
  hip: 28,
  leg: 17,
  toe: 11,
  ground: 109,
  stand: 40,
  tabs: 4,
  eyeX: 18,
  rx: 7.6,
  ry: 13,
  deep: 18,
  round: 13,
}

/* name: [stiffness in Hz, damping ratio] */
const SPRINGS = {
  y: [3.4, 0.7],
  x: [3.4, 0.85],
  tilt: [3.2, 0.75],
  squash: [5, 0.6],
  gx: [5.5, 1],
  gy: [5.5, 1],
  open: [10, 1],
  mad: [5, 1],
  walk: [3.5, 1],
  toe: [6, 0.9],
  tl: [7, 0.95],
  tr: [7, 0.95],
  lx: [5, 1],
  ly: [6.5, 0.95],
  rx: [5, 1],
  ry: [6.5, 0.95],
  knee: [4, 1],
  happy: [4.5, 1],
  grow: [4.2, 0.62],
  face: [3.6, 1],
  yaw: [1.7, 0.9],
  gape: [9, 0.85],
} satisfies Record<string, Point>
type Param = keyof typeof SPRINGS
type Pose = Record<Param, number>
const PARAMS = Object.keys(SPRINGS) as Param[]

/* y is how far the head's underside is above the ground, as a share of standing height. yaw is in degrees: 180 is its back. */
const STAND: Pose = {
  y: 1,
  x: 0,
  tilt: 0,
  squash: 1,
  gx: 0.45,
  gy: 0,
  open: 1,
  mad: 0,
  walk: 0,
  toe: 0,
  tl: 0,
  tr: 0,
  lx: 0,
  ly: 0,
  rx: 0,
  ry: 0,
  knee: 0,
  happy: 0,
  grow: 1,
  face: 1,
  yaw: 0,
  gape: 0,
}
const POSES = {
  stand: STAND,
  tall: { ...STAND, y: 1.1, toe: 27, gx: 0, gy: -0.1 },
  crouch: { ...STAND, y: 0.5, squash: 0.92, gx: 0.2, gy: -0.7 },
  rise: { ...STAND, squash: 1.08, toe: 58, gx: 0.2, gy: -0.8 },
  tuck: { ...STAND, y: 1, ly: 13, ry: 7, toe: 26, gx: 0.3, gy: -0.1 },
  ball: { ...STAND, y: 0.98, ly: 27, ry: 27, toe: 20, squash: 0.96, gx: 0.2 },
  reach: { ...STAND, toe: -6, gx: 0.3, gy: 0.7 },
  walk: { ...STAND, walk: 1, tilt: 4, knee: 1, yaw: 32, gx: 0.8, gy: 0.35 },
  peer: { ...STAND, y: 0.66, tilt: 9, gx: 1, gy: 0.9 },
  fed: { ...STAND, y: 0.94, mad: 1, gx: 0, gy: 0.15 },
  sit: { ...STAND, y: -0.08, lx: -36, rx: 36, knee: 1, toe: -78, gx: 0.3, gy: 0.1 },
  drowsy: { ...STAND, y: 0.9, tilt: 5, open: 0.38, gx: 0.5, gy: 0.6 },
  sleep: { ...STAND, y: -0.14, gx: 0.2, gy: 0.35, open: 0, lx: -8, rx: 2, ly: 2, ry: 2 },
  sulk: {
    ...STAND,
    y: -0.14,
    gx: 0,
    gy: 0,
    open: 0.8,
    mad: 1,
    yaw: 180,
    lx: -8,
    rx: 2,
    ly: 2,
    ry: 2,
  },
} satisfies Record<string, Pose>

/* spin: turns about the upright axis. flip: full turns, + is forwards. v: take-off speed. */
interface Trick {
  v: number
  air: 'tuck' | 'ball'
  spin?: number
  flip?: number
}
type TrickName = 'hop' | 'spin' | 'front' | 'back' | 'double'
const TRICKS: Record<TrickName, Trick> = {
  hop: { v: 330, air: 'tuck' },
  spin: { v: 370, air: 'tuck', spin: 1 },
  front: { v: 390, air: 'ball', flip: 1 },
  back: { v: 390, air: 'ball', flip: -1 },
  double: { v: 510, air: 'ball', flip: -2 },
}
const PATIENCE = 5
const COMBO_MS = 700 // a jump this soon after landing is one more in a row
const GRUDGE = 5000 // ms before a hover can win it round
const BORED = 12_000 // ms the cursor has to lie still before it goes about its own business
const ROAMING_GLANCE = 1500 // the same, while it is busy moving about
const LEAVES = 1.18 // legs straight and heels up: the height at which the toes leave the ground
/* A breath of hang at the top, then a slightly quicker fall. */
const pull = (v: number) => GRAVITY * (Math.abs(v) < 95 ? 0.72 : v < 0 ? 1.12 : 1)
const airTime = (v: number) => {
  let t = 0,
    h = 0
  do {
    v -= pull(v) / 240
    h += v / 240
    t += 1 / 240
  } while (h > 0)
  return t
}

/* ---- the solid ---- */
/** The head as points: its outline at several depths, drawn in towards the front and back so the edges are round. */
function solid({ W, H, top, foot, deep, round }: Geometry): Point3[] {
  const pts: Point3[] = []
  for (const k of [0, 0.3, 0.55, 0.75, 0.9, 1]) {
    const e = round * (1 - Math.sqrt(1 - k * k)),
      z = deep - round + round * k
    const corner = (cx: number, cy: number, rad: number, from: number) => {
      const q = Math.max(0.5, rad - e),
        x = cx + Math.sign(cx) * Math.min(0, rad - e - 0.5),
        y = cy + (cy > -H / 2 ? 1 : -1) * Math.min(0, rad - e - 0.5)
      for (let i = 0; i <= 10; i++) {
        const a = from + (i / 10) * (TAU / 4),
          px = x + Math.cos(a) * q,
          py = y + Math.sin(a) * q
        pts.push([px, py, z], [px, py, -z])
      }
    }
    corner(W / 2 - foot, -foot, foot, 0)
    corner(-W / 2 + foot, -foot, foot, TAU / 4)
    corner(-W / 2 + top, -H + top, top, TAU / 2)
    corner(W / 2 - top, -H + top, top, (TAU * 3) / 4)
  }
  return pts
}
/** Seen turned by yaw and from above by pitch. It is convex, so its silhouette is the hull of its points. */
function silhouette(pts: Point3[], yaw: number, pitch: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch)
  const q = pts
    .map(([x, y, z]): Point => [x * c + z * s, y * cp + (z * c - x * s) * sp])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const side = (list: Point[]) => {
    const h: Point[] = []
    for (const p of list) {
      while (h.length > 1) {
        const a = h[h.length - 2]!,
          b = h[h.length - 1]!
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0.01) break
        h.pop()
      }
      h.push(p)
    }
    h.pop()
    return h
  }
  const h = [...side(q), ...side(q.reverse())]
  // Round off the short edges between points; the long straight ones stay straight.
  let d = ''
  h.forEach((p, i) => {
    const a = h[(i || h.length) - 1]!,
      b = h[(i + 1) % h.length]!,
      cut = (q: Point) => Math.min(0.5, 2 / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)),
      u = cut(a),
      v = cut(b)
    d += `${i ? 'L' : 'M'}${n(p[0] + (a[0] - p[0]) * u)} ${n(p[1] + (a[1] - p[1]) * u)}Q${n(p[0])} ${n(p[1])} ${n(p[0] + (b[0] - p[0]) * v)} ${n(p[1] + (b[1] - p[1]) * v)}`
  })
  return d + 'Z'
}
/** One eye: a rounded bar, half sizes w and h, its ends bent down by k. Pill, squint, shut and smiling are all this. */
function bean(cx: number, cy: number, w: number, h: number, k: number) {
  const q = Math.min(w, h),
    fx = w - q,
    fy = h - q,
    out: string[] = []
  const at = (x: number, y: number) =>
    out.push(`${n(cx + x)} ${n(cy + y + k * ((x / w) ** 2 - 0.5))}`)
  const corners: Point3[] = [
    [1, -1, -1],
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
  ]
  corners.forEach(([sx, sy, a]) => {
    for (let i = 0; i <= 6; i++) {
      const t = (a + i / 6) * (TAU / 4)
      at(sx * fx + Math.cos(t) * q, sy * fy + Math.sin(t) * q)
    }
    if (sx === sy) for (let i = 1; i < 6; i++) at(sx * fx * (1 - i / 3), sy * h)
  })
  return `M${out.join('L')}Z`
}

/* ---- all caught up: open tabs circle, then go in one by one ---- */
export const SHADES = [62, 44, 54, 38, 66, 48]
const HEIGHTS = [-15, 7, -5, 13, -10, 2]
const PEEL = 1.5,
  EVERY = 0.25,
  DIVE = 0.52 // when the first tab leaves the circle, the gap between tabs, how long each takes to go in
const goesIn = (i: number) => PEEL + i * EVERY + DIVE
/** Where tab i is on the circle: it swoops in from outside and the whole ring speeds up. */
function orbit(i: number, count: number, t: number, cy: number) {
  const a = (i / count) * TAU + 2.4 * t + 1.1 * t * t,
    late = clamp((t - i * 0.06) / 0.8, 0, 1),
    R = 74 + 120 * (1 - late) ** 3
  const x = Math.cos(a),
    z = Math.sin(a)
  return {
    x: 60 + x * R,
    y: cy + HEIGHTS[i]! + z * R * 0.24 + x * R * 0.14,
    z,
    wide: z,
    size: 1 + z * 0.14,
    roll: 8 - z * 5,
    a: clamp(late * 4, 0, 1),
  }
}
function flyTabs(el: Parts, count: number, t: number, cy: number, roof: number) {
  ;[...el.tabs].forEach((tab, i) => {
    const u = (t - PEEL - i * EVERY) / DIVE
    if (!t || i >= count || u >= 1) {
      tab.setAttribute('opacity', '0')
      return
    }
    let q = orbit(i, count, Math.min(t, PEEL + i * EVERY), cy),
      front = q.z > 0
    if (u > 0) {
      // leaves along its own path, curves up over the head, turns on end and drops in
      const next = orbit(i, count, PEEL + i * EVERY + 0.01, cy),
        k = u ** 1.25,
        m = 1 - k,
        turn = smooth(clamp(k / 0.7, 0, 1))
      const c1: Point = [q.x + (next.x - q.x) * 17, q.y + (next.y - q.y) * 17 - 14],
        b0 = m ** 3,
        b1 = 3 * m * m * k,
        b2 = 3 * m * k * k,
        b3 = k ** 3
      front = front && k < 0.5
      q = {
        ...q,
        x: b0 * q.x + b1 * c1[0] + (b2 + b3) * 60,
        y: b0 * q.y + b1 * c1[1] + b2 * (roof - 74) + b3 * (roof + 20),
        wide: mix(q.wide, q.wide < 0 ? -1 : 1, turn),
        size: mix(q.size, 0.92, turn),
        roll: mix(q.roll, 90, turn),
      }
    }
    const home = front ? el.before : el.behind
    if (tab.parentNode !== home) home.append(tab)
    const w = Math.max(0.14, Math.abs(q.wide))
    tab.setAttribute('opacity', `${n(q.a)}`)
    tab.setAttribute(
      'transform',
      `translate(${n(q.x)} ${n(q.y)}) rotate(${n(q.roll)}) scale(${(q.size * w).toFixed(3)} ${q.size.toFixed(3)})`,
    )
    tab.lastElementChild!.setAttribute('opacity', q.wide > 0.2 ? '1' : '0') // the far side of a tab is blank
  })
}

/** A tab lying flat, centred on 0,0. */
export const tabMarkup = (shade: number) =>
  `<rect x="-17" y="-11" width="34" height="22" rx="6.5" style="fill:${tabFill(shade)}"/><g fill="${EYE}"><circle cx="-8.5" r="3"/><rect x="-2.5" y="-1.6" width="13" height="3.2" rx="1.6"/></g>`
export const EYE = 'var(--stick-eye,#fff)'
export const tabFill = (shade: number) => `color-mix(in srgb, currentColor ${shade}%, ${EYE})`
/** How much bigger a tab is out in the world, or in its mouth, than on the circle of done(). */
export const TAB = 1.25

const PARTS = [
  'behind',
  'all',
  'l',
  'r',
  'head',
  'skull',
  'eyes',
  'e1',
  'e2',
  'b1',
  'b2',
  'mouth',
  'food',
  'dot',
  'before',
] as const
type Parts = Record<(typeof PARTS)[number], SVGElement> & {
  tabs: SVGElement[]
  under?: SVGElement
  partying?: number
}
let made = 0

function parts(svg: SVGSVGElement): Parts {
  svg.setAttribute('viewBox', '0 0 120 120')
  svg.style.overflow = 'visible'
  const clip = `stick-bite-${++made}`
  const tabs = SHADES.map((k) => `<g data-tab opacity="0">${tabMarkup(k)}</g>`).join('')
  const limb = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"'
  svg.innerHTML = `
    <clipPath id="${clip}"><rect x="-70" y="${MOUTH}" width="140" height="90"/></clipPath>
    <g data-part="behind">${tabs}</g>
    <g data-part="all">
      <path data-part="l" ${limb}/><path data-part="r" ${limb}/>
      <g data-part="head"><path data-part="skull" fill="currentColor"/>
        <g data-part="eyes">
          <path data-part="e1" fill="${EYE}"/><path data-part="e2" fill="${EYE}"/><path data-part="b1" fill="currentColor"/><path data-part="b2" fill="currentColor"/>
          <path data-part="mouth" fill="${EYE}"/><g clip-path="url(#${clip})"><g data-part="food"></g></g>
        </g></g>
    </g>
    <circle data-part="dot" fill="currentColor" stroke="${EYE}" stroke-width="0" paint-order="stroke" opacity="0"/><g data-part="before"></g>`
  const found = Object.fromEntries(
    PARTS.map((name) => [name, svg.querySelector<SVGElement>(`[data-part=${name}]`)!]),
  )
  return {
    ...(found as Record<(typeof PARTS)[number], SVGElement>),
    tabs: [...svg.querySelectorAll<SVGElement>('[data-tab]')],
  }
}

const n = (v: number) => Math.round(v * 100) / 100
const headY = (g: Geometry, p: Pose, air: number) => g.ground - p.y * g.stand - air

interface Dot {
  mode?: 'fall' | 'roll' | 'free'
  hits?: number
  x: number
  y: number
  vx: number
  vy: number
  a: number
  rest: number
  still?: boolean
  gone?: boolean
  onrest?: (() => void) | null
}
/** A tab held in the mouth: how much still sticks out, where that is heading, and how it swings. */
interface Food {
  left: number
  to: number
  swing: number
  shade: number
}
interface Scene {
  air?: number
  phase?: number
  stride?: number
  breath?: number
  dot?: Dot | null
  wx?: number
  rot?: number
  twist?: number
  sway?: Point
  party?: number
  food?: Food | null
}

/** Draws one frame. Returns where the mouth is, in the units of the viewBox. */
function draw(
  el: Parts,
  g: Geometry,
  p: Pose,
  {
    air = 0,
    phase = 0,
    stride = STRIDE,
    breath = 0,
    dot,
    wx = 0,
    rot = 0,
    twist = 0,
    sway: [swayX, swayY] = [0, 0],
    party = 0,
    food,
  }: Scene,
): Point {
  // One step: heel down, roll over the foot, push off the toe, swing through with the knee leading.
  const along = clamp(Math.abs(stride) / STRIDE, 0, 1) * p.walk,
    sway = Math.sin(phase * TAU) * 1.6 * along
  const step = (o: number) => {
    const u = (((phase + o) % 1) + 1) % 1
    if (u < STANCE) {
      const v = u / STANCE,
        off = smooth(clamp((v - 0.62) / 0.38, 0, 1)),
        strike = 1 - smooth(clamp(v / 0.2, 0, 1))
      return {
        x: stride * (1 - 2 * v) * p.walk,
        y: Math.sin((off * 42 * Math.PI) / 180) * g.toe * along,
        toe: (off * 42 - strike * 24) * along,
      }
    }
    const v = (u - STANCE) / (1 - STANCE)
    return {
      x: stride * (-1 + 2 * smooth(v)) * p.walk,
      y: (Math.sin(Math.PI * v ** 0.75) * (6 + 9 * along) + (1 - v) ** 3 * 7 * along) * p.walk,
      toe:
        (42 * (1 - smooth(clamp(v / 0.6, 0, 1))) - 24 * smooth(clamp((v - 0.5) / 0.5, 0, 1))) *
        along,
    }
  }
  const a = step(0),
    b = step(0.5)
  // Looking around turns the head only: the feet stay where they stand. Walking, the legs go along with it.
  const look = (p.gx * 26 * Math.PI) / 180,
    lead = (0.7 * p.face * 26 * Math.PI) / 180,
    stance = (p.yaw * Math.PI) / 180 + twist + lead * p.walk
  const yaw = stance + look - lead * p.walk + swayX,
    face = Math.cos(yaw),
    edge = Math.sin(yaw),
    pitch = 0.07 + p.gy * 0.1 + swayY
  const turn = Math.cos(stance),
    aside = Math.sin(stance),
    tip = Math.sin(pitch) * clamp(p.y * 2, 0, 1),
    hip = g.hip * (1 + (p.grow - 1) * 0.6)
  const hx = 60 + p.x,
    hy = headY(g, p, air) + (2.6 + 2.6 * Math.cos(phase * TAU * 2 - 0.9)) * p.walk
  const lean = p.tilt + sway,
    rad = (lean * Math.PI) / 180,
    c = Math.cos(rad),
    s = Math.sin(rad)
  const leg = (side: number, fx: number, fy: number, roll: number) => {
    const x0 = hx + side * hip * turn * c + 4 * s,
      y0 = hy + side * hip * turn * s - 4 * c - side * hip * aside * tip
    const t = ((p.toe + roll) * Math.PI) / 180,
      drop = Math.sin(t) * g.toe + 0.8 * turn * g.toe * tip
    const heel = Math.max(0, Math.sin(t) * g.toe - fy - air) // pointing the toes lifts the heel, it does not sink them
    const x1 = 60 + side * hip * 0.96 * turn + fx * mix(turn, 1, p.walk),
      y1 = g.ground - fy - air - heel - side * hip * aside * tip
    const dx = x1 - x0,
      dy = y1 - y0,
      d = Math.hypot(dx, dy) || 1,
      bone = (g.stand + 3.95) / 2
    const out = Math.sqrt(Math.max(0, bone * bone - (d * d) / 4)) * mix(side * turn, aside, p.knee)
    const kx = (x0 + x1) / 2 + (dy / d) * out,
      ky = Math.min(g.ground - air - side * hip * aside * tip, (y0 + y1) / 2 - (dx / d) * out)
    const m = (u: number, v: number) => u + (v - u) * 0.72
    return `M${n(x0)} ${n(y0)}L${n(m(x0, kx))} ${n(m(y0, ky))}Q${n(kx)} ${n(ky)} ${n(m(x1, kx))} ${n(m(y1, ky))}L${n(x1)} ${n(y1)}l${n(Math.cos(t) * g.toe * (0.8 * p.face * turn + 0.6 * aside))} ${n(drop)}`
  }
  el.l.setAttribute('d', leg(-1, p.lx + a.x, p.ly + a.y, p.tl + a.toe))
  el.r.setAttribute('d', leg(1, p.rx + b.x, p.ry + b.y, p.tr + b.toe))
  el.all.setAttribute(
    'transform',
    `translate(${n(wx)} 0) rotate(${n(rot)} ${n(hx)} ${n(hy - g.H * 0.3)})`,
  )
  const sy = p.squash + breath,
    sx = 1 + (1 - sy) * 0.6
  el.head.setAttribute(
    'transform',
    `translate(${n(hx)} ${n(hy + g.leg * 0.08)}) rotate(${n(lean)}) scale(${(sx * p.grow).toFixed(4)} ${(sy * p.grow).toFixed(4)})`,
  )

  el.skull.setAttribute('d', silhouette((g.solid ??= solid(g)), yaw, pitch))

  // The eyes lie on the front face and foreshorten with it.
  const seen = face * Math.cos(pitch) > 0.03
  el.eyes.setAttribute('opacity', seen ? '1' : '0')
  el.eyes.setAttribute(
    'transform',
    `matrix(${face.toFixed(4)} ${(-edge * Math.sin(pitch)).toFixed(4)} 0 ${Math.cos(pitch).toFixed(4)} ${n(g.deep * edge)} ${n(g.deep * face * Math.sin(pitch))})`,
  )
  if (seen) {
    const open = clamp(p.open, 0, 1.15),
      shut = 1 - smooth(clamp(open / 0.35, 0, 1)),
      glad = clamp(p.happy, 0, 1),
      cy = -g.H * 0.52 + p.gy * 4 - clamp(p.gape, 0, 1) * 6
    const w = mix(mix(g.rx, g.rx * 1.5, shut), g.rx * 1.65, glad),
      h = mix(mix(g.ry * Math.max(open, 0.24), g.rx * 0.38, shut), g.rx * 0.44, glad),
      k = mix(-g.rx * 0.95 * shut, g.rx * 1.35, glad)
    const pairs: [SVGElement, SVGElement, number][] = [
      [el.e1, el.b1, -1],
      [el.e2, el.b2, 1],
    ]
    pairs.forEach(([eye, brow, side]) => {
      const x = side * g.eyeX + p.gx * 5
      eye.setAttribute('d', bean(x, cy, w, h, k))
      const q = w * 1.3,
        inner = cy - h + p.mad * h * 1.25,
        outer = cy - h + p.mad * h * 0.25,
        top = cy - h - 2
      brow.setAttribute(
        'd',
        `M${n(x - q)} ${n(top)}H${n(x + q)}V${n(side < 0 ? inner : outer)}L${n(x - q)} ${n(side < 0 ? outer : inner)}Z`,
      )
      brow.setAttribute('opacity', p.mad > 0.03 && shut < 0.9 ? '1' : '0')
    })
    const gape = clamp(p.gape, 0, 1.1),
      mx = p.gx * 5
    el.mouth.setAttribute(
      'd',
      gape > 0.04 ? bean(mx, MOUTH + gape, mix(7, 17, gape), mix(0.4, 8.5, gape), 0) : '',
    )
    if (food) {
      if (!el.food.childNodes.length) el.food.innerHTML = tabMarkup(food.shade)
      el.food.setAttribute(
        'transform',
        `rotate(${n(food.swing)} ${n(mx)} ${MOUTH}) translate(${n(mx)} ${n(MOUTH + 34 * TAB * (food.left - 0.5))}) rotate(90) scale(${TAB})`,
      )
    } else if (el.food.childNodes.length) el.food.replaceChildren()
  }
  if (party || el.partying) {
    el.partying = party
    flyTabs(el, g.tabs, party, g.ground - 66, headY(g, p, air) - g.H * p.grow)
  }

  if (dot) {
    el.dot.setAttribute('cx', `${n(dot.x)}`)
    el.dot.setAttribute('cy', `${n(dot.y)}`)
  }
  el.dot.setAttribute('opacity', dot ? `${n(clamp(dot.a, 0, 1))}` : '0')

  const k = p.grow,
    u = g.deep * edge * sx * k,
    v = (MOUTH * Math.cos(pitch) + g.deep * face * Math.sin(pitch)) * sy * k
  return [wx + hx + u * c - v * s, hy + u * s + v * c]
}

/** Where the tip of a standing foot is, and how far from the dot's centre the body stands to reach it with a short swing. */
function toeTip(g: Geometry, p: Pose, side: number) {
  const a = (p.yaw * Math.PI) / 180,
    c = Math.cos(a),
    fx = side < 0 ? p.lx : p.rx,
    fy = side < 0 ? p.ly : p.ry,
    tr = side < 0 ? p.tl : p.tr,
    t = ((p.toe + tr) * Math.PI) / 180
  return {
    x:
      60 +
      side * g.hip * 0.96 * c +
      fx * c +
      Math.cos(t) * g.toe * (0.8 * p.face * c + 0.6 * Math.sin(a)),
    y: g.ground - Math.max(fy, Math.sin(t) * g.toe) + Math.sin(t) * g.toe,
  }
}
const AIM = 30 // degrees it turns towards the dot to kick
const reachOf = (g: Geometry) => toeTip(g, { ...STAND, yaw: AIM }, 1).x - 60 + DOT + g.leg / 2 + 9

function setup(el: Parts, g: Geometry) {
  el.l.setAttribute('stroke-width', `${g.leg}`)
  el.r.setAttribute('stroke-width', `${g.leg}`)
  el.dot.setAttribute('r', `${DOT}`)
}

export type StickState =
  | 'asleep'
  | 'waking'
  | 'idle'
  | 'drowsy'
  | 'jumping'
  | 'sulking'
  | 'new'
  | 'reading'
  | 'celebrating'
  | 'roaming'
export interface StickOptions {
  /** Thicker and simpler, for sizes under about 32px. */
  small?: boolean
  /** Where hovering and pressing it works. */
  trigger?: Element
  /** The area whose pointer it watches. */
  follow?: Element
  /** Keeps breathing when idle. Costs a frame loop, so not for small sizes. */
  breathe?: boolean
  /** Seconds without company before it nods off. */
  sleepAfter?: number
  start?: 'sleep' | 'stand'
  onpaint?: () => void
}

export class Stick {
  readonly svg: SVGSVGElement
  readonly el: Parts
  readonly p: Pose
  readonly v: Pose
  state: StickState
  /** Something that moves it about a page: called every step, true while it is busy. */
  rider: ((dt: number) => boolean) | null = null
  food: Food | null = null
  mouth: Point = [60, 57]
  private o: StickOptions & { sleepAfter: number; trigger: Element }
  private g: Geometry
  private to: Pose
  private air = 0
  private vair = 0
  private rot = 0
  private twist = 0
  private party = 0
  private wx = 0
  private phase = 0
  private clock = 0
  private stride = 0
  private tempo = 1
  private full = 0
  private eaten = 0
  private combo = 0
  private landedAt = -1e9
  private launch = 0
  private drive = 0
  private trick: TrickName = 'hop'
  private last?: TrickName
  private bag: TrickName[] = []
  private dot: Dot | null = null
  private trip: { to: number; arrive: () => void } | null = null
  private strike: { side: number; hit: () => void } | null = null
  private flight:
    | (Trick & { t: number; T: number; leg?: 'rise' | 'tuck' | 'ball' | 'reach' })
    | null = null
  private onleave: ((heel: number) => void) | null = null
  private pushing = false
  private windup = false
  private queued = false
  private hover = false
  private pressed = false
  private cursor: { x: number; y: number; at: number } | null = null
  private gaze: Point | null = null
  /** Set by a rider while it is in the air or in someone's hand: no eyes for the cursor then. */
  absorbed = false
  private sulkAt = 0
  private visible = true
  private quietAt = 0
  private raf = 0
  private lost?: number
  private timers = new Set<number>()
  private off = new AbortController()
  private seen?: IntersectionObserver

  constructor(svg: SVGSVGElement, opts: StickOptions = {}) {
    const start = opts.start ?? 'sleep'
    this.o = { sleepAfter: 20, trigger: svg, ...opts }
    this.svg = svg
    this.g = opts.small ? SMALL : REGULAR
    this.el = parts(svg)
    setup(this.el, this.g)
    this.p = { ...POSES[start] }
    this.to = { ...this.p }
    this.v = { ...STAND }
    for (const k of PARAMS) this.v[k] = 0
    this.state = start === 'sleep' ? 'asleep' : 'idle'
    this.paint()
    this.listen()
    if (this.state === 'idle') this.rest()
  }
  /** How far below the top of its box the soles are, out of 120. */
  get sole() {
    return this.g.ground + this.g.leg / 2
  }
  /** Someone is pointing at it, and not just because the cursor was left there. */
  get attended() {
    return this.hover && !!this.cursor && performance.now() - this.cursor.at < 4000
  }
  /** Picked up: the press was not a press. */
  letGo() {
    this.pressed = false
  }
  destroy() {
    this.off.abort()
    this.seen?.disconnect()
    this.visible = false
    cancelAnimationFrame(this.raf)
    clearTimeout(this.lost)
    this.timers.forEach(clearTimeout)
    this.timers.clear()
    this.svg.replaceChildren()
  }

  /* ---- plumbing ---- */
  private after(ms: number, fn: () => void) {
    const t = window.setTimeout(() => {
      this.timers.delete(t)
      fn()
    }, ms)
    this.timers.add(t)
  }
  private script(...beats: [number, () => void][]) {
    let t = 0
    for (const [wait, fn] of beats) this.after((t += wait), fn)
  }
  enter(state: StickState) {
    this.timers.forEach(clearTimeout)
    this.timers.clear()
    this.trip = this.strike = this.onleave = null
    this.tempo = 1
    if (this.party) {
      this.p.yaw += ((this.twist - TAU * Math.round(this.twist / TAU)) * 180) / Math.PI
      this.twist = this.party = this.full = 0
    }
    this.pushing = this.windup = this.queued = false
    this.state = state
  }
  pose(name: keyof typeof POSES | Partial<Pose>, more?: Partial<Pose>) {
    Object.assign(this.to, typeof name === 'string' ? POSES[name] : name, more)
    if (REDUCED.matches) {
      Object.assign(this.p, this.to, { walk: 0 })
      for (const k of PARAMS) this.v[k] = 0
      this.paint()
      return
    }
    this.run()
  }
  paint() {
    const live = this.o.breathe && !REDUCED.matches,
      low = this.state === 'asleep' || this.state === 'sulking'
    const breath = live ? Math.sin(this.clock * (low ? 1.5 : 2.4)) * (low ? 0.032 : 0.008) : 0
    this.mouth = draw(this.el, this.g, this.p, {
      air: this.air,
      phase: this.phase,
      stride: this.stride,
      breath,
      dot: this.dot,
      wx: this.wx,
      rot: this.rot,
      twist: this.twist,
      party: this.party,
      sway:
        live && !low
          ? [0.07 * Math.sin(this.clock * 1.03), 0.035 * Math.sin(this.clock * 1.34 + 1)]
          : undefined,
      food: this.food,
    })
    this.o.onpaint?.()
  }
  run() {
    if (this.raf || !this.visible) return
    let last = performance.now()
    const tick = (now: number) => {
      let left = Math.min(0.05, (now - last) / 1000)
      last = now
      let busy = left <= 0 // asked for in the middle of a frame: no time has passed yet, so go on
      this.gaze = this.look()
      while (left > 0) {
        const dt = Math.min(left, 1 / 240)
        left -= dt
        busy = this.step(dt) || busy
      }
      this.paint()
      this.raf =
        (busy || (this.o.breathe && !REDUCED.matches)) && this.visible
          ? requestAnimationFrame(tick)
          : 0
    }
    this.raf = requestAnimationFrame(tick)
  }
  private step(dt: number) {
    let busy = false
    this.clock += dt
    if (this.full) this.to.grow = this.full
    if (this.food) {
      // slides in with each bite, and hangs from the mouth meanwhile
      const f = this.food
      busy = true
      f.left += (f.to - f.left) * Math.min(1, dt * 20)
      f.swing +=
        (clamp(-this.p.walk * this.p.face * 14 - this.p.tilt * 1.5, -30, 30) +
          Math.sin(this.clock * 7) * 3 -
          f.swing) *
        Math.min(1, dt * 8)
    }
    for (const k of PARAMS) {
      if (k === 'y' && this.pushing) continue
      const [hz, z] = SPRINGS[k] as Point,
        w = hz * TAU * this.tempo,
        d = this.aimed(k) - this.p[k]
      if (Math.abs(d) < 0.002 && Math.abs(this.v[k]) < 0.01) {
        this.p[k] = this.aimed(k)
        this.v[k] = 0
        continue
      }
      this.v[k] += (d * w * w - 2 * z * w * this.v[k]) * dt
      this.p[k] += this.v[k] * dt
      busy = true
    }
    if (this.pushing) {
      // legs drive the body up to exactly the speed it leaves the ground with
      busy = true
      this.v.y += this.drive * dt
      this.p.y += this.v.y * dt
      if (this.p.y >= LEAVES) this.takeOff()
    }
    if (this.strike && this.dot) {
      // the dot only moves once the foot touches it
      busy = true
      const q = toeTip(this.g, this.p, this.strike.side)
      if (Math.hypot(this.dot.x - this.wx - q.x, this.dot.y - q.y) <= DOT + this.g.leg / 2) {
        const { hit } = this.strike
        this.strike = null
        hit()
      }
    }
    if (this.flight) {
      busy = true
      this.fly(dt)
    }
    if (this.party) {
      busy = true
      this.feast(dt)
    } else if (this.air > 0 && !this.flight) {
      busy = true
      this.air = Math.max(0, this.air - dt * 130)
    }
    if (this.rider?.(dt)) busy = true
    else if (this.trip) {
      busy = true
      this.travel(dt)
    } else if (this.p.walk > 0.01) {
      busy = true
      if (this.to.walk) this.stride += (STRIDE - this.stride) * dt * 8
      this.phase += dt * 1.25
    }
    if (this.dot && !this.dot.still) {
      busy = true
      this.rollDot(dt)
    }
    return busy
  }

  /* ---- watching the cursor ---- */
  /** Where to look to see the cursor, from wherever it is now. Null when it has better things to do. */
  private look(): Point | null {
    const c = this.cursor
    if (!c || this.absorbed || this.flight || this.pushing || this.party || this.dot || this.food)
      return null
    const still = performance.now() - c.at
    if (this.state === 'roaming' ? still > ROAMING_GLANCE : this.state !== 'idle' || still > BORED)
      return null
    const r = this.svg.getBoundingClientRect(),
      dx = c.x - (r.left + r.width / 2),
      dy = c.y - (r.top + r.height * 0.35),
      d = Math.max(1, Math.hypot(dx, dy)),
      k = Math.min(1, d / (r.width * 0.8))
    return [(dx / d) * k, (dy / d) * k * 0.9]
  }
  /** What a spring heads for: the pose, except that the head turns to the cursor. */
  private aimed(k: Param) {
    if (this.gaze) {
      if (k === 'gx') return this.gaze[0]
      if (k === 'gy') return this.gaze[1]
      if (k === 'tilt') return this.to.tilt + this.gaze[0] * 3
    }
    return this.to[k]
  }

  /* ---- jumping ---- */
  press() {
    if (this.state === 'sulking') return
    if (this.state === 'asleep') return this.wake()
    if (this.dot && !this.dot.gone) return this.read()
    if (this.flight || this.pushing || this.windup) {
      this.queued = true
      return
    }
    if (REDUCED.matches || !['idle', 'jumping', 'drowsy'].includes(this.state)) return
    this.combo = performance.now() - this.landedAt < COMBO_MS ? this.combo + 1 : 1
    if (this.combo > PATIENCE) return this.sulk()
    this.enter('jumping')
    this.windup = true
    this.pose('crouch', { mad: this.temper() })
    this.after(this.p.y < 0.6 ? 40 : 165, () => {
      this.trick = this.pick()
      this.windup = false
      this.pushOff(TRICKS[this.trick].v * (this.g === SMALL ? 0.8 : 1))
    })
  }
  /** Straightens its legs just hard enough to leave the ground at v. */
  private pushOff(v: number) {
    this.pushing = true
    this.launch = v
    this.v.y = 0
    this.drive = (v / this.g.stand) ** 2 / (2 * Math.max(0.2, LEAVES - this.p.y))
    this.pose({ y: LEAVES, squash: 1.08, toe: 56, gy: -0.8, tilt: 0 })
  }
  /** For a rider: crouches, pushes off at v and hands over the moment the toes leave the ground. */
  leap(v: number, gx: number, crouch: number, onleave: (heel: number) => void) {
    this.pose('crouch', { gx, gy: -0.5 })
    this.after(crouch, () => {
      this.onleave = onleave
      this.pushOff(v)
    })
  }
  /** For a rider: touched down at v. The body keeps falling and the legs catch it. */
  alight(v: number) {
    this.v.y = -v / this.g.stand
    this.v.squash -= 1.6 * Math.min(1.3, v / 330)
    this.pose('stand', { y: 0.62, squash: 0.95, gy: 0.4 })
    this.after(150, () => this.pose('stand'))
  }
  /** For a rider: one step's worth of walking at vx, + is to its right. */
  stroll(vx: number, dt: number) {
    const dir = vx < 0 ? -1 : 1,
      long = STRIDE * clamp(Math.abs(vx) / 80, 0.35, 1)
    this.stride += (long * dir - this.stride) * Math.min(1, dt * 14)
    this.phase += (Math.abs(vx) * dt * STANCE) / (2 * long)
    Object.assign(this.to, {
      walk: 1,
      face: dir,
      knee: 1,
      yaw: 32 * dir,
      tilt: 4 * dir,
      gx: 0.7 * dir,
    })
  }
  private temper() {
    return clamp((this.combo - 2) / (PATIENCE - 2), 0, 1) * 0.85
  }
  /** Never the same twice running. A streak goes through every trick, then ends on the double. */
  private pick(): TrickName {
    if (this.combo === PATIENCE) return 'double'
    if (this.combo === 2 || !this.bag.length)
      this.bag = (['spin', 'front', 'back'] as TrickName[]).sort(() => Math.random() - 0.5)
    if (this.combo <= 1 && this.last !== 'hop') return (this.last = 'hop')
    const i = this.bag[0] === this.last && this.bag.length > 1 ? 1 : 0
    return (this.last = this.bag.splice(i, 1)[0]!)
  }
  private takeOff() {
    const t = TRICKS[this.trick]
    this.pushing = false
    this.vair = this.launch
    this.v.y = 0
    const heel = Math.max(0, Math.sin((this.p.toe * Math.PI) / 180) * this.g.toe)
    this.air = heel
    this.p.y -= heel / this.g.stand // the raised heels become height off the ground
    if (this.onleave) {
      const go = this.onleave
      this.onleave = null
      this.air = 0
      return go(heel)
    }
    this.flight = { ...t, t: 0, T: airTime(this.vair) }
    this.pose('rise', { mad: this.temper() })
  }
  private fly(dt: number) {
    const f = this.flight
    if (!f) return
    f.t += dt
    this.vair -= pull(this.vair) * dt
    this.air += this.vair * dt
    const u = clamp(f.t / f.T, 0, 1),
      leg = u < (f.flip ? 0.12 : 0.26) ? 'rise' : u < (f.flip ? 0.74 : 0.64) ? f.air : 'reach'
    if (leg !== f.leg) {
      f.leg = leg
      Object.assign(this.to, POSES[leg], { mad: this.temper() })
    }
    const turned = u - (0.6 * Math.sin(TAU * u)) / TAU // slow in, fast while tucked, slow out
    this.rot = (f.flip ?? 0) * 360 * turned
    this.twist = (f.spin ?? 0) * TAU * turned
    if (this.vair < 0 && this.air <= 0) this.land()
  }
  private land() {
    const speed = -this.vair / this.g.stand,
      hit = Math.min(1.3, -this.vair / 330),
      f = this.flight!,
      again = this.queued
    this.flight = null
    this.air = this.vair = this.rot = this.twist = 0
    this.landedAt = performance.now()
    this.queued = false
    this.v.y = -speed
    this.v.squash -= 1.6 * hit // the body keeps falling, the legs catch it
    if (this.state !== 'jumping' && this.state !== 'reading') return this.pose('stand')
    this.pose({ ...STAND, y: 0.7, squash: 0.95, gx: 0.3, gy: 0.4, mad: this.temper() })
    if (again) return this.after(90, () => this.press())
    if (this.pressed) return this.pose('crouch', { mad: this.temper() })
    const up = this.hover ? 'tall' : 'stand'
    this.script([150, () => this.pose(up, { mad: this.temper(), gy: 0 })])
    if (f.spin || Math.abs(f.flip ?? 0) > 1)
      this.script(
        [190, () => this.pose({ gx: -0.8, tilt: -4 })],
        [170, () => this.pose({ gx: 0.8, tilt: 4 })],
        [170, () => this.pose({ gx: -0.3, tilt: -1 })],
        [180, () => this.rest()],
      )
    else this.script([330, () => this.blink()], [260, () => this.rest()])
  }
  /** Pushed too far: glares, stamps, turns its back and stays that way. After a while a fresh hover wins it round sooner. */
  private sulk() {
    this.enter('sulking')
    this.sulkAt = performance.now()
    this.combo = 0
    this.pressed = false
    const stamp: [number, () => void][] = [
      [0, () => this.pose({ ly: 15 })],
      [
        130,
        () => {
          this.pose({ ly: 0 })
          this.v.y -= 2
        },
      ],
    ]
    this.pose('fed')
    this.script(
      [420, () => {}],
      ...stamp,
      [190, () => {}],
      ...stamp,
      [330, () => this.pose({ yaw: 180 })],
      [
        420,
        () => {
          this.pose('sulk')
        },
      ],
      [2600, () => this.pose({ yaw: 118 })], // is anyone sorry?
      [800, () => this.pose({ yaw: 180 })], // not sorry enough
      [
        260,
        () => {
          this.v.y -= 2
          this.v.squash -= 0.8
        },
      ],
      [2700, () => this.pose({ yaw: 118 })],
      [750, () => this.forgive()],
    )
  }
  private forgive() {
    this.enter('waking')
    this.pose({ yaw: 0, mad: 0.4, open: 1 })
    this.script(
      [330, () => this.pose('stand', { y: 0.45, gx: 0 })],
      [170, () => this.pose('stand', { gx: 0 })],
      [380, () => this.rest()],
    )
  }

  /* ---- walking ---- */
  private travel(dt: number) {
    const t = this.trip!,
      speed = 84,
      d = t.to - this.wx,
      vx = Math.sign(d)
    this.wx += clamp(d, -speed * dt, speed * dt)
    this.stride += (STRIDE * vx - this.stride) * Math.min(1, dt * 14)
    this.phase += (speed * dt * STANCE) / (2 * STRIDE)
    Object.assign(this.to, { face: vx < 0 ? -1 : 1, knee: 1, yaw: 32 * vx, tilt: 4 * vx })
    if (Math.abs(t.to - this.wx) < 0.05) {
      this.trip = null
      Object.assign(this.to, { walk: 0, knee: 0, yaw: 0 })
      t.arrive()
    }
  }
  /** Steps up to the dot, or back from it, until a short swing of the foot reaches it. */
  private approach(then: (side: number) => void) {
    const dot = this.dot!,
      side = dot.x - 60 - this.wx < 0 ? -1 : 1,
      to = dot.x - 60 - side * reachOf(this.g)
    if (Math.abs(to - this.wx) < 4) return then(side)
    this.pose('walk', { gy: 0.7 })
    this.trip = { to, arrive: () => then(side) }
  }
  /** The parameters of the foot on that side: how far out, how high, how the toe points. */
  private foot(side: number, out: number, up: number, toe: number): Partial<Pose> {
    return side < 0 ? { lx: -out, ly: up, tl: toe } : { rx: out, ry: up, tr: toe }
  }
  /* ---- small habits ---- */
  blink(twice?: boolean) {
    this.pose({ open: 0.15 })
    this.after(90, () => {
      this.pose({ open: 1 })
      if (twice) this.after(150, () => this.blink())
    })
  }
  rest() {
    this.enter('idle')
    this.quietAt = performance.now() + this.o.sleepAfter * 1000
    if (Math.abs(this.wx) > 0.5) {
      if (REDUCED.matches) this.wx = 0
      else {
        this.pose('walk', { gy: 0 })
        this.trip = { to: 0, arrive: () => this.rest() }
        return
      }
    }
    this.pose(this.hover ? 'tall' : 'stand')
    this.habit()
  }
  private habit() {
    this.after(rand(1800, 4600), () => {
      if (this.hover) {
        this.blink()
        return this.habit()
      }
      if (performance.now() > this.quietAt) return this.sleep()
      if (this.look()) {
        this.blink()
        return this.habit()
      }
      const r = Math.random()
      if (r < 0.35) this.blink(r < 0.1)
      else if (r < 0.55) this.glance()
      else if (r < 0.68)
        [0, 210, 420].forEach((t) => {
          this.after(t, () => this.pose({ tr: -30 }))
          this.after(t + 100, () => this.pose({ tr: 0 }))
        })
      else if (r < 0.8) return this.stretch()
      else return this.sit()
      this.after(1400, () => this.habit())
    })
  }

  private glance() {
    const gx = Math.random() < 0.5 ? -0.9 : 1
    this.pose({ gx, gy: rand(-0.4, 0.3), tilt: gx * 2 })
    this.after(rand(700, 1300), () => this.pose({ gx: 0.45, gy: 0, tilt: 0 }))
  }
  private stretch() {
    this.pose({ y: 0.8, squash: 0.96 })
    this.script(
      [260, () => this.pose({ y: 1.16, squash: 1.07, open: 0, toe: 50, gy: -0.6 })],
      [900, () => this.pose('stand')],
      [900, () => this.habit()],
    )
  }
  /** Plops down with its legs out, looks about, wiggles its feet, gets up again. */
  private sit() {
    this.pose({ y: 0.4, gy: 0.5 })
    const wiggle: [number, () => void][] = [
      [260, () => this.pose({ toe: -52 })],
      [170, () => this.pose({ toe: -84 })],
    ]
    this.script(
      [230, () => this.pose('sit')],
      [900, () => this.blink()],
      [rand(700, 1500), () => this.glance()],
      [1900, () => {}],
      ...wiggle,
      ...wiggle,
      [rand(900, 2200), () => this.blink(true)],
      [900, () => this.pose('stand', { y: 0.45 })],
      [240, () => this.pose('stand')],
      [900, () => this.habit()],
    )
  }

  /* ---- life cycle ---- */
  wake(then?: () => void) {
    if (this.state !== 'asleep') return then ? then() : this.rest()
    this.enter('waking')
    this.pose({ open: 0.6, gy: -0.2 })
    this.script(
      [220, () => this.pose('stand', { y: 0.42, gx: 0 })],
      [180, () => this.pose('stand', { gx: 0 })],
      [400, () => this.blink(true)],
      [350, () => (then ? then() : this.rest())],
    )
  }
  sleep() {
    if (this.state === 'asleep' || this.dot || this.flight) return
    this.enter('drowsy')
    this.tempo = 0.4
    this.pose('drowsy')
    this.script(
      [1500, () => this.pose({ y: 0.76, tilt: 9, open: 0.18 })], // nods
      [
        1150,
        () => {
          this.tempo = 1
          this.pose('stand', { open: 1, gx: 0 })
        },
      ], // catches itself
      [
        650,
        () => {
          this.tempo = 0.45
          this.pose({ open: 0.5, gy: 0.4 })
        },
      ],
      [
        900,
        () => {
          this.tempo = 0.3
          this.pose('drowsy', { tilt: 0, y: 0.82, open: 0.4 })
        },
      ],
      [1100, () => this.pose('sleep', { y: 0.34, open: 0.32 })], // folds its legs, slowly
      [1000, () => this.pose('sleep', { open: 0.26 })],
      [
        1100,
        () => {
          this.tempo = 0.6
          this.pose({ squash: 0.95 })
        },
      ], // settles its weight
      [350, () => this.pose({ squash: 1, open: 0 })],
      [
        900,
        () => {
          this.enter('asleep')
          this.wx = 0
          this.pose('sleep')
        },
      ],
    )
  }
  /** All caught up. Open tabs circle it, drop into its head one by one and fill it up; then it squeezes back to size. */
  done() {
    if (
      this.dot ||
      this.flight ||
      this.pushing ||
      this.windup ||
      ['celebrating', 'sulking'].includes(this.state)
    )
      return
    this.wake(() => {
      this.enter('celebrating')
      if (REDUCED.matches) {
        this.pose('stand', { happy: 1 })
        return this.after(1800, () => this.rest())
      }
      this.party = 1e-4
      this.eaten = this.full = 0
      this.pose('stand', { gx: -0.9, gy: -0.3 })
    })
  }
  private feast(dt: number) {
    const t = (this.party += dt),
      turning = clamp((t - 0.35) / 1.05, 0, 1)
    this.twist = smooth(turning) * TAU
    this.air = 7 * Math.sin(Math.PI * turning) // spins once, trying to watch them all
    if (t > 0.35 && t < 1.4) Object.assign(this.to, { gx: 0.3, toe: 40 })
    else if (t >= 1.4 && t < goesIn(0)) Object.assign(this.to, { gx: 0, gy: -1, toe: 0, y: 1 })
    while (this.eaten < this.g.tabs && t >= goesIn(this.eaten)) this.swallow(++this.eaten)
  }
  private swallow(i: number) {
    this.bite(i / this.g.tabs)
    this.pose({ y: 1 - 0.17 * (i / this.g.tabs) }) // heavier each time
    if (i < this.g.tabs) return
    this.party = this.twist = this.air = 0
    this.paint()
    this.gulp(() => this.rest())
  }
  /** One more tab inside: share is how full it is, 0 to 1. It stays that size until it gulps. */
  bite(share: number) {
    this.full = 1 + 0.42 * share
    this.v.y -= 3.2
    this.v.squash -= 1.5
    this.v.grow += 0.5
    this.run()
  }
  /** Nothing in it any more, all at once. */
  empty() {
    this.food = null
    this.full = 0
    this.p.grow = 1
    this.v.grow = 0
    this.pose('stand', { grow: 1 })
  }
  /** Eats the tab in its mouth: three bites, a chew, a swallow. */
  munch(then: () => void) {
    const f = this.food
    if (!f) return then()
    this.pose('stand', { gx: 0, gy: 0.35, gape: 0.1 })
    const beats: [number, () => void][] = [[260, () => {}]]
    for (const left of [0.62, 0.28, 0])
      beats.push(
        [150, () => this.pose({ gape: 0.85, gy: 0.1, y: 1.03 })],
        [
          150,
          () => {
            f.to = left
            this.pose({ gape: 0.06, gy: 0.5, y: 0.94 })
            this.v.squash -= 1.1
          },
        ],
        [70, () => {}],
      )
    beats.push([
      90,
      () => {
        this.food = null
        this.pose({ gape: 0, happy: 0.9, gy: 0.2 })
      },
    ])
    for (let i = 0; i < 3; i++)
      beats.push([120, () => this.pose({ squash: 0.93 })], [120, () => this.pose({ squash: 1.03 })]) // chews
    beats.push(
      [120, () => this.pose({ happy: 0, open: 0.1, squash: 1.05, gy: -0.5 })],
      [240, () => this.pose('stand')],
      [160, then],
    )
    this.script(...beats)
  }
  gulp(then: () => void) {
    this.script(
      [260, () => this.pose({ gy: 0.1, open: 1.15 })], // full
      [420, () => this.pose({ open: 0.1, y: 0.6, gy: 0.5 })], // one big gulp
      [
        340,
        () => {
          this.full = 0
          this.pose('tall', { happy: 1, open: 1, gx: 0, gy: -0.1 })
          this.v.y += 5
        },
      ],
      [1700, then],
    )
  }

  /* ---- something new ---- */
  news() {
    if (this.dot && !this.dot.gone) return
    this.wake(() => {
      this.enter('new')
      const rest = this.g.ground + this.g.leg / 2 - DOT
      if (REDUCED.matches) {
        this.dot = { x: 118, y: rest, vx: 0, vy: 0, rest, a: 1, still: true }
        return this.pose('stand', { gx: 1, gy: 0.8 })
      }
      this.pose('stand', { gx: 0, gy: -1 })
      this.dot = {
        mode: 'fall',
        hits: 0,
        x: 60 + this.wx,
        y: headY(this.g, this.p, 0) - this.g.H - 110,
        vx: 0,
        vy: 0,
        a: 1,
        rest,
      }
      this.run()
    })
  }
  private rollDot(dt: number) {
    const o = this.dot!
    if (o.gone) return this.fadeDot(o, dt)
    if (o.mode === 'fall') return this.dropDot(o, dt)
    if (o.mode === 'roll') return this.rollOffHead(o, dt)
    this.bounceDot(o, dt)
  }
  /** Where the dot is over the head, and how high it lies there. */
  private underDot(o: Dot) {
    const g = this.g,
      lean = Math.tan((this.p.tilt * Math.PI) / 180),
      dx = o.x - 60 - this.wx - g.H * lean,
      reach = g.top + DOT + 1.5,
      off = clamp(Math.abs(dx) - (g.W / 2 - g.top), 0, reach * 0.99),
      drop = Math.sqrt(reach ** 2 - off ** 2),
      top = headY(g, this.p, this.air) - g.H * this.p.squash + g.top
    return { lean, dx, reach, off, slope: off / drop + lean, top, roof: top - drop + dx * lean }
  }
  private flyDot(o: Dot, dt: number) {
    o.vy += GRAVITY * dt
    o.x += o.vx * dt
    o.y += o.vy * dt
  }
  private fadeDot(o: Dot, dt: number) {
    this.flyDot(o, dt)
    o.a -= dt * 1.9
    if (o.a <= 0) this.dot = null
  }
  private dropDot(o: Dot, dt: number) {
    const { roof } = this.underDot(o)
    o.vy += GRAVITY * dt
    o.y += o.vy * dt
    if (o.y < roof || o.vy <= 0) return
    o.y = roof
    o.hits = (o.hits ?? 0) + 1
    if (o.hits > 1) {
      o.mode = 'roll'
      o.vx = 24
      this.pose({ tilt: 7, gx: 0.6 })
      return
    }
    // bonk
    this.v.y -= 6
    this.v.squash -= 2.4
    o.vy *= -0.36
    this.pose({ open: 0.15, gy: -0.3 })
    this.script([170, () => this.pose({ open: 1.1, gy: -1 })])
  }
  private rollOffHead(o: Dot, dt: number) {
    const { dx, reach, off, slope, roof } = this.underDot(o)
    o.vx = Math.min(80, o.vx + ((600 * slope) / (1 + slope * slope) + 10) * dt)
    o.x += o.vx * dt
    o.y = roof
    this.to.gx = clamp(dx / 30, 0, 1)
    if (off <= reach * 0.78) return
    o.mode = 'free'
    o.vy = 90
    o.vx = 40
    this.pose({ tilt: 4, gx: 1, gy: 0.9 })
  }
  private bounceDot(o: Dot, dt: number) {
    this.flyDot(o, dt)
    this.keepOutOfHead(o)
    if (o.y >= o.rest) {
      o.y = o.rest
      o.vy = o.vy > 70 ? -o.vy * 0.48 : 0
      o.vx *= o.vy ? 0.3 : Math.exp(-12 * dt)
    }
    if (o.y !== o.rest || Math.abs(o.vx) >= 3) return
    o.vx = 0
    o.still = true
    const onrest = o.onrest ?? (() => this.wonder())
    o.onrest = null
    onrest()
  }
  /** Slides down the side of the head, not through it. */
  private keepOutOfHead(o: Dot) {
    const { lean, reach, top } = this.underDot(o),
      g = this.g,
      near = o.x - 60 - this.wx - g.H * lean * 0.5,
      isBeside = o.y < headY(g, this.p, this.air) + DOT / 2 && Math.abs(near) < g.W / 2 + DOT
    if (o.vy <= 0 || !isBeside) return
    const up = Math.max(0, top - o.y),
      wall = g.W / 2 - g.top + Math.sqrt(Math.max(0, reach ** 2 - up ** 2)),
      dir = near < 0 ? -1 : 1
    if (Math.abs(near) < wall) o.x += dir * (wall - Math.abs(near))
  }
  /** What is that? Looks, blinks, and keeps an eye on it. */
  private wonder() {
    if (this.state !== 'new') return
    this.pose('stand', { gx: 1, gy: 0.9, tilt: 4 })
    this.script([500, () => this.blink(true)], [500, () => this.guard()])
  }
  private guard() {
    this.pose('stand', { gx: 1, gy: 0.6 })
    this.after(rand(1600, 2600), () => {
      this.pose({ gx: 0, gy: 0 })
      this.blink()
      this.after(rand(900, 1600), () => this.guard())
    })
  }
  /** The new thing was opened: boots the dot away and goes back to normal. */
  read() {
    if (!this.dot || this.dot.gone) return
    this.enter('reading')
    if (REDUCED.matches) {
      this.dot = null
      return this.rest()
    }
    this.dot.onrest = null
    this.approach((side) => {
      // Weight on the far leg, foot back, then through the dot. It flies when the toe meets it.
      this.pose('stand', {
        yaw: AIM * side,
        knee: 1,
        face: side,
        gx: 0.6 * side,
        gy: 0.9,
        y: 0.9,
        x: -3 * side,
        tilt: 5 * side,
        ...this.foot(side, -20, 12, 40),
      })
      this.after(280, () => {
        this.tempo = 1.7
        this.pose({ y: 0.93, tilt: -5 * side, ...this.foot(side, 28, 3, -12) })
        this.strike = {
          side,
          hit: () => {
            Object.assign(this.dot!, { still: false, gone: true, vx: 250 * side, vy: -430, a: 1.4 })
            this.tempo = 1.2
            this.pose({ tilt: -9 * side, gy: -0.7, ...this.foot(side, 30, 25, -30) })
            this.script(
              [
                330,
                () => {
                  this.tempo = 1
                  this.pose(this.hover ? 'tall' : 'stand')
                },
              ],
              [320, () => this.rest()],
            )
          },
        }
      })
    })
  }

  /* ---- pointer ---- */
  private listen() {
    const signal = this.off.signal
    const on = (el: EventTarget, type: string, fn: (e: PointerEvent) => void) =>
      el.addEventListener(type, fn as EventListener, { signal })
    const t = this.o.trigger
    const gone = () => {
      clearTimeout(this.lost)
      this.lost = window.setTimeout(() => {
        this.cursor = null
        this.run()
      }, 350)
    }
    const aim = (e: PointerEvent) => {
      this.cursor = { x: e.clientX, y: e.clientY, at: performance.now() }
      this.quietAt = this.cursor.at + this.o.sleepAfter * 1000
      clearTimeout(this.lost)
      this.lost = window.setTimeout(() => this.run(), BORED + 50) // then its eyes drift back
      if (this.state === 'asleep') this.wake()
      else if (this.state === 'drowsy') this.rest()
      else this.run()
    }
    on(t, 'pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return
      this.hover = true
      if (this.state === 'sulking') {
        if (performance.now() - this.sulkAt > GRUDGE) this.forgive()
      } else if (this.state === 'asleep') this.wake()
      else if (this.state === 'drowsy' || (this.state === 'idle' && !this.trip)) this.rest()
    })
    on(t, 'pointerleave', () => {
      const held = this.pressed
      this.hover = this.pressed = false
      if (this.state === 'idle' && !this.trip) this.pose('stand')
      if (held && !this.flight && !this.pushing && !this.windup) this.rest()
    })
    on(t, 'pointerdown', () => {
      if (REDUCED.matches || this.dot || this.trip || !['idle', 'jumping'].includes(this.state))
        return
      this.pressed = true
      if (!this.flight && !this.pushing && !this.windup) {
        this.timers.forEach(clearTimeout)
        this.timers.clear()
        this.landedAt = performance.now() - this.landedAt < COMBO_MS ? 1e15 : -1e9
        this.pose('crouch', { mad: this.landedAt > 0 ? this.temper() : 0 })
      }
    })
    on(t, 'pointerup', () => {
      this.pressed = false
      this.press()
    })
    on(t, 'pointercancel', () => {
      if (this.pressed) {
        this.pressed = false
        if (!this.flight && !this.pushing && !this.windup) this.rest()
      }
    })
    const area = this.o.follow ?? t
    on(area, 'pointermove', (e) => {
      if (e.pointerType === 'mouse') aim(e)
    })
    on(area, 'pointerleave', gone)
    on(document.documentElement, 'pointerleave', gone)
    on(window, 'blur', gone)
    this.seen = new IntersectionObserver(([e]) => {
      // One that moves about has to go on when it leaves the window, or it would never come back.
      this.visible = e!.isIntersecting || (!!this.rider && e!.boundingClientRect.width > 0)
      if (this.visible) this.run()
    })
    this.seen.observe(this.svg)
  }
}

/** Only Stick itself takes the pointer, and poking it must not take the focus from the card it is on. */
export function pokeable(svg: SVGSVGElement, rig: Stick, signal: AbortSignal) {
  svg.style.pointerEvents = 'none'
  Object.assign(rig.el.all.style, { pointerEvents: 'auto', cursor: 'pointer' })
  svg.addEventListener('mousedown', (e) => e.preventDefault(), { signal })
}
