import { type Body, type Box, step } from './bodies'
import { type Flight, GRAVITY, LEAP, Mover, type Point, type Prey, type Shelf } from './mover'
import { clamp, mix, rand, REDUCED, SHADES, smooth, TAB, tabMarkup } from '@linkly/ui/stick/rig'

/* Stick at large on the sign-in page: open tabs rain down and pile up, it eats them one by one, and it minds the form. */

const NS = 'http://www.w3.org/2000/svg'
const MOUTH = 63 // in its own units, above the sole
const FULL = 5 // tabs before it has to swallow hard
const BURST = 8 // tabs before it bursts, if someone goes on feeding it
const SPILLED = 6 // tabs that come back out when it does
const BITS = 16 // pieces of it that fly off, the first few of them long: its legs
const LONG_BITS = 4
const ENOUGH = 3 // rounds of eating for someone who is not looking
const SWELL = 0.75 // seconds it takes to
const PILE = 20 // how much higher each tab lies on another one
const REACH = 0.72 * LEAP + MOUTH // how high above its feet it catches one
const LOW = MOUTH + 45 // below this there is no jumping for it
const PUSH = 0.16 // seconds its legs take to push off
const CHEW = 0.17 // seconds a bite, when it eats out of someone's hand

export interface Room {
  x0: number
  y0: number
  x1: number
  y1: number
}
export interface Stage {
  width: number
  floor: Shelf
  /** The headline, if it is on screen. */
  headline?: Shelf
  /** Tops of the fields, buttons and heading of the form, lowest first. */
  form: Shelf[]
  /** Where tabs may come down. */
  rooms: Room[]
}
export interface RoamerOptions {
  size: number
  tabs: number
  /** An svg over the page for the tabs. */
  sky: SVGSVGElement
  stage: () => Stage
  /** What to look at while someone types; null to look away. */
  watch: () => { x: number; y: number } | null
}

type Way = 'jump' | 'run' | 'wall' | 'head' | 'pounce' | 'peck'
/** On its way down: the air slows it and sways it a little. */
interface Falling {
  x: number
  y: number
  vx: number
  vy: number
  clock: number
  lane: number
  fall: number
}
interface Tab extends Falling, Body {
  el: SVGGElement
  shade: number
  wait: number
  alpha: number
  /** Seconds since it first hit something; the air no longer matters then. */
  down: number
  /** Seconds it has not moved. */
  calm: number
  mode: 'fall' | 'lie' | 'hat' | 'tossed' | 'pinned' | 'caught'
  /** How far off the middle of its head it sits. */
  off: number
  caught: number
  from: [number, number, number]
}
/** A bit of Stick, after it burst. */
interface Bit {
  el: SVGElement
  x: number
  y: number
  vx: number
  vy: number
  turn: number
  spin: number
  left: number
}
interface Plan {
  spot: Shelf
  x: number
  y: number
  rise: number
  dir: number
  start: number
  side: -1 | 1
}

export class Roamer extends Mover {
  private stage: Stage
  private tabs: Tab[] = []
  private wanted: Tab | null = null
  private made = 0
  private eaten = 0
  private rounds = 0
  private bits: Bit[] = []
  private swell: number | null = null // seconds into bursting
  private gone = false
  private pace = 150
  private lastWay?: Way
  private typedAt = -1e9
  private cheering = false
  private snack: number | null = null // seconds into eating one while it is carried about

  constructor(
    svg: SVGSVGElement,
    private o: RoamerOptions,
  ) {
    super(svg, o.size)
    svg.style.position = 'absolute'
    this.stage = o.stage()
    for (let i = 0, wait = 0.5; i < o.tabs; i++, wait += rand(0.25, 0.8)) this.addTab(wait)
    const on = this.stage.headline ?? this.stage.floor
    this.start(on, mix(on.x0, on.x1, 0.5))
  }
  override destroy() {
    super.destroy()
    this.o.sky.replaceChildren()
  }

  /* ---- this page ---- */
  protected width() {
    return this.stage.width
  }
  protected floor() {
    return this.stage.floor
  }
  protected override origin(): Point {
    const r = this.svg.parentElement!.getBoundingClientRect()
    return [r.left, r.top]
  }
  protected override distracted() {
    return this.poked || (this.typing() && !this.inForm())
  }
  protected override missing() {
    return this.stage.floor
  }
  protected override onstep(dt: number) {
    for (const t of this.tabs) this.drift(t, dt)
    this.settle(dt)
    for (const b of this.bits) this.scatter(b, dt)
    if (this.swell !== null) this.bloat(dt)
    else if (!this.gone) this.feed(dt)
  }
  protected override oninterrupt() {
    for (const t of this.tabs) if (t.mode === 'tossed' || t.mode === 'pinned') this.free(t)
    this.gape = 0
  }

  /* ---- told from outside ---- */
  /** The page changed shape. */
  measure() {
    const s = (this.stage = this.o.stage()),
      all = this.shelves()
    this.on =
      all.find((q) => q.id === this.on.id) ?? (this.inForm() ? s.form.at(-1) : undefined) ?? s.floor
    this.x = clamp(this.x, this.on.x0, this.on.x1)
    for (const t of this.tabs)
      if (REDUCED.matches) {
        ;[t.x, t.y] = this.air(t)
        this.show(t)
      } else if (t.mode === 'fall' && !this.ground(t.lane, t.y)) this.renew(t, 0)
    this.rouse()
    this.place()
  }
  typed() {
    this.typedAt = performance.now()
    this.rounds = 0
  }
  cheer() {
    this.cheering = true
    this.typedAt = -1e9
  }

  /* ---- where it is ---- */
  protected shelves() {
    const s = this.stage
    return [...(s.headline ? [s.headline] : []), ...s.form, s.floor]
  }
  private inForm(id = this.on.id) {
    return id.startsWith('form')
  }
  private mouth() {
    return this.out(this.rig.mouth)
  }
  private roof(): Point {
    return this.out([60, this.rig.mouth[1] - 41 * this.rig.p.grow])
  }
  private typing() {
    return performance.now() - this.typedAt < 3500
  }

  /* ---- tabs: they come down like snow, one for each it has eaten, and pile up until it gets to them ---- */
  /** Opens up as the tab gets near and shuts on it when they meet. */
  protected override pass(prey: Prey, f: Flight) {
    const t = prey as Tab
    if (t.mode !== 'fall') return
    const d = this.gap(t)
    if (d < 70 * this.k) this.rig.pose({ gape: 1 })
    if (d < 12 * this.k) this.take(t)
    f.near = Math.min(f.near, d)
  }
  /** From its mouth to the edge of the tab. */
  private gap(t: Tab) {
    const [x, y] = this.mouth(),
      s = TAB * this.k
    return Math.hypot(
      Math.max(0, Math.abs(x - t.x) - 17 * s),
      Math.max(0, Math.abs(y - t.y) - 11 * s),
    )
  }

  private air(near?: Tab): Point {
    const rooms = this.stage.rooms
    let best: Point = [this.stage.width / 4, 120],
      far = -1
    for (let i = 0; i < 10 && rooms.length; i++) {
      const r = rooms[Math.floor(Math.random() * rooms.length)]!,
        x = rand(r.x0, r.x1),
        y = rand(r.y0, r.y1)
      const gap =
        Math.min(
          400,
          ...this.tabs.filter((t) => t !== near).map((t) => Math.hypot(t.x - x, (t.y - y) * 1.3)),
        ) + rand(0, 60)
      if (gap > far) {
        far = gap
        best = [x, y]
      }
    }
    return best
  }
  /** What is under a place in the air. */
  private ground(x: number, y: number) {
    return this.under(x, y)?.y
  }
  /** Where a tab on that line comes to lie. */
  private rest(b: Falling) {
    const on = this.under(b.x, b.y - 30, 30)
    if (!on) return this.stage.floor.y + 60 // past everything, and out
    let y = on.y - 11 * TAB * this.k
    for (const q of this.tabs)
      if (q !== b && q.mode === 'lie' && this.above(b, q)) y = Math.min(y, q.y - PILE * this.k)
    return y
  }
  private above(b: Falling, q: Falling) {
    return Math.abs(q.x - b.x) < 27 * this.k && b.y < q.y - PILE * 0.8 * this.k
  }
  /** Somewhere to come down: anywhere, or about where another one is. */
  private lane(): Point | undefined {
    const { rooms } = this.stage,
      top = -30,
      on = this.tabs.filter((t) => t.mode === 'lie' || t.mode === 'fall')
    for (let i = 0; i < 14 && rooms.length; i++) {
      const r = rooms[Math.floor(Math.random() * rooms.length)]!,
        by = on[Math.floor(Math.random() * on.length)],
        x = by && Math.random() < 0.5 ? by.lane + rand(-16, 16) * this.k : rand(r.x0, r.x1)
      if (this.ground(x, top) !== undefined) return [x, top]
    }
  }
  /** One more on its way down. */
  private addTab(wait: number) {
    const el = document.createElementNS(NS, 'g'),
      shade = SHADES[this.made++ % SHADES.length]!,
      still = REDUCED.matches
    el.innerHTML = tabMarkup(shade)
    el.style.cursor = 'pointer'
    this.o.sky.append(el)
    const from = still ? this.air() : this.lane(),
      [x, y] = from ?? [0, 0],
      t: Tab = {
        el,
        shade,
        x,
        y,
        vx: 0,
        vy: 0,
        clock: rand(0, 40),
        wait: from ? wait : Infinity,
        alpha: still && from ? 1 : 0,
        lane: x,
        fall: rand(230, 330) * Math.max(0.75, this.k),
        hw: 17 * TAB * this.k,
        hh: 11 * TAB * this.k,
        angle: still ? 0 : rand(-0.45, 0.45),
        spin: rand(-0.8, 0.8),
        asleep: false,
        down: 0,
        calm: 0,
        mode: 'fall',
        off: 0,
        caught: 0,
        from: [0, 0, 0],
      }
    el.addEventListener(
      'pointerup',
      () => {
        if (t.mode !== 'fall' && t.mode !== 'lie') return
        this.wanted = t
        this.rounds = 0
        this.free(t)
        t.down = 0
        t.vx = rand(-60, 60)
        t.vy = -460 * this.k
        t.spin = rand(3, 7) * (Math.random() < 0.5 ? -1 : 1)
        this.rouse()
      },
      { signal: this.off.signal },
    )
    this.tabs.push(t)
    this.show(t)
    return t
  }
  private bin(t: Tab) {
    t.el.remove()
    this.tabs = this.tabs.filter((q) => q !== t)
    if (this.wanted === t) this.wanted = null
    this.rouse()
  }
  /** This one is gone; another sets off. */
  private renew(t: Tab, wait = rand(0.2, 1.8)) {
    this.bin(t)
    if (this.tabs.length < this.o.tabs) this.addTab(wait)
  }
  private drift(t: Tab, dt: number) {
    if ((t.wait -= dt) > 0) return
    t.clock += dt
    t.alpha = Math.min(1, t.alpha + dt * 4)
    if (t.mode === 'caught') return this.carryIn(t, dt)
    if (t.mode === 'fall' || t.mode === 'lie') return
    if (t.mode === 'tossed') {
      t.vy += GRAVITY * 0.55 * this.k * dt
      t.x += t.vx * dt
      t.y += t.vy * dt
      t.angle += 7.3 * dt
      return this.show(t)
    }
    if (t.mode === 'hat') {
      if (!this.grounded) return this.free(t) // slips off
      const [x, y] = this.roof()
      t.x = x + t.off
      t.y = y - 7 * this.k
    }
    const flat = Math.round(t.angle / Math.PI) * Math.PI
    t.angle += (flat - t.angle) * Math.min(1, dt * 14)
    this.show(t)
  }
  /** The ones nobody holds fall, bump into each other and come to rest. */
  private settle(dt: number) {
    const loose = this.tabs.filter((t) => t.wait <= 0 && (t.mode === 'fall' || t.mode === 'lie'))
    if (REDUCED.matches || loose.every((t) => t.asleep)) return
    const { width, headline, floor } = this.stage,
      // Things to stand on hold up what comes from above and let through what comes from below.
      ledges = [headline, floor].flatMap((s) =>
        s
          ? [{ x: (s.x0 + s.x1) / 2, y: s.y + 40, hw: (s.x1 - s.x0) / 2 + 26, hh: 40, angle: 0 }]
          : [],
      ),
      ends: Box[] = [-100, width + 100].map((x) => ({
        x,
        y: floor.y / 2,
        hw: 100,
        hh: 5000,
        angle: 0,
      })),
      walls = (b: Body) => [...ends, ...ledges.filter((l) => b.y < l.y - l.hh)],
      n = Math.max(1, Math.ceil(dt * 120)),
      h = dt / n
    for (let i = 0; i < n; i++) {
      const high = loose.map((t) => t.y)
      for (const t of loose) if (!t.asleep) this.pull(t, h)
      const { jolt, touching } = step(loose, walls, h)
      if (jolt > 90) this.rouse()
      loose.forEach((t, j) => {
        if (t.asleep) return
        if (touching.has(t)) t.down ||= h
        if (t.down) {
          // Loses its swing the longer it takes to lie down.
          t.down += h
          t.spin *= 1 - Math.min(0.5, (0.8 + t.down) * h)
          t.vx *= 1 - Math.min(0.5, 0.5 * t.down * h)
        }
        const speed = Math.hypot(t.vx, t.vy) + Math.abs(t.spin) * t.hw
        t.calm = touching.has(t) && speed < 16 ? t.calm + h : 0
        if (t.calm > 0.12 && t.down < 5 && Math.abs(Math.sin(t.angle)) > 0.8) {
          // Stood on its end for a moment, and over it goes.
          t.spin = Math.random() < 0.5 ? -5.8 : 5.8
          t.vx = t.spin * t.hw
          t.calm = 0
        } else if (t.calm > 0.25) {
          t.asleep = true
          t.mode = 'lie'
          t.lane = t.x
          t.vx = t.vy = t.spin = 0
        } else if (t.mode === 'lie' && speed > 80) t.mode = 'fall'
        if (t.mode === 'fall') this.bonk(t, high[j]!)
      })
    }
    for (const t of loose)
      if (t.y > floor.y + 60) this.renew(t)
      else this.show(t)
  }
  /** Came down right on its head? */
  private bonk(t: Tab, before: number) {
    const [x, y] = this.roof(),
      top = y - 7 * this.k
    if (!this.grounded || this.gone || t.down || before >= top || t.y < top) return
    if (Math.abs(t.x - x) > 26 * this.k || this.hat()) return
    t.mode = 'hat'
    t.off = t.x - x
    t.vx = t.vy = t.spin = 0
  }
  /** Something moved: what lies about has to find its balance again. */
  private rouse() {
    for (const t of this.tabs)
      if (t.asleep) {
        t.asleep = false
        t.calm = 0
      }
  }
  private hat() {
    return this.tabs.find((t) => t.mode === 'hat')
  }
  /** What gravity and the air do to its speed. */
  private pull(b: Falling & { down?: number; spin?: number }, dt: number) {
    b.vy += GRAVITY * this.k * (1 - Math.max(0, b.vy) / b.fall) * dt
    if (b.down) return
    const sway = Math.cos(b.clock * 2.4) * 34 + clamp((b.lane - b.x) * 0.5, -60, 60)
    b.vx += (sway - b.vx) * Math.min(1, dt * 2.5)
  }
  /** Where the tab will be in so many seconds, or once it is that low. */
  private ahead(t: Tab, secs: number, low = Infinity) {
    const { x, y, vx, vy, clock, lane, fall, down } = t,
      b = { x, y, vx, vy, clock, lane, fall, down },
      end = Math.min(low, this.rest(t)),
      dt = 1 / 60
    let at = 0
    for (; at < secs && b.y < end; at += dt) {
      b.clock += dt
      this.pull(b, dt)
      b.x += b.vx * dt
      b.y += b.vy * dt
    }
    return { x: b.x, y: b.y, at }
  }
  private show(t: Tab, x = t.x, y = t.y, turn = (t.angle * 180) / Math.PI) {
    t.el.setAttribute(
      'transform',
      `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${(TAB * this.k).toFixed(3)})`,
    )
    t.el.setAttribute('opacity', t.alpha.toFixed(2))
  }
  private take(t: Tab) {
    t.mode = 'caught'
    const turn = (t.angle * 180) / Math.PI
    t.from = [t.x, t.y, ((turn % 180) + 180) % 180]
    this.rouse()
    this.rig.pose({ gape: 0.1 })
  }
  /** The teeth are shut on it: it swings down from the mouth. */
  private carryIn(t: Tab, dt: number) {
    t.caught += dt / 0.11
    const u = smooth(Math.min(1, t.caught)),
      [u0, v0] = this.rig.mouth,
      [x, y] = this.out([u0, v0 + 17 * TAB])
    this.show(t, mix(t.from[0], x, u), mix(t.from[1], y, u), mix(t.from[2], 90 + this.ang, u))
    if (t.caught < 1) return
    this.renew(t)
    this.rig.food = { left: 1, to: 1, swing: 0, shade: t.shade }
  }
  /** Carried or thrown about, it snaps up every tab it passes and eats it on the go. */
  private feed(dt: number) {
    const { food } = this.rig
    if (food && (this.loose || this.snack !== null)) {
      const t = (this.snack = (this.snack ?? 0) + dt),
        bites = Math.floor(t / CHEW)
      food.to = Math.min(food.to, [1, 0.62, 0.28, 0][Math.min(3, bites)]!)
      this.open(t % CHEW < CHEW * 0.55 && bites < 3 ? 0.8 : 0.06)
      if (t < CHEW * 3.6) return
      this.rig.food = null
      this.snack = null
      this.open(0)
      return this.fed()
    }
    if (!this.loose || this.tabs.some((t) => t.mode === 'caught')) return
    const near = this.tabs
      .filter((t) => t.wait <= 0 && t.alpha > 0.3 && t.mode !== 'hat')
      .map((t) => ({ t, d: this.gap(t) }))
      .sort((a, b) => a.d - b.d)[0]
    this.open(near && near.d < 80 * this.k ? 1 : 0)
    if (!near || near.d > 22 * this.k) return
    this.take(near.t)
    this.gape = 0.1
  }
  private open(gape: number) {
    if (gape === this.gape) return
    this.gape = gape
    this.rig.pose({ gape })
  }

  /* ---- ways to catch one ---- */
  private under(x: number, y: number, slack = 1) {
    return [this.stage.headline, this.stage.floor]
      .filter((s): s is Shelf => !!s && s.y > y && x >= s.x0 - slack && x <= s.x1 + slack)
      .sort((a, b) => a.y - b.y)[0]
  }
  /** What it can stand on right by the left or right side of the window. */
  private beside(side: -1 | 1) {
    const { headline, floor, width } = this.stage
    return [headline, floor].find((s) => !!s && (side < 0 ? s.x0 < 200 : s.x1 > width - 220))
  }
  private async hunt(t: Tab) {
    const k = this.k,
      mouth = MOUTH * k,
      spot = this.under(t.x, t.y, 30) ?? this.on
    // It keeps coming down meanwhile, so it is caught where it will be by then.
    const x = clamp(t.lane, spot.x0, spot.x1),
      soon = 0.8 + Math.abs(x - this.x) / (this.pace * k),
      y = clamp(t.y + t.fall * soon + rand(0, 90) * k, spot.y - REACH * k, spot.y - LOW * k),
      rise = spot.y - mouth - y
    const side = x < this.stage.width / 2 ? -1 : 1,
      off = side < 0 ? x : this.stage.width - x,
      long = Math.min(95 * k + rise * 0.35, 170)
    const { headline, floor } = this.stage
    const base = this.beside(side)
    const ways: Way[] = ['jump', 'head']
    // A running jump needs room to run up on one side and somewhere to come down on the other.
    let dir = x - spot.x0 > spot.x1 - x ? 1 : -1,
      start = x - dir * long
    const lands = (d: number) =>
      [headline, floor].some((s) => !!s && x + d * long > s.x0 - 24 && x + d * long < s.x1 + 24)
    if (Math.min(spot.x1 - start, start - spot.x0) < 30 || !lands(dir)) {
      dir = -dir
      start = x - dir * long
    }
    if (Math.min(spot.x1 - start, start - spot.x0) >= 30 && lands(dir)) ways.push('run', 'run')
    if (off > 120 * k && off < 330 && !!base && base.y - y < 440 * k) ways.push('wall', 'wall')
    // On the ground, or too low to jump for.
    if (t.mode === 'lie' || t.y + t.fall * soon > spot.y - LOW * k) {
      ways.splice(0, ways.length, 'peck', 'peck')
      if (spot.x1 - spot.x0 > 230 * k && t.y > spot.y - (11 * TAB + 6) * k) ways.push('pounce')
    }
    const fresh = ways.filter((w) => w !== this.lastWay),
      way = fresh[Math.floor(Math.random() * fresh.length)] ?? ways[0]!
    this.lastWay = way
    const plan: Plan = { spot, x, y, rise, dir, start, side }
    const acts: Record<Way, () => Promise<boolean>> = {
      jump: () => this.jump(t, plan),
      run: () => this.run(t, plan),
      wall: () => this.wall(t, plan),
      head: () => this.head(t, plan),
      pounce: () => this.pounce(t, plan),
      peck: () => this.peck(t, plan),
    }
    if (await acts[way]()) await this.eat()
  }
  /** Falls on from where it is. */
  private free(t: Tab) {
    const { headline, floor } = this.stage,
      off = (q: Shelf) => Math.abs(clamp(t.x, q.x0, q.x1) - t.x),
      on = headline && headline.y > t.y && off(headline) < off(floor) ? headline : floor
    t.mode = 'fall'
    t.asleep = false
    t.calm = 0
    t.lane = clamp(t.x, on.x0, on.x1)
  }
  /** Whether it can be had before long. */
  private near(t: Tab) {
    if (t.wait > 0 || t.alpha < 0.6) return false
    if (t.mode !== 'fall')
      return t.mode === 'lie' && !this.tabs.some((q) => q.mode === 'lie' && this.above(q, t))
    const y = this.ground(t.lane, t.y)
    return y !== undefined && (y - REACH * this.k - t.y) / t.fall < 3.5
  }
  /** What it would have first: whatever takes the least time to get to, give or take. */
  private appetite() {
    const cost = (t: Tab) => {
      const spot = this.under(t.x, t.y, 30)
      if (!spot) return Infinity
      const walk =
        Math.abs(t.lane - this.x) / (this.pace * this.k) + (spot.id === this.on.id ? 0 : 1.5)
      if (t.mode === 'lie') return walk
      const low = (up: number) => Math.max(0, (spot.y - up * this.k - t.y) / t.fall),
        down = low(LOW)
      return walk + 0.5 < down ? Math.max(walk, low(REACH)) : Math.max(walk, down) + 0.8
    }
    return this.tabs
      .filter((t) => this.near(t))
      .map((t) => ({ t, cost: (cost(t) + 0.3) * rand(0.8, 1.25) }))
      .sort((a, b) => a.cost - b.cost)[0]?.t
  }
  private got(t: Tab) {
    return t.mode === 'caught' || !this.tabs.includes(t)
  }
  private watch(t: Tab, low = 0.4) {
    this.rig.pose('stand', {
      gx: clamp((t.x - this.x) / 130, -1, 1),
      gy: clamp((t.y - this.on.y + 90) / 90, -1, low),
    })
  }
  /** Keeps its eyes on a tab until it is time to go: in so many seconds it will be down at y. */
  private async until(
    t: Tab,
    secs: number,
    y: number,
    { staysUnder = false }: { staysUnder?: boolean } = {},
  ) {
    for (let i = 0; i < 200; i++) {
      if (t.mode !== 'fall' || this.typing() || this.poked) return false
      const p = this.ahead(t, secs)
      if (p.y >= y) return true
      const then = this.ahead(t, 20, y)
      if (staysUnder && Math.abs(then.x - this.x) > 14 * this.k && then.at - secs > 0.35) {
        if (!(await this.walkTo(then.x, 90))) return false
      } else {
        this.watch(t)
        await this.wait(40)
      }
    }
    return false
  }

  /** Straight up, from right underneath. */
  private async jump(t: Tab, { spot, x, y, rise }: Plan) {
    if (!(await this.go(spot, x))) return false
    const secs = 0.19 + PUSH + Math.sqrt((2 * rise) / (GRAVITY * this.k))
    if (!(await this.until(t, secs, y, { staysUnder: true }))) return false
    const p = this.ahead(t, secs),
      high = clamp(spot.y - MOUTH * this.k - p.y, 20 * this.k, LEAP * 0.8 * this.k)
    await this.leap(this.on, this.x + clamp(p.x - this.x, -40, 40) * 2, high, { prey: t })
    return this.got(t)
  }
  /** A running jump that has the tab at its highest point. */
  private async run(t: Tab, { spot, y, rise, dir, start }: Plan) {
    const g = GRAVITY * this.k,
      crouch = 0.09 + PUSH
    if (!(await this.go(spot, start - dir * 70 * this.k))) return false
    if (!(await this.until(t, 0.6 + crouch + Math.sqrt((2 * rise) / g), y))) return false
    this.rig.pose('walk')
    if (!(await this.walkTo(start - dir * 14, 190))) return false
    const p = this.ahead(t, crouch + Math.sqrt((2 * rise) / g)),
      high = clamp(spot.y - MOUTH * this.k - p.y, 20 * this.k, LEAP * 0.8 * this.k),
      top = Math.sqrt((2 * high) / g),
      vx = (p.x - this.x) / (top + 0.6 * crouch),
      from = this.x + vx * 0.6 * crouch,
      to = this.under(clamp(from + vx * top * 2, spot.x0, this.stage.floor.x1), p.y) ?? spot
    const T = top + Math.sqrt((2 * (high + to.y - spot.y)) / g)
    await this.leap(to, from + vx * T, high, { run: vx * 0.6, prey: t })
    return this.got(t)
  }
  /** Too high to reach from the ground: off the side of the window and through it. */
  private async wall(t: Tab, { y, side }: Plan) {
    const k = this.k,
      g = GRAVITY * k,
      base = this.beside(side)
    if (!base) return false
    const at = clamp(y + 95 * k, base.y - LEAP * 0.85 * k, base.y - 60 * k),
      lift = (p: { y: number }) => clamp(at - 22 * k - p.y, 26 * k, 150 * k),
      top = (rise: number) => Math.sqrt((2 * rise) / g),
      over = 0.13 + top(lift({ y }))
    if (!(await this.go(base, side < 0 ? 165 * k : this.stage.width - 165 * k))) return false
    const there = 0.19 + PUSH + top(base.y - at + 6) + 0.09
    if (!(await this.until(t, there + over, y))) return false
    const x0 = side < 0 ? 67 * k : this.stage.width - 67 * k
    // Takes aim once more with its feet on the wall.
    const aim = () => {
      const p = this.ahead(t, over),
        rise = lift(p),
        vx = (p.x - x0) / top(rise)
      const land = (s: Shelf) => x0 + vx * (top(rise) + top(Math.max(1, s.y - at + rise)))
      const to =
        [this.stage.headline, this.stage.floor].find(
          (s) => !!s && land(s) >= s.x0 && land(s) <= s.x1,
        ) ?? base
      return { to, x: land(to), rise }
    }
    await this.kick(side, at, aim, t)
    return this.got(t)
  }
  /** Gets right under it and lets it land on its head. */
  private async head(t: Tab, { spot, x }: Plan) {
    if (!(await this.go(spot, x))) return false
    await this.until(t, 0, this.roof()[1] + 6 * this.k, { staysUnder: true })
    return t.mode === 'hat' && this.flick(t)
  }
  /** One has come down on its head: flicks it up and catches it coming down. */
  private async flick(t: Tab) {
    this.rig.pose('stand', { gx: 0, gy: -1 })
    await this.wait(650)
    this.rig.blink()
    await this.wait(450)
    this.rig.pose({ gx: 0.7 })
    await this.wait(330)
    this.rig.pose({ gx: -0.7 })
    await this.wait(330)
    this.rig.pose({ y: 0.6, gx: 0, squash: 0.94 })
    await this.wait(190)
    this.rig.pose({ y: 1.08, squash: 1.05, toe: 25, gy: -1 })
    await this.wait(70)
    if (t.mode !== 'hat') return false
    t.mode = 'tossed'
    t.vx = 0
    t.vy = -430 * this.k
    const start = performance.now()
    while (t.mode === 'tossed' && performance.now() - start < 1600) {
      if (t.vy > 0) {
        this.rig.pose({ gape: 1, y: 1, toe: 0 })
        if (t.y > this.mouth()[1] - 14 * this.k) this.take(t)
      }
      await this.wait(16)
    }
    await this.wait(260)
    return this.got(t)
  }
  /** Walks up to one on the ground, bends down and picks it up with its teeth. */
  private async peck(t: Tab, { spot, x }: Plan) {
    if (!(await this.lying(t, spot, x + (x > this.x ? -80 : 80) * this.k))) return false
    // Bites into the near end of it, bending down only as far as it lies.
    const beside = (d: number) => t.x - d * 24 * this.k
    let dir = t.x > this.x ? 1 : -1
    if (beside(dir) < this.on.x0 || beside(dir) > this.on.x1) dir = -dir
    if (!(await this.walkTo(beside(dir), this.pace))) return false
    const high = (this.on.y - t.y) / this.k - 11 * TAB
    this.rig.pose('stand', { gx: dir * 0.7, gy: 1, lx: -7, rx: 7 })
    await this.wait(rand(90, 260))
    this.rig.pose({ y: clamp(0.2 + high / 47, 0.2, 1), tilt: dir * 9, gape: 0.9 })
    await this.wait(300)
    if (t.mode !== 'lie') return false
    this.take(t)
    await this.wait(150)
    this.rig.pose('stand', { gape: 0.1 })
    await this.wait(260)
    return true
  }
  /** Goes to stand somewhere near and waits until the tab is down. */
  private async lying(t: Tab, spot: Shelf, x: number) {
    if (!(await this.go(spot, x))) return false
    for (let i = 0; i < 100 && t.mode === 'fall'; i++) {
      if (this.typing() || this.poked) return false
      this.watch(t, 0.7)
      await this.wait(80)
    }
    return t.mode === 'lie'
  }
  /** Keeps its distance until it lies on the ground, creeps up, and lands on it with both feet. */
  private async pounce(t: Tab, { spot, x }: Plan) {
    const far = rand(170, 240) * this.k
    let dir = x > this.x ? 1 : -1
    if (x - dir * far < spot.x0 || x - dir * far > spot.x1) dir = x - spot.x0 > spot.x1 - x ? 1 : -1
    if (!(await this.lying(t, spot, x - dir * far))) return false
    const s = this.on
    x = clamp(t.x, s.x0, s.x1)
    dir = x > this.x ? 1 : -1
    this.watch(t, 0.7)
    await this.wait(350)
    const sneak = this.walkTo(x - dir * 105 * this.k, 58)
    this.rig.pose({ y: 0.72, gy: 0.8 })
    if (!(await sneak)) return false
    this.rig.pose('crouch', { gx: dir * 0.8, gy: 0.7 })
    for (const tilt of [4, -4, 4, -3]) {
      this.rig.pose({ tilt })
      await this.wait(105)
    } // the wiggle before a pounce
    await this.leap(s, x, 62 * this.k)
    if (t.mode !== 'lie') return false
    t.mode = 'pinned'
    t.asleep = false
    this.rouse()
    this.rig.pose('stand', { y: 0.2, gx: 0, gy: 1, gape: 0.9, lx: -7, rx: 7 })
    await this.wait(330)
    this.take(t)
    await this.wait(140)
    this.rig.pose('stand', { gape: 0.1 })
    await this.wait(280)
    return true
  }

  private async eat() {
    for (let i = 0; i < 20 && !this.rig.food; i++) await this.wait(30)
    await new Promise<void>((done) => this.rig.munch(done))
    this.fed()
  }
  private fed() {
    this.eaten++
    this.rig.bite((this.eaten / FULL) * 0.8)
    if (this.eaten >= BURST) this.swell = 0
  }

  /* ---- one too many ---- */
  /** Swells up, shaking harder and harder. */
  private bloat(dt: number) {
    const t = (this.swell! += dt),
      u = t / SWELL
    this.rig.bite(1.4 + 1.5 * u * u)
    this.rig.v.squash = 0
    this.rig.v.y = 0
    this.rig.v.grow = 0
    this.rig.pose({ open: 1.3, gape: 0, tilt: Math.sin(t * 75) * 9 * u })
    if (u >= 1) this.pop()
  }
  /** Everything it had eaten comes back out, and there is nothing left of it. */
  private pop() {
    const from = this.mouth()
    this.swell = null
    this.gone = true
    this.slip()
    this.interrupt()
    for (const t of this.tabs) {
      if (t.mode === 'hat') this.free(t)
      if (t.mode === 'caught' || t.wait > 0 || t.y < 0) this.bin(t)
    }
    this.spillTabs(from)
    this.scatterBits(from)
    this.eaten = 0
    this.wanted = null
    this.svg.style.visibility = 'hidden'
    this.rig.empty()
    void this.another()
  }
  private spillTabs([x, y]: Point) {
    const { k } = this
    for (let i = 0; i < SPILLED; i++) {
      const t = this.addTab(0)
      Object.assign(t, { x, y, wait: 0, alpha: 1, angle: rand(-1.5, 1.5), fall: 1500, down: 0.01 })
      t.spin = rand(-14, 14)
      t.vx = (i - 2.5) * rand(90, 190) * k
      t.vy = -rand(420, 900) * k
      this.show(t)
    }
  }
  private scatterBits([x, y]: Point) {
    const { k } = this
    for (let i = 0; i < BITS; i++) {
      const el = document.createElementNS(NS, 'rect'),
        w = rand(7, 22) * k,
        h = i < LONG_BITS ? rand(28, 40) * k : w * rand(0.7, 1),
        a = (i / BITS) * Math.PI * 2 + rand(-0.2, 0.2),
        v = rand(250, 720) * k
      for (const [name, value] of Object.entries({
        x: -w / 2,
        y: -h / 2,
        width: w,
        height: h,
        rx: Math.min(w, h) * 0.42,
      }))
        el.setAttribute(name, value.toFixed(1))
      el.setAttribute('fill', 'currentColor')
      el.style.pointerEvents = 'none'
      this.o.sky.append(el)
      this.bits.push({
        el,
        x: x + Math.cos(a) * 22 * k,
        y: y + Math.sin(a) * 18 * k,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 200 * k,
        turn: rand(0, 180),
        spin: rand(-500, 500),
        left: rand(0.7, 1.2),
      })
    }
  }
  /** Good as new, from above. */
  private async another() {
    await this.wait(1300)
    const { headline, floor } = this.stage,
      on = headline && Math.random() < 0.6 ? headline : floor
    this.gone = false
    this.svg.style.visibility = ''
    await this.comeDown([rand(on.x0, on.x1), -20], [0, 0])
  }
  private scatter(b: Bit, dt: number) {
    b.left -= dt
    if (b.left <= 0) {
      b.el.remove()
      this.bits = this.bits.filter((q) => q !== b)
      return
    }
    b.vy += GRAVITY * this.k * dt
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.turn += b.spin * dt
    b.el.setAttribute(
      'transform',
      `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.turn.toFixed(1)})`,
    )
    b.el.setAttribute('opacity', Math.min(1, b.left * 3).toFixed(2))
  }

  /* ---- getting about ---- */
  /** To a place on the headline or the floor, by jumping up or down if need be. */
  private async go(to: Shelf, x: number): Promise<boolean> {
    const s = this.stage,
      k = this.k
    if (this.inForm()) {
      // off the end of whatever it stands on
      const right = s.floor.x1 - this.on.x1 > 40 * k
      if (!(await this.walkTo(right ? this.on.x1 : this.on.x0))) return false
      await this.leap(s.floor, right ? this.on.x1 + 62 * k : this.on.x0 - 62 * k, 16 * k)
    }
    if (this.on.id !== to.id && s.headline) {
      const down = to.id === s.floor.id,
        gap = 24 * k
      if (!(await this.walkTo(down ? s.headline.x1 : s.floor.x0 + gap))) return false
      if (down) await this.leap(s.floor, s.floor.x0 + gap, 20 * k)
      else if (s.floor.y - s.headline.y < LEAP * k)
        await this.leap(s.headline, s.headline.x1 - gap, 0)
      else return false
    }
    return this.walkTo(x, this.pace)
  }
  /** Up onto the form: a kick off the right side of the window if it is high, then up and down it as it likes. */
  private async climb() {
    const { form, floor, width } = this.stage,
      first = form[0],
      k = this.k
    if (!first) return false
    if (!this.inForm()) {
      const rise = floor.y - first.y,
        room = width - first.x1
      if (rise < LEAP * 0.75 * k) {
        if (!(await this.go(floor, first.x1 + 80 * k))) return false
        await this.leap(first, first.x1, 0)
      } else {
        const at = Math.max(first.y + 20 * k, floor.y - LEAP * 0.9 * k),
          lift = at - first.y + 24 * k
        if (room < 105 * k || lift > LEAP * k || !(await this.go(floor, width - 190 * k)))
          return false
        await this.kick(1, at, () => ({ to: first, x: first.x1, rise: lift }))
      }
    }
    for (;;) {
      await this.idle(rand(400, 2600), this.called)
      if (this.typing() || this.poked || Math.random() < 0.4) return true
      const up = Math.random() < 0.6
      if (!(await this.hop(up ? 1 : -1)) && !(await this.hop(up ? -1 : 1))) return true
    }
  }
  /** One up, or one down. */
  private async hop(by: 1 | -1 = 1) {
    const form = this.stage.form,
      next = form[form.findIndex((s) => s.id === this.on.id) + by]
    if (!next) return false
    const x = by < 0 ? rand(next.x0, next.x1) : clamp(this.x, next.x0, next.x1)
    if (Math.abs(this.x - x) > 90 * this.k)
      await this.walkTo(x + 60 * Math.sign(this.x - x) * this.k)
    await this.leap(next, x, Math.max(16 * this.k, this.on.y - next.y + 24 * this.k))
    return true
  }

  /* ---- what it does all day ---- */
  private called = () => this.typing() || !!this.wanted || this.cheering
  /** Someone is typing: watches from where it is. On the form it first climbs out of the way, up to the heading. */
  private async attend() {
    if (this.inForm()) while (await this.hop());
    while (this.typing()) {
      const p = this.o.watch(),
        [x, y] = this.mouth()
      if (!p) this.rig.pose('stand', { gx: 0, open: 0 }) // a password: does not look
      else {
        const d = Math.max(150, Math.hypot(p.x - x, p.y - y)),
          gx = (p.x - x) / d
        this.rig.pose('stand', { gx, gy: (p.y - y) / d, tilt: gx * 5 })
      }
      await this.wait(120)
    }
  }
  /** Goes to stand somewhere else, for no reason. */
  private async stroll() {
    const { headline, floor } = this.stage,
      on =
        this.inForm() || Math.random() < 0.35
          ? (Math.random() < 0.5 && headline) || floor
          : this.on,
      x = rand(on.x0, on.x1)
    if (on.id === this.on.id && Math.random() < 0.3) {
      // Changes its mind halfway.
      if (!(await this.walkTo(mix(this.x, x, rand(0.3, 0.7)), this.pace))) return
      this.rig.pose({ gx: rand(-1, 1), gy: rand(-0.8, 0.4) })
      await this.wait(rand(250, 900))
      if (Math.random() < 0.5) return
    }
    await this.go(on, x)
  }
  /** Mostly it is hungry. Other than that there is no telling. */
  private async whim() {
    const t = this.wanted ?? this.appetite(),
      dice = Math.random()
    this.pace = rand(115, 205)
    if (t && (this.wanted || dice < 0.7)) {
      await this.hunt(t)
      if (t === this.wanted) this.wanted = null
    } else if (dice < 0.84) await this.stroll()
    else if (dice < 0.9) this.poked = true // a jump, just like that
    else if (dice < 0.97) await this.idle(rand(1800, 5000), this.called)
    else await this.climb()
  }
  protected async live(first?: boolean) {
    while (this.snack !== null) await this.wait(40)
    if (this.rig.food || this.tabs.some((t) => t.mode === 'caught')) await this.eat()
    if (first) await this.idle(1200, this.called)
    for (;;) {
      if (this.swell !== null) {
        await this.wait(60)
        continue
      }
      if (this.cheering) {
        await this.celebrate()
        continue
      }
      if (this.poked) {
        await this.idle(400, this.called)
        continue
      }
      if (this.typing()) {
        await this.attend()
        await this.idle(300, this.called)
        continue
      }
      if (this.eaten >= FULL && !this.wanted) {
        await new Promise<void>((done) => this.rig.gulp(done))
        this.eaten = 0
        this.rounds++
        await this.idle(1500, this.called)
        continue
      }
      if (this.rounds >= ENOUGH && !this.wanted) {
        await this.nap()
        continue
      }
      const hat = this.hat()
      if (hat) {
        if (this.inForm()) await this.go(this.stage.floor, this.x)
        else if (await this.flick(hat)) await this.eat()
        await this.idle(rand(300, 900), this.called)
        continue
      }
      await this.whim()
      if (this.swell === null)
        await this.idle(Math.random() < 0.18 ? rand(900, 2600) : rand(60, 450), this.called)
    }
  }
  private async celebrate() {
    this.cheering = false
    for (const rise of [60, 90]) {
      this.rig.pose('tall', { happy: 1 })
      await this.leap(this.on, this.x, rise * this.k)
    }
    this.rig.pose('tall', { happy: 1 })
    await this.wait(1200)
    await this.idle(500, this.called)
  }
  private async nap() {
    if (this.inForm()) await this.go(this.stage.floor, this.x)
    this.rig.sleep()
    while (
      !this.typing() &&
      !this.wanted &&
      !this.poked &&
      !this.cheering &&
      this.rig.state !== 'idle'
    )
      await this.wait(150)
    if (this.rig.state !== 'idle') this.rig.wake()
    await this.wait(1300)
    this.rounds = 0
  }
}
