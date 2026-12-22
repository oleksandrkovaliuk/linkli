import { type Flight, GRAVITY, LEAP, Mover, type Point, type Prey, type Shelf } from './mover'
import { clamp, mix, rand, REDUCED, SHADES, smooth, TAB, tabMarkup } from './rig'

/* Stilts at large on the sign-in page: it catches the open tabs drifting about, and minds the form. */

const NS = 'http://www.w3.org/2000/svg'
const MOUTH = 63 // in its own units, above the sole
const FULL = 5 // tabs before it has to swallow hard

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
  /** Where tabs may fly. */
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

type Way = 'jump' | 'run' | 'wall' | 'head' | 'pounce'
interface Tab {
  el: SVGGElement
  shade: number
  x: number
  y: number
  vx: number
  vy: number
  clock: number
  wait: number
  alpha: number
  goal: Point
  until: number
  tilt: number
  mode: 'fly' | 'meet' | 'perch' | 'tossed' | 'pinned' | 'caught'
  /** Where it settles, while perching. */
  seat?: () => Point
  settled: boolean
  caught: number
  from: [number, number, number]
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
  private sinceTour = 0
  private lastWay?: Way
  private typedAt = -1e9
  private cheering = false

  constructor(
    svg: SVGSVGElement,
    private o: RoamerOptions,
  ) {
    super(svg, o.size)
    svg.style.position = 'absolute'
    this.stage = o.stage()
    for (let i = 0; i < o.tabs; i++) this.addTab(i * 0.35)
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
  }
  protected override oninterrupt() {
    for (const t of this.tabs) if (t.mode !== 'caught') this.free(t)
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
      if (t.mode === 'fly') {
        t.until = 0
        if (REDUCED.matches) {
          t.goal = this.air(t)
          ;[t.x, t.y] = t.goal
          this.show(t)
        }
      }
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

  /* ---- tabs: they drift about like leaves on slow air ---- */
  /** Opens up as the tab gets near and shuts on it when they meet. */
  protected override pass(prey: Prey, f: Flight, dt: number) {
    const t = prey as Tab
    if (t.mode !== 'meet') return
    const [x, y] = this.mouth(),
      d = Math.hypot(x - t.x, y - t.y)
    if (d < 130 * this.k) {
      this.rig.pose({ gape: 1 })
      t.x += (x - t.x) * dt * 5
      t.y += (y - t.y) * dt * 5 // the draught pulls it in
    }
    if (d < 20 * this.k || (d > f.near && f.near < 62 * this.k)) this.take(t)
    f.near = d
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
          ...this.tabs
            .filter((t) => t !== near)
            .map((t) => Math.hypot(t.goal[0] - x, (t.goal[1] - y) * 1.3)),
        ) + rand(0, 60)
      if (gap > far) {
        far = gap
        best = [x, y]
      }
    }
    return best
  }
  private addTab(wait: number) {
    const el = document.createElementNS(NS, 'g'),
      shade = SHADES[this.made++ % SHADES.length]!,
      still = REDUCED.matches
    el.innerHTML = tabMarkup(shade)
    el.style.cursor = 'pointer'
    this.o.sky.append(el)
    const goal = this.air(),
      t: Tab = {
        el,
        shade,
        x: still
          ? goal[0]
          : this.stage.headline
            ? goal[0] + rand(-160, 160)
            : goal[0] < this.stage.width / 2
              ? -40
              : this.stage.width + 40,
        y: still || !this.stage.headline ? goal[1] : -40,
        vx: 0,
        vy: 0,
        clock: rand(0, 40),
        wait,
        alpha: still ? 1 : 0,
        goal,
        until: 0,
        tilt: 0,
        mode: 'fly',
        settled: false,
        caught: 0,
        from: [0, 0, 0],
      }
    el.addEventListener(
      'pointerup',
      () => {
        this.wanted = t
        this.rounds = 0
        t.vy -= 150
      },
      { signal: this.off.signal },
    )
    this.tabs.push(t)
    this.show(t)
  }
  private drift(t: Tab, dt: number) {
    if ((t.wait -= dt) > 0) return
    t.clock += dt
    t.alpha = Math.min(1, t.alpha + dt * 3)
    if (t.mode === 'caught') return this.carryIn(t, dt)
    if (t.mode === 'pinned') {
      t.tilt *= 1 - Math.min(1, dt * 12)
      return this.show(t)
    }
    if (t.mode === 'tossed') {
      t.vy += GRAVITY * 0.55 * this.k * dt
      t.x += t.vx * dt
      t.y += t.vy * dt
      t.tilt += 420 * dt
      return this.show(t)
    }
    if (t.mode === 'fly' && t.clock > t.until) {
      t.goal = this.air(t)
      t.until = t.clock + rand(6, 11)
    }
    const seat = t.mode === 'perch' ? t.seat!() : null
    if (seat && t.settled) {
      ;[t.x, t.y] = seat
      t.tilt *= 1 - Math.min(1, dt * 8)
      return this.show(t)
    }
    // Heads somewhere without hurry, easing off as it gets there, and never quite straight: it sways and leans as it goes.
    const [gx, gy] = seat
        ? [seat[0], seat[1] - Math.min(34, Math.abs(seat[0] - t.x) * 0.6)]
        : t.goal,
      free = t.mode === 'fly',
      dx = gx - t.x,
      dy = gy - t.y,
      d = Math.hypot(dx, dy) || 1,
      speed = Math.min(d * (free ? 0.35 : 2.6), free ? 85 : 300),
      sway = Math.sin(t.clock * 1.1) * (free ? 16 : 0),
      bob = Math.cos(t.clock * 1.7) * (free ? 9 : 0),
      grip = Math.min(1, dt * (free ? 1.6 : 5))
    t.vx += ((dx / d) * speed + sway - t.vx) * grip
    t.vy += ((dy / d) * speed + bob - t.vy) * grip
    t.x += t.vx * dt
    t.y += t.vy * dt
    const lean = clamp(t.vx * 0.16, -16, 16) + Math.sin(t.clock * 0.9) * (free ? 5 : 0)
    t.tilt += (lean - t.tilt) * Math.min(1, dt * 3)
    if (seat && Math.hypot(seat[0] - t.x, seat[1] - t.y) < 7) {
      t.settled = true
      t.vx = t.vy = 0
    }
    this.show(t)
  }
  private show(t: Tab, x = t.x, y = t.y, turn = t.tilt) {
    t.el.setAttribute(
      'transform',
      `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${(TAB * this.k).toFixed(3)})`,
    )
    t.el.setAttribute('opacity', t.alpha.toFixed(2))
  }
  private take(t: Tab) {
    t.mode = 'caught'
    t.from = [t.x, t.y, ((t.tilt % 180) + 180) % 180]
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
    t.el.remove()
    this.tabs = this.tabs.filter((q) => q !== t)
    if (this.wanted === t) this.wanted = null
    this.rig.food = { left: 1, to: 1, swing: 0, shade: t.shade }
  }

  /* ---- ways to catch one ---- */
  private under(x: number, y: number) {
    return [this.stage.headline, this.stage.floor]
      .filter((s): s is Shelf => !!s && s.y > y && x >= s.x0 - 1 && x <= s.x1 + 1)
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
      spot = this.under(t.x, t.y) ?? this.on
    const x = clamp(t.x, spot.x0, spot.x1),
      y = clamp(t.y, spot.y - mouth - 0.72 * LEAP * k, spot.y - mouth - 45 * k),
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
    if (spot.x1 - spot.x0 > 230 * k) ways.push('pounce')
    const fresh = ways.filter((w) => w !== this.lastWay),
      way = fresh[Math.floor(Math.random() * fresh.length)] ?? 'jump'
    this.lastWay = way
    const plan: Plan = { spot, x, y, rise, dir, start, side }
    const acts: Record<Way, () => Promise<boolean>> = {
      jump: () => this.jump(t, plan),
      run: () => this.run(t, plan),
      wall: () => this.wall(t, plan),
      head: () => this.head(t),
      pounce: () => this.pounce(t, plan),
    }
    const caught = await acts[way]()
    if (caught && (t.mode === 'caught' || this.rig.food)) await this.eat()
    else if (t.mode !== 'caught') this.free(t)
  }
  private free(t: Tab) {
    t.mode = 'fly'
    t.settled = false
    t.seat = undefined
    t.until = 0
  }
  private meet(t: Tab, x: number, y: number) {
    t.mode = 'meet'
    t.goal = [x, y]
  }
  /** Keeps its eyes on the tab until it is about where it was expected. */
  private async eye(t: Tab, pose: { gx: number; gy: number }) {
    this.rig.pose({ ...pose, yaw: 0 })
    await this.wait(260)
    for (let i = 0; i < 25 && Math.hypot(t.goal[0] - t.x, t.goal[1] - t.y) > 34 * this.k; i++)
      await this.wait(80)
  }

  /** Straight up, from right underneath. */
  private async jump(t: Tab, { spot, x, y, rise }: Plan) {
    this.meet(t, x, y)
    if (!(await this.go(spot, x))) return false
    await this.eye(t, { gx: 0, gy: -1 })
    await this.leap(this.on, clamp(t.x, this.x - 26, this.x + 26), rise + 6, { prey: t })
    return true
  }
  /** A running jump that has the tab at its highest point. */
  private async run(t: Tab, { spot, x, y, rise, dir, start }: Plan) {
    this.meet(t, x, y)
    const back = start - dir * 70 * this.k
    if (!(await this.go(spot, back))) return false
    await this.eye(t, { gx: dir, gy: -0.6 })
    this.rig.pose('walk')
    if (!(await this.walkTo(start - dir * 14, 190))) return false
    const g = GRAVITY * this.k,
      v = Math.sqrt(2 * g * rise),
      vx = (x - this.x) / (v / g),
      far = x + vx * (v / g),
      to = this.under(clamp(far, spot.x0, this.stage.floor.x1), y) ?? spot
    const T = v / g + Math.sqrt((2 * (rise + to.y - spot.y)) / g)
    await this.leap(to, this.x + vx * T, rise, { run: vx * 0.6, prey: t })
    return true
  }
  /** Too high to reach from the ground: off the side of the window and through it. */
  private async wall(t: Tab, { x, y, side }: Plan) {
    const k = this.k,
      base = this.beside(side)
    if (!base) return false
    const at = clamp(y + 95 * k, base.y - LEAP * 0.85 * k, base.y - 60 * k),
      rise = clamp(at - 22 * k - y, 26 * k, 150 * k)
    this.meet(t, x, y)
    if (!(await this.go(base, side < 0 ? 165 * k : this.stage.width - 165 * k))) return false
    await this.eye(t, { gx: side * 0.4, gy: -1 })
    const g = GRAVITY * k,
      x0 = side < 0 ? 67 * k : this.stage.width - 67 * k,
      up1 = Math.sqrt((2 * rise) / g),
      vx = (x - x0) / up1
    const land = (s: Shelf) => x0 + vx * (up1 + Math.sqrt((2 * Math.max(1, s.y - at + rise)) / g))
    const to =
      [this.stage.headline, this.stage.floor].find(
        (s) => !!s && land(s) >= s.x0 && land(s) <= s.x1,
      ) ?? base
    await this.kick(side, at, to, land(to), rise, t)
    return true
  }
  /** Stands very still. The tab settles on its head; it flicks it up and catches it coming down. */
  private async head(t: Tab) {
    if (this.inForm() && !(await this.go(this.stage.headline ?? this.stage.floor, this.x)))
      return false
    t.mode = 'perch'
    t.seat = () => {
      const [x, y] = this.roof()
      return [x, y - 7 * this.k]
    }
    for (let i = 0; i < 70 && !t.settled; i++) {
      if (this.typing() || this.poked) return false
      this.rig.pose('stand', {
        gx: clamp((t.x - this.x) / 130, -1, 1),
        gy: clamp((t.y - this.on.y + 90) / 90, -1, 0.4),
      })
      await this.wait(100)
    }
    if (!t.settled) return false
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
    t.mode = 'tossed'
    t.settled = false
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
    return true
  }
  /** Waits for it to settle on the ground, creeps up, and lands on it with both feet. */
  private async pounce(t: Tab, { spot }: Plan) {
    if (this.on.id !== spot.id && !(await this.go(spot, this.x))) return false
    const s = this.on,
      dir = s.x1 - this.x > this.x - s.x0 ? 1 : -1,
      x = clamp(this.x + dir * rand(200, 280) * this.k, s.x0, s.x1)
    t.mode = 'perch'
    t.seat = () => [x, s.y - 9 * this.k]
    for (let i = 0; i < 70 && !t.settled; i++) {
      if (this.typing() || this.poked) return false
      this.rig.pose('stand', {
        gx: clamp((t.x - this.x) / 130, -1, 1),
        gy: clamp((t.y - this.on.y + 90) / 90, -1, 0.7),
      })
      await this.wait(100)
    }
    if (!t.settled) return false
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
    t.mode = 'pinned'
    t.settled = false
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
    this.eaten++
    this.sinceTour++
    this.rig.bite((this.eaten / FULL) * 0.8)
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
    return this.walkTo(x)
  }
  /** Up onto the form: a kick off the right side of the window if it is high, then from one thing to the next above it. */
  private async climb(steps: number) {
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
        await this.kick(1, at, first, first.x1, lift)
      }
    }
    for (let i = 0; i < steps; i++) {
      if (this.typing() || this.poked) return true
      await this.idle(rand(500, 1300), this.called)
      if (!(await this.hop())) break
    }
    return true
  }
  /** One up. */
  private async hop() {
    const form = this.stage.form,
      next = form[form.findIndex((s) => s.id === this.on.id) + 1]
    if (!next) return false
    if (Math.abs(this.x - clamp(this.x, next.x0, next.x1)) > 90 * this.k)
      await this.walkTo(clamp(this.x, next.x0, next.x1) + 60 * this.k)
    await this.leap(next, clamp(this.x, next.x0, next.x1), this.on.y - next.y + 24 * this.k)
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
  protected async live(first?: boolean) {
    if (this.rig.food || this.tabs.some((t) => t.mode === 'caught')) await this.eat()
    if (first) await this.idle(1200, this.called)
    for (;;) {
      if (this.cheering) {
        this.cheering = false
        this.rig.pose('tall', { happy: 1 })
        await this.leap(this.on, this.x, 60 * this.k)
        this.rig.pose('tall', { happy: 1 })
        await this.leap(this.on, this.x, 90 * this.k)
        this.rig.pose('tall', { happy: 1 })
        await this.wait(1200)
        await this.idle(500, this.called)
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
      if (this.eaten >= FULL || (this.eaten && !this.tabs.length)) {
        await new Promise<void>((done) => this.rig.gulp(done))
        this.eaten = 0
        this.rounds++
        for (let i = 0; this.tabs.length < this.o.tabs; i++) this.addTab(1 + i * 0.8)
        await this.idle(1500, this.called)
        continue
      }
      if (this.rounds >= 3 && !this.wanted) {
        await this.nap()
        continue
      } // enough for someone who is not looking
      if (this.sinceTour >= 2 && !this.wanted) {
        this.sinceTour = 0
        if (await this.climb(Math.floor(rand(1, 4)))) await this.idle(rand(900, 1800), this.called)
        continue
      }
      const free = this.tabs.filter((t) => t.wait <= 0),
        t =
          this.wanted ??
          free.sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[
            Math.random() < 0.65 ? 0 : free.length - 1
          ]
      if (t) await this.hunt(t)
      if (t === this.wanted) this.wanted = null
      await this.idle(t ? rand(300, 1100) : 900, this.called)
    }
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
