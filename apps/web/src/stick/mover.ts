import { clamp, mix, REDUCED, smooth, Stick } from '@linkly/ui/stick/rig'

/* Lets Stick loose on a page. It obeys one rule: once its feet leave something, gravity decides the rest.
   So it stands only on top of things, and the sides of the window are walls it can kick off, not walk on.
   Anyone can pick it up and throw it: out on one side of the page, it comes back from the other. Thrown up,
   it comes back down, unless that was hard enough to carry it up the whole page once more, from the bottom. */

// In Stick's own units: heights above the sole.
export const GRAVITY = 1700
const MIDDLE = 70
export const LEAP = 330 // as high as it can jump
const THROWN = 500 // px a second; slower than that it was only let go of

/** Something to stand on. x0 and x1 are how far its middle can go. */
export interface Shelf {
  id: string
  y: number
  x0: number
  x1: number
}
export type Point = [number, number]
export type Side = 'left' | 'right' | 'bottom'
/** Something to catch on the way. */
export interface Prey {
  x: number
  y: number
}
export interface Flight {
  from: Point
  v: Point
  T: number
  t: number
  a0: number
  a1: number
  sole: Point
  prey?: Prey
  near: number
  leg?: 'rise' | 'tuck' | 'reach'
  done: () => void
}
/** In someone's hand: where it is held, seen from its sole, and how it swings from there. */
interface Held {
  grip: Point
  hand: Point
  at: Point
  v: Point
  spin: number
  sole: Point
  t: number
  kick: number
}
/** Its middle, falling freely. */
interface Loose {
  at: Point
  v: Point
  /** How often it still goes out at the top and in at the bottom. */
  laps: number
}
/** Thrown, and on its way down to a shelf. */
interface Toss extends Loose {
  t: number
  T: number
  a0: number
  a1: number
  leg?: 'tuck' | 'reach'
  /** Too fast for anything to catch it before it is out. */
  missesShelves: boolean
  done: () => void
}

const rad = (deg: number) => (deg * Math.PI) / 180
const up = (deg: number): Point => [Math.sin(rad(deg)), -Math.cos(rad(deg))]

export abstract class Mover {
  rig!: Stick
  protected k: number
  protected on: Shelf = { id: '', y: 0, x0: 0, x1: 0 }
  protected x = 0
  protected ang = 0
  protected flight: Flight | null = null
  protected cling: Point | null = null // the sole's place on a wall, mid kick
  protected walk: { to: number; v: number; top: number; done: (ok: boolean) => void } | null = null
  protected carry = 0 // speed it keeps while gathering itself for a running jump
  protected poked = false
  protected gape = 0 // how wide its mouth is while it is carried about
  protected off = new AbortController()
  private held: Held | null = null
  private down: { id: number; x: number; y: number; at: number } | null = null
  private tossed: Toss | null = null
  private life = 0 // whatever was started in an earlier life never carries on

  constructor(
    protected svg: SVGSVGElement,
    protected size: number,
  ) {
    this.k = size / 120
  }
  /** Puts it on its feet. Called last by whoever extends this, once its own fields are there. */
  protected start(on: Shelf, x: number, small = false) {
    this.on = on
    this.x = x
    this.rig = new Stick(this.svg, {
      small,
      follow: document.documentElement,
      breathe: true,
      start: 'stand',
      sleepAfter: 1e6,
      onpaint: () => this.place(),
    })
    Object.assign(this.svg.style, {
      left: '0',
      top: '0',
      width: `${this.size}px`,
      height: `${this.size}px`,
      transformOrigin: `50% ${(this.rig.sole / 120) * 100}%`,
      willChange: 'transform',
      pointerEvents: 'none',
    })
    this.rig.el.all.style.cssText = 'pointer-events:auto;cursor:grab;touch-action:none'
    this.rig.rider = (dt) => this.ride(dt)
    this.handle()
    this.place()
    this.rig.run()
    if (!REDUCED.matches) void this.live(true)
  }
  destroy() {
    this.life++
    this.off.abort()
    this.rig.destroy()
  }

  /* ---- what a place has to say ---- */
  protected abstract shelves(): Shelf[]
  protected abstract floor(): Shelf
  protected abstract width(): number
  /** What it does all day. Starts over after every interruption. */
  protected abstract live(first?: boolean): Promise<void>
  /** Where the page's corner is in the window. */
  protected origin(): Point {
    return [0, 0]
  }
  /** Something worth stopping a walk for. */
  protected distracted() {
    return this.poked
  }
  /** It landed where `to` was, but that is gone. */
  protected missing(to: Shelf): Shelf {
    return to
  }
  /** Where it is out of the page, for a page it leaves when thrown. In others it comes straight back in from the other side. */
  protected leaves = false
  protected outside(_at: Point): Side | undefined {
    return undefined
  }
  /** It was thrown out on that side. */
  protected async thrownOut(_side: Side) {}
  protected onstep(_dt: number) {}
  protected pass(_prey: Prey, _f: Flight, _dt: number) {}
  protected oninterrupt() {}

  /* ---- where it is ---- */
  protected sole(): Point {
    return this.held?.sole ?? this.flight?.sole ?? this.cling ?? [this.x, this.on.y]
  }
  /** A point of the rig's own drawing, out on the page. */
  protected out([u, v]: Point): Point {
    const [x, y] = this.sole(),
      a = rad(this.ang),
      dx = (u - 60) * this.k,
      dy = (v - this.rig.sole) * this.k
    return [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)]
  }
  protected place() {
    if (!this.rig) return
    const [x, y] = this.sole(),
      { size } = this
    this.svg.style.transform = `translate(${(x - size / 2).toFixed(2)}px, ${(y - (size * this.rig.sole) / 120).toFixed(2)}px) rotate(${this.ang.toFixed(2)}deg)`
  }
  /** In someone's hand, or on its way out of it. */
  protected get loose() {
    return !!this.held || !!this.tossed
  }
  protected get grounded() {
    return !this.flight && !this.cling && !this.held && !this.tossed
  }

  /* ---- every step ---- */
  private ride(dt: number) {
    this.onstep(dt)
    this.rig.absorbed = !this.grounded
    if (this.held) this.dangle(this.held, dt)
    else if (this.tossed) this.tumble(this.tossed, dt)
    else if (this.flight) this.fly(this.flight, dt)
    else if (this.walk) this.step(this.walk, dt)
    else if (this.carry) {
      this.x = clamp(this.x + this.carry * dt, this.on.x0, this.on.x1)
      this.rig.stroll(this.carry / this.k, dt)
    } else return false
    return true
  }
  private step(w: NonNullable<Mover['walk']>, dt: number) {
    const d = w.to - this.x,
      a = 620 * this.k,
      want = Math.sign(d) * Math.min(w.top, Math.sqrt(2 * a * Math.abs(d)))
    if (this.distracted()) return this.halt(false)
    w.v += clamp(want - w.v, -a * dt, a * dt)
    this.x += w.v * dt
    if (Math.abs(d) < 0.8 || (w.to - this.x) * d < 0) {
      this.x = w.to
      return this.halt(true)
    }
    this.rig.stroll(w.v / this.k, dt)
  }
  private halt(ok: boolean) {
    const w = this.walk!
    this.walk = null
    this.rig.pose('stand', { gx: 0.45 * Math.sign(w.v || 1) })
    w.done(ok)
  }
  protected walkTo(x: number, top = 135) {
    x = clamp(x, this.on.x0, this.on.x1)
    if (Math.abs(x - this.x) < 3) return Promise.resolve(true)
    this.rig.pose('walk')
    return new Promise<boolean>((done) => {
      this.walk = { to: x, v: 0, top: top * this.k, done }
    })
  }

  /* ---- in the air ---- */
  /** Off a at rising height, over to b, on plain gravity. */
  protected hurl(a: Point, b: Point, rise: number, a0: number, a1: number, prey?: Prey) {
    const g = GRAVITY * this.k,
      top = Math.max(rise, a[1] - b[1] + 4),
      v = Math.sqrt(2 * g * top),
      T = v / g + Math.sqrt((2 * Math.max(1, b[1] - a[1] + top)) / g)
    this.ang = a0
    this.rig.pose('rise')
    return new Promise<void>((done) => {
      this.flight = {
        from: a,
        v: [(b[0] - a[0]) / T, -v],
        T,
        t: 0,
        a0,
        a1,
        sole: [0, 0],
        prey,
        near: Infinity,
        done,
      }
      this.fly(this.flight, 0)
    })
  }
  protected fly(f: Flight, dt: number) {
    const g = GRAVITY * this.k,
      M = MIDDLE * this.k
    f.t = Math.min(f.T, f.t + dt)
    const u = f.t / f.T,
      leg = u < 0.2 ? 'rise' : u < 0.7 ? 'tuck' : 'reach'
    if (leg !== f.leg) {
      f.leg = leg
      this.rig.pose(leg, {
        gx: clamp(f.v[0] / 260, -1, 1),
        gy: leg === 'reach' ? 0.7 : f.prey ? -0.6 : -0.2,
      })
    }
    // Leans into the jump, and is upright again by the time it lands.
    this.ang = mix(f.a0, f.a1, smooth(u)) + clamp(f.v[0] / 28, -13, 13) * Math.sin(Math.PI * u)
    const [ux, uy] = up(this.ang)
    f.sole = [
      f.from[0] + f.v[0] * f.t - ux * M,
      f.from[1] + f.v[1] * f.t + (g * f.t * f.t) / 2 - uy * M,
    ]
    if (f.prey) this.pass(f.prey, f, dt)
    if (f.t >= f.T) {
      this.flight = null
      f.done()
    }
  }
  /** Crouches, pushes off and flies. rise is how far above the take-off its body goes. run keeps it moving at that speed meanwhile. */
  protected async leap(
    to: Shelf,
    x: number,
    rise: number,
    { run = 0, prey }: { run?: number; prey?: Prey } = {},
  ) {
    const from = this.sole(),
      high = Math.max(rise, from[1] - to.y + 14)
    this.carry = run
    await this.push(high, clamp((x - from[0]) / 160, -1, 1), run ? 90 : 190)
    this.carry = 0
    const M = MIDDLE * this.k,
      bx = clamp(x, to.x0, to.x1)
    await this.hurl([this.x, this.on.y - M], [bx, to.y - M], high, 0, 0, prey)
    this.land(to, bx, high)
    await this.wait(300)
  }
  protected push(rise: number, gx: number, crouch: number) {
    return new Promise<void>((done) =>
      this.rig.leap(clamp(Math.sqrt(2 * GRAVITY * (rise / this.k)), 200, 900), gx, crouch, () =>
        done(),
      ),
    )
  }
  protected land(to: Shelf, x: number, rise: number) {
    this.on = this.shelves().find((q) => q.id === to.id) ?? this.missing(to) // the page may have moved meanwhile
    this.x = clamp(x, this.on.x0, this.on.x1)
    this.ang = 0
    this.rig.alight(clamp(Math.sqrt(2 * GRAVITY * ((rise + 20) / this.k)), 150, 640))
    this.place()
  }
  /** Jumps feet first at a side of the window, bends its knees against it and kicks off to somewhere else. */
  protected async kick(
    side: -1 | 1,
    y: number,
    aim: () => { to: Shelf; x: number; rise: number },
    prey?: Prey,
  ) {
    const M = MIDDLE * this.k,
      wall = side < 0 ? 0 : this.width(),
      lean = side < 0 ? 72 : -72,
      [ux, uy] = up(lean)
    const sole: Point = [wall, y],
      at: Point = [wall + ux * M, y + uy * M],
      high = this.on.y - M - at[1] + 6
    await this.push(high, side, 190)
    await this.hurl([this.x, this.on.y - M], at, high, 0, lean)
    this.cling = sole
    this.ang = lean
    this.rig.pose('crouch', { gx: -side * 0.6 })
    this.rig.v.y = -7
    this.place()
    await this.wait(130)
    this.cling = null
    const { to, x, rise } = aim()
    const bx = clamp(x, to.x0, to.x1),
      b: Point = [bx, to.y - M]
    await this.hurl(at, b, rise, lean, 0, prey)
    this.land(to, bx, Math.max(rise, 0) + Math.max(0, b[1] - at[1]))
    await this.wait(300)
  }

  /* ---- in someone's hand ---- */
  /** Drops whatever it was doing. */
  protected interrupt() {
    this.life++
    this.flight = this.cling = this.walk = this.tossed = null
    this.carry = 0
    this.rig.enter('roaming')
    this.rig.letGo()
    this.oninterrupt()
  }
  private handle() {
    const { signal } = this.off
    const on = (type: string, fn: (e: PointerEvent) => void) =>
      this.svg.addEventListener(type, fn as EventListener, { signal })
    // A click on it must not take the focus from the field being filled in.
    this.svg.addEventListener('mousedown', (e) => e.preventDefault(), { signal })
    on('pointerenter', (e) => {
      // Notices you: stops where it is and looks up.
      if (e.pointerType !== 'mouse' || REDUCED.matches) return
      if (this.rig.state !== 'roaming' || !this.grounded || this.rig.food) return
      this.interrupt()
      void this.live()
    })
    on('pointerdown', (e) => {
      if (e.button || REDUCED.matches) return
      this.grab(e)
    })
    on('pointermove', (e) => {
      const { down } = this
      if (!down || e.pointerId !== down.id) return
      const [ox, oy] = this.origin(),
        hand: Point = [e.clientX - ox, e.clientY - oy]
      if (!this.held) {
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) return
        this.pick([down.x - ox, down.y - oy])
      }
      const h = this.held!,
        dt = Math.max(1, e.timeStamp - down.at) / 1000,
        blend = Math.min(1, dt * 25)
      h.v[0] += ((hand[0] - h.hand[0]) / dt - h.v[0]) * blend
      h.v[1] += ((hand[1] - h.hand[1]) / dt - h.v[1]) * blend
      h.hand = hand
      down.at = e.timeStamp
    })
    const drop = (e: PointerEvent) => {
      const { down } = this
      if (!down || e.pointerId !== down.id) return
      const idle = e.timeStamp - down.at > 90
      this.down = null
      if (this.held) return void this.release(idle ? [0, 0] : this.held.v)
      if (e.type === 'pointercancel' || this.rig.state !== 'roaming') return // its own habits answer a press
      this.poked = true
      if (!this.grounded) return
      this.interrupt()
      void this.live()
    }
    on('pointerup', drop)
    on('pointercancel', drop)
  }
  /** Follows this pointer from now on: a press, or the start of a drag. */
  grab(e: PointerEvent) {
    this.down = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp }
    this.svg.setPointerCapture(e.pointerId)
  }
  private pick(hand: Point) {
    const [x, y] = this.sole(),
      a = rad(-this.ang),
      dx = hand[0] - x,
      dy = hand[1] - y
    this.interrupt()
    this.poked = false
    this.held = {
      grip: [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)],
      hand,
      at: [...hand],
      v: [0, 0],
      spin: 0,
      sole: [x, y],
      t: 0,
      kick: -1,
    }
    this.rig.el.all.style.cursor = 'grabbing'
  }
  /** Hangs from the hand and swings behind it, legs paddling. */
  private dangle(h: Held, dt: number) {
    if (dt <= 0) return // two frames of the same moment
    const near = Math.min(1, dt * 35),
      dx = (h.hand[0] - h.at[0]) * near
    h.at[0] += dx
    h.at[1] += (h.hand[1] - h.at[1]) * near
    const want = clamp((dx / dt) * 0.045, -48, 48)
    h.spin += ((want - this.ang) * 190 - h.spin * 13) * dt
    this.ang += h.spin * dt
    const a = rad(this.ang),
      [gx, gy] = h.grip
    h.sole = [
      h.at[0] - gx * Math.cos(a) + gy * Math.sin(a),
      h.at[1] - gx * Math.sin(a) - gy * Math.cos(a),
    ]
    h.t += dt
    const kick = Math.floor(h.t * 5.5)
    if (kick === h.kick) return
    h.kick = kick
    const left = kick % 2
    this.rig.pose('stand', {
      y: 1.04,
      toe: 38,
      open: 1.12,
      gape: this.gape,
      gx: clamp(dx / dt / 500, -0.8, 0.8),
      gy: -0.5,
      ly: left ? 13 : 2,
      ry: left ? 2 : 13,
    })
  }
  private release([vx, vy]: Point) {
    const sole = this.sole()
    this.held = null
    this.rig.el.all.style.cursor = 'grab'
    return this.comeDown(sole, [clamp(vx, -1500, 1500), clamp(vy, -1500, 1200)])
  }
  /** It slips out of whatever hand it is in. */
  protected slip() {
    this.held = this.down = null
    this.rig.el.all.style.cursor = 'grab'
  }
  /** Falls from there, gets over it and goes on with its day. */
  protected async comeDown(sole: Point, v: Point) {
    const { hit, out } = await this.toss(sole, v)
    if (out) return this.thrownOut(out)
    await this.wait(320)
    if (hit > 620) {
      // That was a lot: shakes it off.
      for (const side of [1, -1, 1, -1]) {
        this.rig.pose({ gx: side * 0.8, tilt: side * 5, open: 0.4 })
        await this.wait(150)
      }
      this.rig.pose('stand')
      await this.wait(250)
    }
    void this.live()
  }
  /** Let go in the air: falls, and lands on whatever is below, or leaves the page. Gives how hard, or where. */
  protected async toss(sole: Point, v: Point) {
    const M = MIDDLE * this.k,
      [ux, uy] = up(this.ang),
      at: Point = [sole[0] + ux * M, sole[1] + uy * M],
      bottom = this.floor().y - M
    // Thrown down hard, or let go of with its feet already below the page.
    const down = v[1] > THROWN || at[1] > bottom + M * 0.4
    const laps = this.laps(at, v)
    const missesShelves = this.leaves && (down || this.flies({ at, v, laps }))
    if (!missesShelves) at[1] = Math.min(at[1], bottom)
    // Runs ahead once to learn when and where it comes down, so that it can be upright by then.
    const ghost: Loose = { at: [...at], v: [...v], laps }
    let T = 0,
      to: Shelf | undefined
    while (!(to = this.fall(ghost, 1 / 240, { missesShelves })) && !this.outside(ghost.at) && T < 8)
      T += 1 / 240
    const turns = T > 0.5 ? clamp(Math.round((v[0] * T) / (620 * this.k)), -2, 2) : 0
    this.rig.pose('tuck')
    await new Promise<void>((done) => {
      this.tossed = {
        at,
        v: [...v],
        laps,
        t: 0,
        T: Math.max(T, 1 / 240),
        a0: this.ang,
        a1: turns * 360,
        missesShelves,
        done,
      }
    })
    const hit = ghost.v[1],
      out = this.outside(at)
    if (out) return { hit, out }
    this.on = to ?? this.floor()
    this.x = at[0]
    this.ang = 0
    this.rig.alight(clamp(hit / this.k, 120, 720))
    this.place()
    return { hit }
  }
  /** From out of sight above the page to out of sight below it. */
  private get lap() {
    return this.floor().y + this.size * 2
  }
  /** How often a throw goes over the top with enough speed left to climb the whole page again. */
  private laps(at: Point, v: Point) {
    if (!this.leaves || v[1] >= 0) return 0
    const climbs = v[1] ** 2 / (2 * GRAVITY * this.k)
    return Math.max(0, Math.floor((climbs - at[1] - this.size) / this.lap))
  }
  /** Whether a throw to the side takes it out of the page before it is down. */
  private flies({ at, v, laps }: Loose) {
    if (Math.abs(v[0]) < THROWN) return false
    const ghost: Loose = { at: [...at], v: [...v], laps }
    while (ghost.v[1] < 0 || ghost.at[1] < this.floor().y) {
      if (this.outside(ghost.at)) return true
      this.fall(ghost, 1 / 60, { missesShelves: true })
    }
    return false
  }
  /** One step of a fall. Gives the shelf it lands on, if it does. */
  private fall(b: Loose, dt: number, { missesShelves }: { missesShelves: boolean }) {
    const M = MIDDLE * this.k,
      side = 34 * this.k,
      before = b.at[1] + M
    b.v[1] += GRAVITY * this.k * dt
    b.at[0] += b.v[0] * dt
    b.at[1] += b.v[1] * dt
    if (b.laps && b.at[1] < -this.size) {
      b.laps--
      b.at[1] += this.lap
    }
    if (!this.leaves) {
      // Out on one side, in on the other.
      if (b.at[0] < -side) b.at[0] += this.width() + side * 2
      else if (b.at[0] > this.width() + side) b.at[0] -= this.width() + side * 2
    }
    if (missesShelves || b.v[1] <= 0) return
    const [x] = b.at,
      feet = b.at[1] + M,
      floor = this.floor()
    return this.shelves()
      .filter(
        (s) =>
          before <= s.y + 1 &&
          feet >= s.y &&
          (s.id === floor.id || (x > s.x0 - 14 * this.k && x < s.x1 + 14 * this.k)),
      )
      .sort((p, q) => p.y - q.y)[0]
  }
  private tumble(f: Toss, dt: number) {
    f.t += dt
    const down = this.fall(f, dt, f) || this.outside(f.at),
      u = clamp(f.t / f.T, 0, 1),
      leg = u < 0.72 ? 'tuck' : 'reach'
    if (leg !== f.leg) {
      f.leg = leg
      this.rig.pose(leg, { gx: clamp(f.v[0] / 400, -1, 1), open: 1.1 })
    }
    this.ang = mix(f.a0, f.a1, smooth(u))
    const M = MIDDLE * this.k,
      [ux, uy] = up(this.ang)
    this.x = f.at[0] - ux * M
    this.on = { ...this.on, y: f.at[1] - uy * M }
    if (!down && f.t < f.T + 0.3) return
    this.tossed = null
    f.done()
  }

  /* ---- time ---- */
  protected wait(ms: number) {
    const { life } = this
    return new Promise<void>((done) =>
      window.setTimeout(() => {
        if (life === this.life) done()
      }, ms),
    )
  }
  /** Hands the body back to its own habits for a while. Stays with whoever is playing with it, and lets a trick or a sulk run out. */
  protected async idle(ms: number, enough: () => boolean = () => false) {
    let end = performance.now() + ms
    this.rig.rest()
    if (this.poked) {
      this.poked = false
      this.rig.press()
    }
    while (performance.now() < end || this.rig.state !== 'idle' || this.rig.attended) {
      await this.wait(80)
      if (this.rig.state !== 'idle') end = Math.max(end, performance.now() + 900)
      else if (enough()) break
    }
    this.rig.enter('roaming')
  }
}
