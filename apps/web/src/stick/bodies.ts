/* Just enough physics for a handful of boxes: they tumble, bounce, slide, lean and pile up. */

export interface Box {
  x: number
  y: number
  /** Half its width and height. */
  hw: number
  hh: number
  /** In radians. */
  angle: number
}
export interface Body extends Box {
  vx: number
  vy: number
  spin: number
  /** Lies still: holds others up without being moved by them. */
  asleep: boolean
}
type Vec = [number, number]
interface Touch {
  a: Body | null
  b: Body
  nx: number
  ny: number
  x: number
  y: number
  depth: number
}
interface Joint extends Touch {
  push: number
  drag: number
  bounce: number
}

const GRIP = 0.55
const BOUNCE = 0.3
const SLOP = 0.4 // they may sink into each other this much, which keeps piles calm
const ROUNDS = 10

const mass = (b: Body | null) => (!b || b.asleep ? 0 : 1)
const inertia = (b: Body | null) => (!b || b.asleep ? 0 : 3 / (b.hw * b.hw + b.hh * b.hh))

/** Corners, clockwise on screen from the top left. */
function corners({ x, y, hw, hh, angle }: Box): Vec[] {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return (
    [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ] as Vec[]
  ).map(([u, v]) => [x + u * c - v * s, y + u * s + v * c])
}
/** Which way side i faces. */
function facing(p: Vec[], i: number): Vec {
  const [x0, y0] = p[i]!
  const [x1, y1] = p[(i + 1) % 4]!
  const d = Math.hypot(x1 - x0, y1 - y0)
  return [(y1 - y0) / d, (x0 - x1) / d]
}
/** The side of p that q is least deep behind. */
function side(p: Vec[], q: Vec[]) {
  let best = { i: 0, gap: -Infinity }
  for (let i = 0; i < 4; i++) {
    const [nx, ny] = facing(p, i)
    const [x, y] = p[i]!
    const gap = Math.min(...q.map(([u, v]) => (u - x) * nx + (v - y) * ny))
    if (gap > best.gap) best = { i, gap }
  }
  return best
}
/** Keeps the part of a line that is not beyond a point in that direction. */
function clip([p, q]: [Vec, Vec], [nx, ny]: Vec, [x, y]: Vec): [Vec, Vec] | null {
  const a = (p[0] - x) * nx + (p[1] - y) * ny
  const b = (q[0] - x) * nx + (q[1] - y) * ny
  if (a > 0 && b > 0) return null
  if (a <= 0 && b <= 0) return [p, q]
  const u = a / (a - b)
  const cut: Vec = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]
  return a > 0 ? [cut, q] : [p, cut]
}
/** Where two boxes touch; the normal points from a to b. */
function touches(boxA: Box, b: Body, a: Body | null): Touch[] {
  if (
    Math.abs(boxA.x - b.x) > boxA.hw + boxA.hh + b.hw + b.hh ||
    Math.abs(boxA.y - b.y) > boxA.hw + boxA.hh + b.hw + b.hh
  )
    return []
  const p = corners(boxA)
  const q = corners(b)
  const ofA = side(p, q)
  const ofB = side(q, p)
  if (ofA.gap > 0 || ofB.gap > 0) return []
  const flip = ofB.gap > ofA.gap + 0.1
  const [flat, other, i] = flip ? [q, p, ofB.i] : [p, q, ofA.i]
  const n = facing(flat, i)
  let against = 0
  let least = Infinity
  for (let j = 0; j < 4; j++) {
    const m = facing(other, j)
    const dot = m[0] * n[0] + m[1] * n[1]
    if (dot < least) {
      least = dot
      against = j
    }
  }
  const from = flat[i]!
  const to = flat[(i + 1) % 4]!
  const along: Vec = [-n[1], n[0]]
  let line: [Vec, Vec] | null = [other[against]!, other[(against + 1) % 4]!]
  line = clip(line, along, to)
  line = line && clip(line, [-along[0], -along[1]], from)
  if (!line) return []
  const way = flip ? -1 : 1
  return line
    .map(([x, y]) => ({ x, y, depth: -((x - from[0]) * n[0] + (y - from[1]) * n[1]) }))
    .filter((t) => t.depth > 0)
    .map((t) => ({ a, b, nx: n[0] * way, ny: n[1] * way, ...t }))
}

/** How fast b moves against a where they touch. */
function slip({ a, b, x, y }: Touch): Vec {
  return [
    b.vx - b.spin * (y - b.y) - (a ? a.vx - a.spin * (y - a.y) : 0),
    b.vy + b.spin * (x - b.x) - (a ? a.vy + a.spin * (x - a.x) : 0),
  ]
}
/** What it takes to change that speed in some direction. */
function weight({ a, b, x, y }: Touch, nx: number, ny: number) {
  const arm = (o: Body | null) => (o ? (x - o.x) * ny - (y - o.y) * nx : 0)
  return mass(a) + mass(b) + arm(a) ** 2 * inertia(a) + arm(b) ** 2 * inertia(b)
}
function shove({ a, b, x, y }: Touch, px: number, py: number) {
  for (const [o, way] of [
    [a, -1],
    [b, 1],
  ] as const) {
    if (!o || o.asleep) continue
    o.vx += px * way
    o.vy += py * way
    o.spin += ((x - o.x) * py - (y - o.y) * px) * inertia(o) * way
  }
}

/** Moves them on by dt. Tells how hard something hit one that was asleep, and which ones touch anything. */
export function step(bodies: Body[], walls: (b: Body) => Box[], dt: number) {
  const joints: Joint[] = []
  const touching = new Set<Body>()
  let jolt = 0
  const add = (t: Touch) => {
    const [vx, vy] = slip(t)
    const speed = vx * t.nx + vy * t.ny
    if (t.a?.asleep || t.b.asleep) jolt = Math.max(jolt, -speed)
    if (t.a) touching.add(t.a)
    touching.add(t.b)
    joints.push({ ...t, push: 0, drag: 0, bounce: speed < -70 ? -speed * BOUNCE : 0 })
  }
  bodies.forEach((b, i) => {
    if (!b.asleep) for (const wall of walls(b)) touches(wall, b, null).forEach(add)
    for (const a of bodies.slice(0, i)) if (!a.asleep || !b.asleep) touches(a, b, a).forEach(add)
  })
  for (let r = 0; r < ROUNDS; r++)
    for (const j of joints) {
      const [vx, vy] = slip(j)
      const push = Math.max(
        0,
        j.push + (j.bounce - (vx * j.nx + vy * j.ny)) / weight(j, j.nx, j.ny),
      )
      shove(j, j.nx * (push - j.push), j.ny * (push - j.push))
      j.push = push
      const [ux, uy] = slip(j)
      const most = GRIP * push
      const wants = j.drag - (ux * -j.ny + uy * j.nx) / weight(j, -j.ny, j.nx)
      const drag = Math.min(most, Math.max(-most, wants))
      shove(j, -j.ny * (drag - j.drag), j.nx * (drag - j.drag))
      j.drag = drag
    }
  for (const b of bodies)
    if (!b.asleep) {
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.angle += b.spin * dt
    }
  for (const { a, b, nx, ny, depth } of joints) {
    const out = (Math.max(0, depth - SLOP) * 0.25) / (mass(a) + mass(b))
    if (a && !a.asleep) {
      a.x -= nx * out
      a.y -= ny * out
    }
    if (!b.asleep) {
      b.x += nx * out
      b.y += ny * out
    }
  }
  return { jolt, touching }
}
