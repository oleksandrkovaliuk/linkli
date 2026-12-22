/* Lets Stilts loose on a page. It walks along real edges (floor, walls, the tops of fields), leaps between them on a
   gravity arc, and eats the tabs floating about. Needs stilts.js. */
;(() => {
  const NS = 'http://www.w3.org/2000/svg'
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)')
  const rand = (a, b) => a + Math.random() * (b - a)
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const mix = (a, b, k) => a + (b - a) * k
  const smooth = (v) => v * v * (3 - 2 * v)
  const rad = (d) => (d * Math.PI) / 180
  const SHADES = [62, 44, 54, 38, 66, 48]
  const GRAVITY = 1350,
    SOLE = 119.5,
    MIDDLE = 70,
    HEAD = 98 // in Stilts' own units: its sole, and heights above it
  const FULL = 6

  class Roamer {
    /** opts: size (px), layer (an svg over the page for the tabs), edges() -> { id: edge }, air() -> [x, y] a free spot for a tab,
        form: ids of edges in the form, watch() -> {x, y} what to look at while someone types, count: tabs at a time */
    constructor(svg, opts) {
      this.o = { size: 112, count: 6, ...opts }
      this.svg = svg
      this.k = this.o.size / 120
      Object.assign(svg.style, {
        position: 'absolute',
        left: 0,
        top: 0,
        width: `${this.o.size}px`,
        height: `${this.o.size}px`,
        transformOrigin: `50% ${(SOLE / 120) * 100}%`,
        willChange: 'transform',
      })
      this.edges = this.o.edges()
      this.on = this.edges.floor
      this.s = mix(this.on.from, this.on.to, 0.4)
      this.ang = 0
      this.tabs = []
      this.eaten = 0
      this.sinceTour = 1
      this.rounds = 0
      this.typedAt = -1e9
      this.wanted = null
      this.rig = new Stilts(svg, {
        trigger: svg,
        follow: document.documentElement,
        breathe: true,
        start: 'stand',
        sleepAfter: 1e6,
        onpaint: () => this.place(),
      })
      this.rig.rider = (dt) => this.ride(dt)
      svg.addEventListener('pointerup', () => {
        if (this.rig.state === 'roaming') this.poked = true
      })
      new ResizeObserver(() => this.measure()).observe(document.body)
      for (let i = 0; i < this.o.count; i++) this.addTab(i * 160)
      this.place()
      this.rig.run()
      if (!REDUCED.matches) this.live()
    }
    measure() {
      this.edges = this.o.edges()
      this.on = this.edges[this.on.id] ?? (this.inForm() ? this.edges.title : this.edges.floor)
      this.s = clamp(this.s, this.on.from, this.on.to)
      for (const t of this.tabs) if (!this.o.fits(t.hx, t.hy)) [t.hx, t.hy] = this.o.air(this.tabs)
      if (!this.jump) this.ang = this.on.ang
      this.place()
    }

    /* ---- where it is ---- */
    up(ang = this.ang) {
      return [Math.sin(rad(ang)), -Math.cos(rad(ang))]
    }
    sole() {
      return this.jump ? this.jump.sole : this.on.at(this.s)
    }
    head(h = HEAD) {
      const [x, y] = this.sole(),
        [ux, uy] = this.up(),
        r = (this.rig.p.y * 48 + 50 * this.rig.p.grow - HEAD + h) * this.k
      return [x + ux * r, y + uy * r]
    }
    place() {
      if (!this.rig) return
      const [x, y] = this.sole()
      this.rig.ang = this.ang
      this.svg.style.transform = `translate(${(x - this.o.size / 2).toFixed(2)}px, ${(y - (this.o.size * SOLE) / 120).toFixed(2)}px) rotate(${this.ang.toFixed(2)}deg)`
      // On the form it must never catch a click meant for a field.
      this.svg.style.pointerEvents = 'none'
      this.rig.el.all.style.pointerEvents = this.o.form.includes(this.on.id) ? 'none' : 'auto'
    }

    /* ---- every step ---- */
    ride(dt) {
      this.drift(dt)
      if (this.jump) {
        this.fly(dt)
        return true
      }
      if (this.walk) {
        this.stride(dt)
        return true
      }
      return false
    }
    stride(dt) {
      const w = this.walk,
        d = w.to - this.s,
        top = 135 * this.k,
        a = 620 * this.k
      if (this.urgent(w)) return this.halt(false)
      const want = Math.sign(d) * Math.min(top, Math.sqrt(2 * a * Math.abs(d)))
      w.v += clamp(want - w.v, -a * dt, a * dt)
      this.s += w.v * dt
      if (Math.abs(d) < 0.8 || (w.to - this.s) * d < 0) {
        this.s = w.to
        return this.halt(true)
      }
      this.rig.stroll(w.v / this.k, dt)
    }
    halt(ok) {
      const w = this.walk
      this.walk = null
      this.rig.pose('stand', { gx: 0.45 * Math.sign(w.v || 1) })
      w.done(ok)
    }
    urgent(w) {
      return this.poked || (this.typing() && !w.calm)
    }
    typing() {
      return performance.now() - this.typedAt < 4000
    }

    walkTo(s, calm) {
      s = clamp(s, this.on.from, this.on.to)
      if (Math.abs(s - this.s) < 3) return Promise.resolve(true)
      this.rig.pose('walk')
      return new Promise((done) => {
        this.walk = { to: s, v: 0, done, calm }
      })
    }

    /** Leaps to a spot on an edge. over: how far the arc clears the higher end. flip: extra full turns. prey: a tab to catch on the way. */
    leapTo(id, s, { over = 46, flip = 0, prey, vy } = {}) {
      const from = this.on,
        to = this.edges[id]
      s = clamp(s, to.from, to.to)
      const k = this.k,
        g = GRAVITY * k,
        a0 = from.ang,
        a1 = to.ang + 360 * flip
      const [ux, uy] = this.up(a0),
        [vx, vy1] = this.up(to.ang),
        [x0, y0] = from.at(this.s),
        [x1, y1] = to.at(s)
      const A = [x0 + ux * MIDDLE * k, y0 + uy * MIDDLE * k],
        B = [x1 + vx * MIDDLE * k, y1 + vy1 * MIDDLE * k]
      const rise = vy ? (vy * vy) / (2 * g) : Math.max(0, A[1] - B[1]) + over * k,
        v = Math.sqrt(2 * g * rise),
        fall = Math.max(1, B[1] - (A[1] - rise)),
        T = v / g + Math.sqrt((2 * fall) / g)
      // Which way that is as Stilts sees it, so it looks where it is going.
      const dx = B[0] - A[0],
        dy = B[1] - A[1],
        side = dx * Math.cos(rad(a0)) + dy * Math.sin(rad(a0))
      return new Promise((done) =>
        this.rig.leap(clamp(v / k, 200, 900), clamp(side / 160, -1, 1), (heel) => {
          const C = [A[0] + ux * heel * k, A[1] + uy * heel * k]
          this.jump = {
            A: C,
            V: [(B[0] - C[0]) / T, (B[1] - C[1] - (g * T * T) / 2) / T],
            g,
            T,
            t: 0,
            a0,
            a1,
            to,
            s,
            flip,
            prey,
            done,
            sole: [x0 + ux * heel * k, y0 + uy * heel * k],
          }
          this.rig.pose('rise')
        }),
      )
    }
    fly(dt) {
      const j = this.jump
      j.t += dt
      const u = clamp(j.t / j.T, 0, 1),
        leg = u < 0.18 ? 'rise' : u < 0.72 ? (j.flip ? 'ball' : 'tuck') : 'reach'
      if (leg !== j.leg) {
        j.leg = leg
        this.rig.pose(leg)
      }
      this.ang = mix(j.a0, j.a1, smooth(u))
      const x = j.A[0] + j.V[0] * j.t,
        y = j.A[1] + j.V[1] * j.t + (j.g * j.t * j.t) / 2,
        [ux, uy] = this.up()
      j.sole = [x - ux * MIDDLE * this.k, y - uy * MIDDLE * this.k]
      if (j.prey && !j.prey.eaten) {
        const [hx, hy] = this.head(),
          near = Math.hypot(hx - j.prey.x, hy - j.prey.y),
          last = j.near ?? Infinity
        j.near = near
        if (near < 34 * this.k || (near > last && near < 110 * this.k)) this.catch(j.prey)
      }
      if (j.t < j.T) return
      this.jump = null
      this.on = j.to
      this.s = j.s
      this.ang = j.to.ang
      if (this.edges[j.to.id] !== j.to) this.measure() // the page moved while it was in the air
      const [nx, ny] = this.up(),
        hit = -(j.V[0] * nx + (j.V[1] + j.g * j.T) * ny) / this.k
      this.rig.alight(clamp(hit, 120, 620))
      setTimeout(j.done, 330)
    }

    /* ---- tabs ---- */
    addTab(wait = 0) {
      const el = document.createElementNS(NS, 'g'),
        eye = 'var(--stilts-eye,#fff)',
        [hx, hy] = this.o.air(this.tabs),
        i = (this.made = (this.made ?? -1) + 1)
      el.innerHTML = `<rect x="-17" y="-11" width="34" height="22" rx="6.5" style="fill:color-mix(in srgb, currentColor ${SHADES[i % 6]}%, ${eye})"/><g fill="${eye}"><circle cx="-8.5" r="3"/><rect x="-2.5" y="-1.6" width="13" height="3.2" rx="1.6"/></g>`
      this.o.layer.append(el)
      const t = {
        el,
        hx,
        hy,
        x: hx + rand(-60, 60),
        y: REDUCED.matches ? hy : -60,
        vx: 0,
        vy: 0,
        clock: rand(0, 40),
        wait: wait / 1000,
        a: REDUCED.matches ? 1 : 0,
      }
      if (REDUCED.matches) t.x = hx
      el.addEventListener('pointerup', () => {
        this.wanted = t
        this.rounds = 0
        t.vy -= 160
        if (this.rig.state === 'asleep') this.rig.wake()
      })
      this.tabs.push(t)
      this.show(t)
    }
    drift(dt) {
      for (const t of this.tabs) {
        if (t.eaten) {
          this.sink(t, dt)
          continue
        }
        if ((t.wait -= dt) > 0) continue
        t.clock += dt
        t.a = Math.min(1, t.a + dt * 3)
        const calm = t.held ? 0.25 : 1,
          gx = t.hx + Math.sin(t.clock * 0.5) * 22 * calm,
          gy = t.hy + Math.sin(t.clock * 0.83 + 1) * 13 * calm
        t.vx += ((gx - t.x) * 7 - t.vx * 3.4) * dt
        t.vy += ((gy - t.y) * 7 - t.vy * 3.4) * dt
        t.x += t.vx * dt
        t.y += t.vy * dt
        this.show(t)
      }
    }
    show(t) {
      const turn = Math.sin(t.clock * 0.7) * 0.95,
        w = Math.max(0.14, Math.cos(turn)),
        z = 1.6 * this.k
      t.el.setAttribute(
        'transform',
        `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${(Math.sin(t.clock * 0.61 + 2) * 9 + t.vx * 0.05).toFixed(1)}) scale(${(z * w).toFixed(3)} ${z.toFixed(3)})`,
      )
      t.el.setAttribute('opacity', t.a.toFixed(2))
      t.el.style.cursor = 'pointer'
    }
    catch(t) {
      t.eaten = 1e-3
      t.from = [t.x, t.y, Math.cos(Math.sin(t.clock * 0.7) * 0.95)]
    }
    /** Turns on end over the head and slides in behind it. */
    sink(t, dt) {
      t.eaten += dt / 0.27
      const u = Math.min(1, t.eaten),
        a = smooth(Math.min(1, u * 1.8)),
        over = this.head(HEAD + 22),
        core = this.head(HEAD - 28),
        z = mix(1.6, 1.25, u) * this.k
      const aim = [
        mix(over[0], core[0], smooth(clamp(u * 1.7 - 0.7, 0, 1))),
        mix(over[1], core[1], smooth(clamp(u * 1.7 - 0.7, 0, 1))),
      ]
      t.el.setAttribute(
        'transform',
        `translate(${mix(t.from[0], aim[0], a).toFixed(1)} ${mix(t.from[1], aim[1], a).toFixed(1)}) rotate(${((90 + this.ang) * a).toFixed(1)}) scale(${(z * mix(t.from[2], 1, a)).toFixed(3)} ${z.toFixed(3)})`,
      )
      if (u < 1) return
      t.el.remove()
      this.tabs = this.tabs.filter((q) => q !== t)
      if (this.wanted === t) this.wanted = null
      this.eaten++
      this.sinceTour++
      this.rig.bite(this.eaten / FULL)
    }

    /* ---- what it does all day ---- */
    wait(ms) {
      return new Promise((r) => setTimeout(r, ms))
    }
    /** Hands the body back to its own habits for a while, and lets any trick or sulk run out. */
    async idle(ms) {
      this.rig.rest()
      const end = performance.now() + ms
      if (this.poked) {
        this.poked = false
        this.rig.press()
      }
      while (performance.now() < end || !['idle'].includes(this.rig.state)) {
        await this.wait(80)
        if (this.typing() && ['idle', 'asleep'].includes(this.rig.state)) break
        if (this.wanted && this.rig.state === 'idle') break
      }
      this.rig.enter('roaming')
    }
    inForm(id = this.on.id) {
      return this.o.form.includes(id)
    }
    async toFloor() {
      if (this.on.id === 'floor') return
      const f = this.edges.floor,
        [x] = this.on.at(this.s),
        s = this.inForm()
          ? Math.min(x - f.x, f.to - rand(20, 120))
          : x - f.x + this.up()[0] * rand(120, 220)
      await this.leapTo('floor', s, {
        over: 30,
        flip: Math.random() < 0.5 ? (s < x - f.x ? -1 : 1) : 0,
      })
    }
    /** Gets up to an edge of the form: by the wall if there is one, so it climbs rather than flies. */
    async toForm(id, share = 0.5, calm) {
      const e = this.edges[id]
      if (!e) return
      const s = mix(e.from, e.to, share),
        wall = this.edges.wall
      if (this.on.id === id) return this.walkTo(s, calm)
      if (!this.inForm() && wall) {
        if (this.on.id !== 'wall') {
          await this.toFloor()
          if (!(await this.toWall('wall', calm))) return
        }
        if (!(await this.walkTo(wall.y - e.y + 30, calm))) return
      }
      await this.leapTo(id, s, { over: 40 })
    }
    async toWall(id, calm) {
      const f = this.edges.floor,
        w = this.edges[id],
        right = w.ang < 0
      if (!(await this.walkTo(right ? f.to - 40 : f.from + 40, calm))) return false
      const low = 70 * this.k
      await this.leapTo(id, right ? low : w.to - low, { over: 30 })
      return true
    }
    async eat(t) {
      const f = this.edges.floor,
        k = this.k
      t.held = true
      const high = (f.y - t.y) / k - HEAD,
        sx = t.x - f.x
      if (high < 190 && sx > f.from - 30 && sx < f.to + 30) {
        await this.toFloor()
        if (!(await this.walkTo(t.x - f.x))) return (t.held = false)
        this.rig.pose({ gx: 0, gy: -1, yaw: 0 })
        await this.wait(260)
        const [, hy] = this.head(),
          v = Math.sqrt(2 * GRAVITY * k * Math.max(14 * k, hy - t.y + 4 * k))
        await this.leapTo('floor', t.x - f.x, {
          prey: t,
          vy: v,
          flip: Math.random() < 0.2 && high > 90 ? -1 : 0,
        })
      } else {
        // Too high to jump for: up the nearest wall, then off it and through the tab.
        const mid = (f.from + f.to) / 2,
          id =
            this.edges.left && sx < mid && t.y > this.edges.left.y + this.edges.left.from + 40
              ? 'left'
              : 'wall',
          w = this.edges[id]
        if (!w) return (t.held = false)
        if (this.on.id !== id) {
          await this.toFloor()
          if (!(await this.toWall(id))) return (t.held = false)
        }
        const right = w.ang < 0,
          lift = 26 * k,
          level = t.y + 8 * k
        if (!(await this.walkTo(right ? w.y - level : level - w.y))) return (t.held = false)
        this.rig.pose({ gx: 0, gy: -1, yaw: 0 })
        await this.wait(240)
        // Lands where an arc through the tab comes down.
        const g = GRAVITY * k,
          [x0, y0] = this.on.at(this.s),
          [ux] = this.up(),
          cx = x0 + ux * MIDDLE * k,
          v = Math.sqrt(2 * g * lift),
          pass = v / g + Math.sqrt((2 * Math.max(1, t.y + 20 * k - (y0 - lift))) / g)
        const T = v / g + Math.sqrt((2 * Math.max(1, f.y - MIDDLE * k - (y0 - lift))) / g)
        await this.leapTo('floor', cx + ((t.x - cx) / pass) * T - f.x, {
          vy: v,
          prey: t,
          flip: Math.random() < 0.6 ? (right ? -1 : 1) : 0,
        })
      }
      t.held = false
    }
    /** Someone is typing: stops where it is and watches. On the form it first gets out of the way, onto the heading. */
    async watch() {
      if (this.inForm()) await this.toForm('title', 0.5, true)
      while (this.typing()) {
        const p = this.o.watch(),
          [x, y] = this.head(HEAD - 25),
          q = rad(-this.ang),
          far = Math.hypot(p.x - x, p.y - y) || 1
        const dx = ((p.x - x) * Math.cos(q) - (p.y - y) * Math.sin(q)) / Math.max(far, 150),
          dy = ((p.x - x) * Math.sin(q) + (p.y - y) * Math.cos(q)) / Math.max(far, 150)
        this.rig.pose('stand', { gx: dx, gy: dy, tilt: dx * 5 })
        await this.wait(120)
      }
    }
    async live() {
      await this.idle(900)
      for (;;) {
        if (this.cheer) {
          this.cheer = false
          await this.celebrate()
          continue
        }
        if (this.poked) {
          await this.idle(400)
          continue
        }
        if (this.typing()) {
          await this.watch()
          await this.idle(300)
          continue
        }
        const left = this.tabs.filter((t) => !t.eaten && t.wait <= 0)
        if (this.eaten >= FULL || (this.eaten && !this.tabs.length)) {
          this.eaten = 0
          await new Promise((r) => this.rig.gulp(r))
          this.rounds++
          for (let i = this.tabs.length; i < this.o.count; i++) this.addTab(5000 + i * 900)
          await this.idle(1800)
          continue
        }
        if (this.rounds >= 3 && !this.wanted) {
          // enough for someone who is not looking
          await this.toFloor()
          this.rig.sleep()
          await this.nap()
          this.rounds = 0
          continue
        }
        if (this.sinceTour >= 2 && !this.wanted) {
          this.sinceTour = 0
          await this.tour()
          continue
        }
        if (left.length) {
          const [x] = this.sole()
          await this.eat(
            this.wanted && !this.wanted.eaten
              ? this.wanted
              : left.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[
                  Math.random() < 0.6 ? 0 : left.length - 1
                ],
          )
          await this.idle(Math.random() < 0.3 ? rand(1500, 3200) : rand(250, 700))
        } else await this.idle(1200)
      }
    }
    async nap() {
      while (
        !this.typing() &&
        !this.wanted &&
        !this.poked &&
        !this.cheer &&
        this.rig.state !== 'idle'
      )
        await this.wait(150)
      if (this.rig.state !== 'idle') this.rig.wake()
      await this.wait(1300)
    }
    /** Has a look at the form, unless someone is using it. */
    async tour() {
      const stops = this.o.form
        .filter((id) => this.edges[id] && (this.o.free?.(id) ?? true))
        .sort(() => Math.random() - 0.5)
        .slice(0, 2)
      for (const id of stops) {
        if (this.typing() || this.poked) return
        await this.toForm(id, rand(0.86, 1))
        if (!this.inForm()) return
        await this.idle(rand(900, 1900))
      }
      if (this.typing() || this.poked) return
      await this.toFloor()
      await this.idle(600)
    }
    async celebrate() {
      const pick = this.rig.pick
      this.rig.pick = () => 'double'
      this.rig.rest()
      this.rig.press()
      await this.wait(1900)
      this.rig.pick = pick
      await this.idle(600)
    }
  }
  window.Roamer = Roamer
})()
