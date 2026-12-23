import { inkLines } from './ink-lines'
import { LEAP, Mover, type Point, type Shelf, type Side } from './mover'
import { clamp, rand } from '@linkly/ui/stick/rig'

/* The logo, out for a walk around the app. It hops from its place in the sidebar onto whatever it can
   stand on: menu items, the page title, the titles in the list. Whatever is still unread draws it in: it
   hops there a few times, once, and moves on. After a while it goes home. */

const FAR = 210 // px it can jump across
const DEEP = 330 // px it will drop
const CURIOUS = 3 // unread things it goes to see in one outing

/** The unread things it has already been to. A new count on a menu item makes that one new again. */
const visited = new Set<string>()

export interface WandererOptions {
  size: number
  /** The logo it left. */
  home: Element
  onhome: () => void
}

export class Wanderer extends Mover {
  private ledges: Shelf[] = []
  private unread = new Map<string, string>() // ledge to what makes it news
  private curious = CURIOUS
  private called = false
  private over = false
  private homeBy = 0

  constructor(
    svg: SVGSVGElement,
    private o: WandererOptions,
  ) {
    super(svg, o.size)
    svg.style.position = 'fixed'
    this.survey()
    const { signal } = this.off
    addEventListener('scroll', () => this.measure(), { signal, passive: true })
    addEventListener('resize', () => this.measure(), { signal })
    const watch = window.setInterval(() => this.measure(), 250) // the list changes on its own, too
    signal.addEventListener('abort', () => clearInterval(watch))
    const home = this.homeShelf()
    this.start(home, home.x0, true)
  }
  /** Come back now. */
  call() {
    this.called = true
  }

  /* ---- the app as a place to stand on ---- */
  protected width() {
    return innerWidth
  }
  protected floor(): Shelf {
    return { id: 'floor', y: innerHeight, x0: 30, x1: innerWidth - 30 }
  }
  protected shelves() {
    return this.ledges
  }
  protected override leaves = true
  protected override outside([x, y]: Point): Side | undefined {
    const far = this.size
    if (y > innerHeight + far) return 'bottom'
    if (y < -far) return 'top'
    return x < -far ? 'left' : x > innerWidth + far ? 'right' : undefined
  }
  private homeShelf(): Shelf {
    const r = this.o.home.getBoundingClientRect(),
      x = r.left + r.width / 2
    return { id: 'home', y: r.top + (r.height * (this.rig?.sole ?? 117.5)) / 120, x0: x, x1: x }
  }
  private survey() {
    const half = this.size * 0.3,
      found: Shelf[] = [this.homeShelf(), this.floor()]
    this.unread.clear()
    const add = (id: string, y: number, left: number, right: number) => {
      if (y < this.size || y > innerHeight - 24 || right - left < half) return
      const middle = (left + right) / 2
      found.push({ id, y, x0: Math.min(left + half, middle), x1: Math.max(right - half, middle) })
    }
    const text = (id: string, el: HTMLElement) => {
      const box = el.getBoundingClientRect()
      if (box.bottom < 0 || box.top > innerHeight) return
      const line = inkLines(el)[0]
      if (line) add(id, line.top, line.left, Math.min(line.right, box.right))
    }
    let bottom = innerHeight
    for (const el of document.querySelectorAll<HTMLElement>('nav[aria-label=Main] a')) {
      const id = `nav-${el.getAttribute('href')}`,
        r = el.getBoundingClientRect()
      if (!r.width) continue // the menu of the other screen size
      if (el.dataset.unread && el.dataset.status !== 'active')
        this.unread.set(id, `${id} ${el.dataset.unread}`)
      const bar = el.closest('.glass-pill')
      if (bar) {
        // The phone's toolbar floats over the list, so nothing below its edge is in sight.
        bottom = bar.getBoundingClientRect().top
        add(id, bottom, r.left, r.right)
      } else if (el.dataset.status === 'active') add(id, r.top, r.left, r.right)
      else text(id, el)
    }
    const title = document.querySelector<HTMLElement>('main h1')
    if (title) text('title', title)
    for (const row of document.querySelectorAll<HTMLElement>('main [data-row-id]')) {
      const r = row.getBoundingClientRect()
      if (r.top > bottom - 12) break
      const id = `row-${row.dataset.rowId}`,
        name = row.querySelector<HTMLElement>('a > span, [aria-haspopup=dialog] > span')
      if (r.bottom <= 0 || !name) continue
      if (row.classList.contains('tab-marker')) this.unread.set(id, id)
      text(id, name)
    }
    this.ledges = found
  }
  private measure() {
    if (this.over) return
    // The window changed to the other layout, whose own logo is in place: this one must not be a second Stick.
    if (!this.o.home.getClientRects().length) return this.arrive()
    this.survey()
    if (!this.grounded || this.on.id === 'away') return
    const now = this.ledges.find((s) => s.id === this.on.id)
    if (now) {
      // Rides along when the page scrolls.
      this.x = clamp(this.x + now.x0 - this.on.x0, now.x0, now.x1)
      this.on = now
      return this.place()
    }
    // What it stood on is gone, or has scrolled away.
    this.interrupt()
    void this.drop()
  }
  private async drop() {
    await this.toss([this.x, this.on.y], [0, 0])
    await this.wait(350)
    void this.live()
  }
  protected override distracted() {
    return this.poked || this.called
  }

  /* ---- getting about ---- */
  private reaches(a: Shelf, b: Shelf) {
    const gap = Math.max(0, b.x0 - a.x1, a.x0 - b.x1),
      up = a.y - b.y
    return a !== b && gap < FAR && up < LEAP * 0.8 * this.k && up > -DEEP
  }
  /** The fewest hops from here to there. */
  private way(to: string): Shelf[] | null {
    const start = this.ledges.find((s) => s.id === this.on.id)
    if (!start) return null
    const from = new Map<Shelf, Shelf | null>([[start, null]])
    for (const s of from.keys()) {
      if (s.id === to) {
        const path: Shelf[] = []
        for (let q: Shelf | null = s; q && q !== start; q = from.get(q)!) path.unshift(q)
        return path
      }
      for (const next of this.ledges)
        if (!from.has(next) && next.id !== 'floor' && this.reaches(s, next)) from.set(next, s)
    }
    return null
  }
  private async follow(path: Shelf[]) {
    for (const { id } of path) {
      const to = this.ledges.find((s) => s.id === id)
      if (!to || !this.reaches(this.on, to)) return false
      const beside = to.x0 > this.on.x1 ? 1 : to.x1 < this.on.x0 ? -1 : 0
      const edge = beside > 0 ? this.on.x1 : beside < 0 ? this.on.x0 : clamp(this.x, to.x0, to.x1)
      if (!(await this.walkTo(edge, 250))) return false
      const inside = Math.min(12, (to.x1 - to.x0) / 2),
        x = beside > 0 ? to.x0 + inside : beside < 0 ? to.x1 - inside : this.x
      await this.leap(to, x, 9 + Math.abs(x - this.x) * 0.22)
      if (this.on.id !== id) return false
    }
    return true
  }

  /* ---- the outing ---- */
  /** The way to the nearest unread thing it hasn't been to. */
  private lure(): Shelf[] | null {
    if (this.curious <= 0) return null
    let best: Shelf[] | null = null
    for (const [id, news] of this.unread) {
      if (visited.has(news)) continue
      const path = this.way(id)
      if (path && path.length < 9 && (!best || path.length < best.length)) best = path
    }
    return best
  }
  /** Hops along something unread, and looks at it. */
  private async point(news: string) {
    visited.add(news)
    this.curious--
    const { id } = this.on
    let dir = this.x - this.on.x0 > this.on.x1 - this.x ? -1 : 1
    for (let i = 0; i < 3; i++) {
      const to = clamp(this.x + dir * 16, this.on.x0, this.on.x1)
      await this.leap(this.on, to, (i ? 26 : 34) * (this.k / 0.3))
      if (this.on.id !== id || this.bored()) return
      dir = -dir
    }
    this.rig.pose('stand', { gy: 0.9 })
    await this.wait(700)
  }
  private bored = () => this.called || performance.now() > this.homeBy
  protected async live(first?: boolean) {
    if (first) await this.wait(250)
    // On the bottom of the window there is less to do than up in the list.
    this.homeBy = performance.now() + rand(9, 14) * (this.on.id === 'floor' ? 1000 : 2000)
    if (this.poked) await this.idle(600, this.bored)
    const stops = Math.floor(rand(3, 6))
    for (let i = 0; i < stops && !this.bored(); i++) {
      const lure = this.lure(),
        id = lure?.at(-1)?.id ?? this.on.id,
        news = lure && this.unread.get(id)
      if (news) {
        if (await this.follow(lure)) {
          await this.point(news)
          await this.idle(rand(700, 1600), this.bored)
          continue
        }
        visited.add(news) // can't get there after all
        if (this.poked) await this.idle(600, this.bored)
        continue
      }
      const there = this.ledges.filter(
        (s) => s.id !== 'home' && s.id !== 'floor' && s.id !== this.on.id,
      )
      const ways = there.map((s) => this.way(s.id)).filter((p) => !!p && p.length < 5)
      const path = ways[Math.floor(Math.random() * ways.length)]
      if (path && !(await this.follow(path)) && this.poked) {
        await this.idle(600, this.bored)
        continue
      }
      await this.act()
    }
    await this.goHome()
  }
  /** Something to do where it is. */
  private async act() {
    const r = Math.random(),
      { x0, x1 } = this.on
    if (r < 0.35) {
      // Strolls to the other end and back a little.
      await this.walkTo(this.x - x0 > x1 - this.x ? x0 : x1, 150)
      if (!this.bored()) await this.walkTo(clamp(this.x + rand(-60, 60), x0, x1), 110)
    } else if (r < 0.55) this.poked = true // a trick, for no reason
    await this.idle(rand(1400, 4200), this.bored)
  }
  private async goHome() {
    for (let tries = 0; tries < 4; tries++) {
      const path = this.way('home')
      if (!path) break
      if (await this.follow(path)) return this.arrive()
      if (this.poked) await this.idle(600)
      this.called = false // it is on its way; a walk may take its time
    }
    // No way back up: hops off the bottom of the window, and drops in from above.
    const x = clamp(this.x + 40, 20, innerWidth - 20)
    await this.leap({ id: 'away', y: innerHeight + this.size * 1.5, x0: x, x1: x }, x, 16)
    await this.thrownOut('bottom')
  }
  /** Back in from the opposite side, straight to its place. */
  protected override async thrownOut(side: Side) {
    const home = this.homeShelf(),
      to: Point = [home.x0, home.y - 70 * this.k],
      out = this.size
    this.on = { ...home, id: 'away', y: innerHeight * 2 }
    this.x = home.x0
    await this.wait(250)
    const from: Point = {
      left: [innerWidth + out, to[1]] as Point,
      right: [-out, to[1]] as Point,
      top: [home.x0 + 60, innerHeight + out] as Point,
      bottom: [home.x0, -out] as Point,
    }[side]
    const rise = side === 'bottom' ? 0 : side === 'left' ? 90 : 40,
      high = Math.min(rise, Math.max(10, to[1]))
    await this.hurl(from, to, Math.max(0, from[1] - to[1] + high), 0, 0)
    this.land(this.homeShelf(), home.x0, side === 'bottom' ? home.y : high)
    await this.wait(350)
    this.arrive()
  }
  private arrive() {
    this.over = true
    this.o.onhome()
  }
}
