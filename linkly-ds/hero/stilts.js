/* Stilts: a tab that got up and walked. One SVG rig, no library.
   Body parts are springs, so any action can interrupt any other without a jump.
   Feet are planted and the knees are solved from them. Air time is plain gravity.
   The body is a solid in one flat colour: only its outline and the eyes show it turning.
   That idea follows Open Bot Avatar by Dominik Scholz (MIT). */
;(() => {
  const NS = 'http://www.w3.org/2000/svg'
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)')
  const rand = (a, b) => a + Math.random() * (b - a)
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const TAU = Math.PI * 2,
    GRAVITY = 1350,
    DOT = 9
  const STRIDE = 19,
    STANCE = 0.6 // each foot is down for 60% of a step, so both are down as weight changes over
  const mix = (a, b, k) => a + (b - a) * k
  const smooth = (v) => v * v * (3 - 2 * v)

  const REGULAR = {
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
  const SMALL = {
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
  }

  /* y is how far the head's underside is above the ground, as a share of standing height. yaw is in degrees: 180 is its back. */
  const STAND = {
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
  }
  POSES.sulk = { ...POSES.sleep, open: 0.8, mad: 1, yaw: 180, gx: 0, gy: 0 }

  /* spin: turns about the upright axis. flip: full turns, + is forwards. v: take-off speed. */
  const TRICKS = {
    hop: { v: 330, air: 'tuck' },
    spin: { v: 370, air: 'tuck', spin: 1 },
    front: { v: 390, air: 'ball', flip: 1 },
    back: { v: 390, air: 'ball', flip: -1 },
    double: { v: 510, air: 'ball', flip: -2 },
  }
  const PATIENCE = 5
  const LEAVES = 1.18 // legs straight and heels up: the height at which the toes leave the ground
  /* A breath of hang at the top, then a slightly quicker fall. */
  const pull = (v) => GRAVITY * (Math.abs(v) < 95 ? 0.72 : v < 0 ? 1.12 : 1)
  const airTime = (v) => {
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
  function solid({ W, H, top, foot, deep, round }) {
    const pts = []
    for (const k of [0, 0.3, 0.55, 0.75, 0.9, 1]) {
      const e = round * (1 - Math.sqrt(1 - k * k)),
        z = deep - round + round * k
      const corner = (cx, cy, rad, from) => {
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
  function silhouette(pts, yaw, pitch) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch)
    const q = pts
      .map(([x, y, z]) => [x * c + z * s, y * cp + (z * c - x * s) * sp])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const side = (list) => {
      const h = []
      for (const p of list) {
        while (h.length > 1) {
          const a = h[h.length - 2],
            b = h[h.length - 1]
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
      const a = h[(i || h.length) - 1],
        b = h[(i + 1) % h.length],
        cut = (q) => Math.min(0.5, 2 / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)),
        u = cut(a),
        v = cut(b)
      d += `${i ? 'L' : 'M'}${n(p[0] + (a[0] - p[0]) * u)} ${n(p[1] + (a[1] - p[1]) * u)}Q${n(p[0])} ${n(p[1])} ${n(p[0] + (b[0] - p[0]) * v)} ${n(p[1] + (b[1] - p[1]) * v)}`
    })
    return d + 'Z'
  }
  /** One eye: a rounded bar, half sizes w and h, its ends bent down by k. Pill, squint, shut and smiling are all this. */
  function bean(cx, cy, w, h, k) {
    const q = Math.min(w, h),
      fx = w - q,
      fy = h - q,
      out = []
    const at = (x, y) => out.push(`${n(cx + x)} ${n(cy + y + k * ((x / w) ** 2 - 0.5))}`)
    ;[
      [1, -1, -1],
      [1, 1, 0],
      [-1, 1, 1],
      [-1, -1, 2],
    ].forEach(([sx, sy, a]) => {
      for (let i = 0; i <= 6; i++) {
        const t = (a + i / 6) * (TAU / 4)
        at(sx * fx + Math.cos(t) * q, sy * fy + Math.sin(t) * q)
      }
      if (sx === sy) for (let i = 1; i < 6; i++) at(sx * fx * (1 - i / 3), sy * h)
    })
    return `M${out.join('L')}Z`
  }

  /* ---- all caught up: open tabs circle, then go in one by one ---- */
  const SHADES = [62, 44, 54, 38, 66, 48]
  const HEIGHTS = [-15, 7, -5, 13, -10, 2]
  const PEEL = 1.5,
    EVERY = 0.25,
    DIVE = 0.52 // when the first tab leaves the circle, the gap between tabs, how long each takes to go in
  const goesIn = (i) => PEEL + i * EVERY + DIVE
  /** Where tab i is on the circle: it swoops in from outside and the whole ring speeds up. */
  function orbit(i, count, t, cy) {
    const a = (i / count) * TAU + 2.4 * t + 1.1 * t * t,
      late = clamp((t - i * 0.06) / 0.8, 0, 1),
      R = 74 + 120 * (1 - late) ** 3
    const x = Math.cos(a),
      z = Math.sin(a)
    return {
      x: 60 + x * R,
      y: cy + HEIGHTS[i] + z * R * 0.24 + x * R * 0.14,
      z,
      wide: z,
      size: 1 + z * 0.14,
      roll: 8 - z * 5,
      a: clamp(late * 4, 0, 1),
    }
  }
  function flyTabs(el, count, t, cy, roof) {
    ;[...el.tabs].forEach((tab, i) => {
      const u = (t - PEEL - i * EVERY) / DIVE
      if (!t || i >= count || u >= 1) {
        tab.setAttribute('opacity', 0)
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
        const c1 = [q.x + (next.x - q.x) * 17, q.y + (next.y - q.y) * 17 - 14],
          b = [m ** 3, 3 * m * m * k, 3 * m * k * k, k ** 3]
        front = front && k < 0.5
        q = {
          ...q,
          x: b[0] * q.x + b[1] * c1[0] + b[2] * 60 + b[3] * 60,
          y: b[0] * q.y + b[1] * c1[1] + b[2] * (roof - 74) + b[3] * (roof + 20),
          wide: mix(q.wide, q.wide < 0 ? -1 : 1, turn),
          size: mix(q.size, 0.92, turn),
          roll: mix(q.roll, 90, turn),
        }
      }
      const home = front ? el.before : el.behind
      if (tab.parentNode !== home) home.append(tab)
      const w = Math.max(0.14, Math.abs(q.wide))
      tab.setAttribute('opacity', n(q.a))
      tab.setAttribute(
        'transform',
        `translate(${n(q.x)} ${n(q.y)}) rotate(${n(q.roll)}) scale(${(q.size * w).toFixed(3)} ${q.size.toFixed(3)})`,
      )
      tab.lastChild.setAttribute('opacity', q.wide > 0.2 ? 1 : 0) // the far side of a tab is blank
    })
  }

  function parts(svg) {
    svg.setAttribute('viewBox', '0 0 120 120')
    svg.style.overflow = 'visible'
    const site = '<rect width="24" height="16" rx="5" fill="currentColor" opacity="0"/>'
    const eye = 'var(--stilts-eye,#fff)'
    const tabs = SHADES.map(
      (k) =>
        `<g data-part="tab" opacity="0"><rect x="-17" y="-11" width="34" height="22" rx="6.5" style="fill:color-mix(in srgb, currentColor ${k}%, ${eye})"/><g fill="${eye}"><circle cx="-8.5" r="3"/><rect x="-2.5" y="-1.6" width="13" height="3.2" rx="1.6"/></g></g>`,
    ).join('')
    svg.innerHTML = `
      <g data-part="behind">${tabs}</g><g data-part="sites">${site.repeat(4)}</g>
      <g data-part="all">
        <path data-part="l" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>
        <path data-part="r" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>
        <g data-part="head"><path data-part="skull" fill="currentColor"/>
          <g data-part="eyes"><path fill="var(--stilts-eye,#fff)"/><path fill="var(--stilts-eye,#fff)"/><path fill="currentColor"/><path fill="currentColor"/></g></g>
      </g>
      <circle data-part="dot" fill="currentColor" stroke="var(--stilts-eye,#fff)" stroke-width="3" paint-order="stroke" opacity="0"/><g data-part="before"></g>`
    return {
      ...Object.fromEntries(
        [...svg.querySelectorAll('[data-part]')].map((n) => [n.dataset.part, n]),
      ),
      tabs: svg.querySelectorAll('[data-part=tab]'),
    }
  }

  const n = (v) => Math.round(v * 100) / 100
  const headY = (g, p, air) => g.ground - p.y * g.stand - air

  function draw(
    el,
    g,
    p,
    {
      air = 0,
      phase = 0,
      stride = STRIDE,
      breath = 0,
      dot,
      wx = 0,
      wz = 0,
      rot = 0,
      twist = 0,
      sites = 0,
      dist = 0,
      sway: [swayX, swayY] = [0, 0],
      party = 0,
    },
  ) {
    // One step: heel down, roll over the foot, push off the toe, swing through with the knee leading.
    const along = clamp(Math.abs(stride) / STRIDE, 0, 1) * p.walk,
      sway = Math.sin(phase * TAU) * 1.6 * along
    const step = (o) => {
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
      stance = (p.yaw * Math.PI) / 180 + twist + look * p.walk
    const yaw = stance + look * (1 - p.walk) + swayX,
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
    const leg = (side, fx, fy, roll) => {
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
      const out =
        Math.sqrt(Math.max(0, bone * bone - (d * d) / 4)) * mix(side * turn, aside, p.knee)
      const kx = (x0 + x1) / 2 + (dy / d) * out,
        ky = Math.min(g.ground - air - side * hip * aside * tip, (y0 + y1) / 2 - (dx / d) * out)
      const m = (u, v) => u + (v - u) * 0.72
      return `M${n(x0)} ${n(y0)}L${n(m(x0, kx))} ${n(m(y0, ky))}Q${n(kx)} ${n(ky)} ${n(m(x1, kx))} ${n(m(y1, ky))}L${n(x1)} ${n(y1)}l${n(Math.cos(t) * g.toe * (0.8 * p.face * turn + 0.6 * aside))} ${n(drop)}`
    }
    el.l.setAttribute('d', leg(-1, p.lx + a.x, p.ly + a.y, p.tl + a.toe))
    el.r.setAttribute('d', leg(1, p.rx + b.x, p.ry + b.y, p.tr + b.toe))
    const depth = 1 + wz * 0.05
    el.all.setAttribute(
      'transform',
      `translate(${n(wx + 60 * (1 - depth))} ${n(wz * 6 + g.ground * (1 - depth))}) scale(${n(depth)}) rotate(${n(rot)} ${n(hx)} ${n(hy - g.H * 0.3)})`,
    )
    const sy = p.squash + breath,
      sx = 1 + (1 - sy) * 0.6
    el.head.setAttribute(
      'transform',
      `translate(${n(hx)} ${n(hy + g.leg * 0.08)}) rotate(${n(lean)}) scale(${(sx * p.grow).toFixed(4)} ${(sy * p.grow).toFixed(4)})`,
    )

    el.skull.setAttribute('d', silhouette((g.solid ??= solid(g)), yaw, pitch))

    // The eyes lie on the front face and foreshorten with it.
    const [e1, e2, b1, b2] = el.eyes.children,
      seen = face * Math.cos(pitch) > 0.03
    el.eyes.setAttribute('opacity', seen ? 1 : 0)
    el.eyes.setAttribute(
      'transform',
      `matrix(${face.toFixed(4)} ${(-edge * Math.sin(pitch)).toFixed(4)} 0 ${Math.cos(pitch).toFixed(4)} ${n(g.deep * edge)} ${n(g.deep * face * Math.sin(pitch))})`,
    )
    if (seen) {
      const open = clamp(p.open, 0, 1.15),
        shut = 1 - smooth(clamp(open / 0.35, 0, 1)),
        glad = clamp(p.happy, 0, 1),
        cy = -g.H * 0.52 + p.gy * 4
      const w = mix(mix(g.rx, g.rx * 1.5, shut), g.rx * 1.65, glad),
        h = mix(mix(g.ry * Math.max(open, 0.24), g.rx * 0.38, shut), g.rx * 0.44, glad),
        k = mix(-g.rx * 0.95 * shut, g.rx * 1.35, glad)
      ;[
        [e1, b1, -1],
        [e2, b2, 1],
      ].forEach(([eye, brow, side]) => {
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
        brow.setAttribute('opacity', p.mad > 0.03 && shut < 0.9 ? 1 : 0)
      })
    }
    if (party || el.partying) {
      el.partying = party
      flyTabs(el, g.tabs, party, g.ground - 66, headY(g, p, air) - g.H * p.grow)
    }

    if (dot) {
      el.dot.setAttribute('cx', n(dot.x))
      el.dot.setAttribute('cy', n(dot.y))
    }
    el.dot.setAttribute('opacity', dot ? n(clamp(dot.a, 0, 1)) : 0)
    el.dot.setAttribute('stroke-width', wz < -0.02 ? 3 : 0)
    const first = wz > 0.02 ? el.dot : el.all
    if (el.under !== first) {
      el.under = first
      first.parentNode.insertBefore(first, el.sites.nextSibling)
    }

    // The sites being checked roll past underfoot. Once passed, they go solid.
    ;[...el.sites.children].forEach((r, i) => {
      if (!sites) {
        r.setAttribute('opacity', 0)
        return
      }
      const x = 172 - ((dist + i * 62) % 248),
        edge = clamp(Math.min(172 - x, x + 76) / 34, 0, 1)
      r.setAttribute('x', n(x))
      r.setAttribute('y', n(g.ground + g.leg / 2 - 16))
      r.setAttribute('opacity', n(edge * sites * (0.13 + 0.3 * clamp((58 - x) / 14, 0, 1))))
    })
  }

  /** Where the tip of a standing foot is, and how far from the dot's centre the body stands to reach it with a short swing. */
  function toeTip(g, p, side) {
    const a = (p.yaw * Math.PI) / 180,
      c = Math.cos(a),
      [fx, fy, tr] = side < 0 ? [p.lx, p.ly, p.tl] : [p.rx, p.ry, p.tr],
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
  const reachOf = (g) => toeTip(g, { ...STAND, yaw: AIM }, 1).x - 60 + DOT + g.leg / 2 + 9

  function setup(el, g) {
    el.l.setAttribute('stroke-width', g.leg)
    el.r.setAttribute('stroke-width', g.leg)
    el.dot.setAttribute('r', DOT)
  }

  class Stilts {
    /** opts: small, trigger (hover/press area), follow (area whose pointer it watches), breathe, sleepAfter (s),
        roam (may leave its own box: walks round the dot, sites roll past), start ('sleep' | 'stand'), onstate(state),
        onpaint(). Something that moves it about a page sets rider(dt), called every step, and ang, how far the page has it turned. */
    constructor(svg, opts = {}) {
      this.o = { sleepAfter: 20, start: 'sleep', trigger: svg, ...opts }
      this.svg = svg
      this.g = opts.small ? SMALL : REGULAR
      this.el = parts(svg)
      setup(this.el, this.g)
      this.p = { ...POSES[this.o.start] }
      this.v = {}
      this.to = { ...this.p }
      for (const k in SPRINGS) this.v[k] = 0
      this.air =
        this.vair =
        this.rot =
        this.twist =
        this.party =
        this.wx =
        this.wz =
        this.phase =
        this.dist =
        this.clock =
        this.sites =
          0
      this.stride = 0
      this.tempo = 1
      this.combo = 0
      this.landedAt = -1e9
      this.dot = null
      this.trip = null
      this.flight = null
      this.full = this.ang = 0
      this.rider = null
      this.timers = new Set()
      this.state = this.o.start === 'sleep' ? 'asleep' : 'idle'
      this.hover = false
      this.visible = true
      this.paint()
      this.listen()
      if (this.state === 'idle') this.rest()
    }

    /* ---- plumbing ---- */
    after(ms, fn) {
      const t = setTimeout(() => {
        this.timers.delete(t)
        fn()
      }, ms)
      this.timers.add(t)
    }
    script(...beats) {
      let t = 0
      for (const [wait, fn] of beats) this.after((t += wait), fn)
    }
    enter(state) {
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
      this.o.onstate?.(state)
    }
    pose(name, more) {
      Object.assign(this.to, typeof name === 'string' ? POSES[name] : name, more)
      if (REDUCED.matches) {
        this.p = { ...this.to, walk: 0 }
        for (const k in this.v) this.v[k] = 0
        this.paint()
        return
      }
      this.run()
    }
    paint() {
      const live = this.o.breathe && !REDUCED.matches,
        low = this.state === 'asleep' || this.state === 'sulking'
      const breath = live ? Math.sin(this.clock * (low ? 1.5 : 2.4)) * (low ? 0.032 : 0.008) : 0
      draw(this.el, this.g, this.p, {
        air: this.air,
        phase: this.phase,
        stride: this.stride,
        breath,
        dot: this.dot,
        wx: this.wx,
        wz: this.wz,
        rot: this.rot,
        twist: this.twist,
        party: this.party,
        sway:
          live && !low
            ? [0.07 * Math.sin(this.clock * 1.03), 0.035 * Math.sin(this.clock * 1.34 + 1)]
            : undefined,
        sites: this.sites,
        dist: this.dist,
      })
      this.o.onpaint?.()
    }
    run() {
      if (this.raf || !this.visible) return
      let last = performance.now()
      const tick = (now) => {
        let left = Math.min(0.05, (now - last) / 1000)
        last = now
        let busy = false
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
    step(dt) {
      let busy = false
      this.clock += dt
      if (this.full) this.to.grow = this.full
      for (const k in SPRINGS) {
        if (k === 'y' && this.pushing) continue
        const z = SPRINGS[k][1],
          w = SPRINGS[k][0] * TAU * this.tempo,
          d = this.to[k] - this.p[k]
        if (Math.abs(d) < 0.002 && Math.abs(this.v[k]) < 0.01) {
          this.p[k] = this.to[k]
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
        this.dist += (dt * 1.25 * 2 * this.stride) / STANCE
      }
      const want = this.state === 'checking' && this.o.roam ? 1 : 0
      if (this.sites !== want) {
        this.sites = clamp(this.sites + Math.sign(want - this.sites) * dt * 4, 0, 1)
        busy = true
      }
      if (this.dot && !this.dot.still) {
        busy = true
        this.rollDot(dt)
      }
      return busy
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
      this.combo = performance.now() - this.landedAt < 700 ? this.combo + 1 : 1
      if (this.combo > PATIENCE) return this.sulk()
      this.enter('jumping')
      this.windup = true
      this.pose('crouch', { mad: this.temper() })
      this.after(this.p.y < 0.6 ? 40 : 165, () => {
        this.trick = this.pick()
        this.windup = false
        this.pushing = true
        this.launch = TRICKS[this.trick].v * (this.g === SMALL ? 0.8 : 1)
        this.v.y = 0
        this.drive = (this.launch / this.g.stand) ** 2 / (2 * Math.max(0.2, LEAVES - this.p.y))
        this.pose({ y: LEAVES, squash: 1.08, toe: 56, gy: -0.8, tilt: 0 })
      })
    }
    /** For a rider: crouches, pushes off at v and hands over the moment the toes leave the ground. */
    leap(v, gx, onleave) {
      this.pose('crouch', { gx, gy: -0.5 })
      this.after(190, () => {
        this.onleave = onleave
        this.pushing = true
        this.launch = v
        this.v.y = 0
        this.drive = (v / this.g.stand) ** 2 / (2 * Math.max(0.2, LEAVES - this.p.y))
        this.pose({ y: LEAVES, squash: 1.08, toe: 56, gy: -0.8, tilt: 0 })
      })
    }
    /** For a rider: touched down at v. The body keeps falling and the legs catch it. */
    alight(v) {
      this.v.y = -v / this.g.stand
      this.v.squash -= 1.6 * Math.min(1.3, v / 330)
      this.pose('stand', { y: 0.62, squash: 0.95, gy: 0.4 })
      this.after(150, () => this.pose('stand'))
    }
    /** For a rider: one step's worth of walking at vx, + is to its right. */
    stroll(vx, dt) {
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
    temper() {
      return clamp((this.combo - 2) / (PATIENCE - 2), 0, 1) * 0.85
    }
    /** Never the same twice running. A streak goes through every trick, then ends on the double. */
    pick() {
      if (this.combo === PATIENCE) return 'double'
      if (this.combo === 2 || !this.bag?.length)
        this.bag = ['spin', 'front', 'back'].sort(() => Math.random() - 0.5)
      if (this.combo <= 1 && this.last !== 'hop') return (this.last = 'hop')
      const i = this.bag[0] === this.last && this.bag.length > 1 ? 1 : 0
      return (this.last = this.bag.splice(i, 1)[0])
    }
    takeOff() {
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
    fly(dt) {
      const f = this.flight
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
    land() {
      const speed = -this.vair / this.g.stand,
        hit = Math.min(1.3, -this.vair / 330),
        f = this.flight,
        again = this.queued
      this.flight = null
      this.air = this.vair = this.rot = this.twist = 0
      this.landedAt = performance.now()
      this.queued = false
      this.v.y = -speed
      this.v.squash -= 1.6 * hit // the body keeps falling, the legs catch it
      if (this.state === 'checking') return this.pose('walk')
      if (this.state !== 'jumping' && this.state !== 'reading') return this.pose('stand')
      this.pose({ ...STAND, y: 0.7, squash: 0.95, gx: 0.3, gy: 0.4, mad: this.temper() })
      if (again) return this.after(90, () => this.press())
      if (this.pressed) return this.pose('crouch', { mad: this.temper() })
      const up = this.hover ? 'tall' : 'stand'
      this.script([150, () => this.pose(up, { mad: this.temper(), gy: 0 })])
      if (f.spin || Math.abs(f.flip) > 1)
        this.script(
          [190, () => this.pose({ gx: -0.8, tilt: -4 })],
          [170, () => this.pose({ gx: 0.8, tilt: 4 })],
          [170, () => this.pose({ gx: -0.3, tilt: -1 })],
          [180, () => this.rest()],
        )
      else this.script([330, () => this.blink()], [260, () => this.rest()])
    }
    /** Pushed too far: glares, stamps, turns its back. Only a fresh hover wins it round. */
    sulk() {
      this.enter('sulking')
      this.combo = 0
      this.pressed = false
      const stamp = [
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
            this.peek()
          },
        ],
      )
      if (this.touch) this.after(6500, () => this.forgive())
    }
    peek() {
      this.after(rand(3200, 5200), () => {
        this.pose({ yaw: 118 })
        this.after(900, () => this.pose({ yaw: 180 }))
        this.peek()
      })
    }
    forgive() {
      this.enter('waking')
      this.pose({ yaw: 0, mad: 0.4, open: 1 })
      this.script(
        [330, () => this.pose('stand', { y: 0.45, gx: 0 })],
        [170, () => this.pose('stand', { gx: 0 })],
        [380, () => this.rest()],
      )
    }

    /* ---- walking ---- */
    /** Walks round a point on the ground: past the front, back behind it. a and to are angles. */
    travel(dt) {
      const t = this.trip,
        speed = 84
      let vx
      if (t.R) {
        t.a = Math.min(t.to, t.a + (speed / t.R) * dt)
        this.wx = t.c - t.R * Math.cos(t.a)
        this.wz = Math.sin(t.a)
        vx = Math.sin(t.a)
      } else {
        const d = t.to - this.wx
        vx = Math.sign(d)
        this.wx += clamp(d, -speed * dt, speed * dt)
        this.wz -= this.wz * Math.min(1, dt * 5)
      }
      this.stride += (STRIDE * vx - this.stride) * Math.min(1, dt * 14)
      this.phase += (speed * dt * STANCE) / (2 * STRIDE)
      const dir = vx < 0 ? -1 : 1
      Object.assign(this.to, { face: dir, knee: 1, yaw: 32 * vx, tilt: 4 * vx })
      if (this.dot && t.R) {
        this.to.gx = clamp((this.dot.x - 60 - this.wx) / 40, -1, 1)
        this.to.gy = 0.75
      }
      if (t.R ? t.a >= t.to : Math.abs(t.to - this.wx) < 0.05 && Math.abs(this.wz) < 0.03) {
        this.trip = null
        Object.assign(this.to, { walk: 0, knee: 0, yaw: 0 })
        t.then()
      }
    }
    /** Steps up to the dot, or back from it, until a short swing of the foot reaches it. */
    approach(then) {
      const side = this.dot.x - 60 - this.wx < 0 ? -1 : 1,
        to = this.dot.x - 60 - side * reachOf(this.g)
      if (Math.abs(to - this.wx) < 4 && Math.abs(this.wz) < 0.03) return then(side)
      this.pose('walk', { gy: 0.7 })
      this.trip = { to, then: () => then(side) }
    }
    /** The parameters of the foot on that side: how far out, how high, how the toe points. */
    foot(side, out, up, toe) {
      return side < 0 ? { lx: -out, ly: up, tl: toe } : { rx: out, ry: up, tr: toe }
    }
    circle(from, to, then) {
      const c = this.dot.x - 60
      this.pose('stand', { walk: 1 })
      this.trip = { c, R: Math.abs(c - this.wx), a: from, to, then }
    }

    /* ---- small habits ---- */
    blink(twice) {
      this.pose({ open: 0.15 })
      this.after(90, () => {
        this.pose({ open: 1 })
        if (twice) this.after(150, () => this.blink())
      })
    }
    rest() {
      this.enter('idle')
      this.quietAt = performance.now() + this.o.sleepAfter * 1000
      if (Math.abs(this.wx) > 0.5 || Math.abs(this.wz) > 0.02) {
        if (REDUCED.matches) {
          this.wx = this.wz = 0
        } else {
          this.pose('walk', { gy: 0 })
          this.trip = { to: 0, then: () => this.rest() }
          return
        }
      }
      this.wz = 0
      this.pose(this.hover ? 'tall' : 'stand')
      this.habit()
    }
    habit() {
      this.after(rand(1800, 4600), () => {
        if (this.hover) {
          this.blink()
          return this.habit()
        }
        if (performance.now() > this.quietAt) return this.sleep()
        if (this.watching) {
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

    glance() {
      const gx = Math.random() < 0.5 ? -0.9 : 1
      this.pose({ gx, gy: rand(-0.4, 0.3), tilt: gx * 2 })
      this.after(rand(700, 1300), () => this.pose({ gx: 0.45, gy: 0, tilt: 0 }))
    }
    stretch() {
      this.pose({ y: 0.8, squash: 0.96 })
      this.script(
        [260, () => this.pose({ y: 1.16, squash: 1.07, open: 0, toe: 50, gy: -0.6 })],
        [900, () => this.pose('stand')],
        [900, () => this.habit()],
      )
    }
    /** Plops down with its legs out, looks about, wiggles its feet, gets up again. */
    sit() {
      this.pose({ y: 0.4, gy: 0.5 })
      const wiggle = [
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
    wake(then) {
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
            this.wx = this.wz = 0
            this.pose('sleep')
          },
        ],
      )
    }
    /** Something is loading. Then call checked() if there was nothing, news() if there was, done() if everything is read. */
    check() {
      if (this.dot) return
      this.wake(() => {
        this.enter('checking')
        this.pose('walk')
        if (this.o.roam) return
        const look = (gx) =>
          this.after(620, () => {
            this.pose({ gx })
            look(-gx)
          })
        look(0.1)
      })
    }
    /** Nothing new: stops walking and carries on as before. */
    checked() {
      if (this.state === 'checking') {
        this.rest()
        this.blink()
      }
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
    feast(dt) {
      const t = (this.party += dt),
        turning = clamp((t - 0.35) / 1.05, 0, 1)
      this.twist = smooth(turning) * TAU
      this.air = 7 * Math.sin(Math.PI * turning) // spins once, trying to watch them all
      if (t > 0.35 && t < 1.4) Object.assign(this.to, { gx: 0.3, toe: 40 })
      else if (t >= 1.4 && t < goesIn(0)) Object.assign(this.to, { gx: 0, gy: -1, toe: 0, y: 1 })
      while (this.eaten < this.g.tabs && t >= goesIn(this.eaten)) this.swallow(++this.eaten)
    }
    swallow(i) {
      this.bite(i / this.g.tabs)
      this.pose({ y: 1 - 0.17 * (i / this.g.tabs) }) // heavier each time
      if (i < this.g.tabs) return
      this.party = this.twist = this.air = 0
      this.paint()
      this.gulp(() => this.rest())
    }
    /** One more tab inside: share is how full it is, 0 to 1. It stays that size until it gulps. */
    bite(share) {
      this.full = 1 + 0.42 * share
      this.v.y -= 3.2
      this.v.squash -= 1.5
      this.v.grow += 0.5
      this.run()
    }
    gulp(then) {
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
          this.dot = { x: 118, y: rest, a: 1, still: true }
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
    rollDot(dt) {
      const o = this.dot,
        g = this.g,
        lean = Math.tan((this.p.tilt * Math.PI) / 180)
      const dx = o.x - 60 - this.wx - g.H * lean,
        reach = g.top + DOT + 1.5
      const off = clamp(Math.abs(dx) - (g.W / 2 - g.top), 0, reach * 0.99),
        drop = Math.sqrt(reach ** 2 - off ** 2),
        slope = off / drop + lean
      const roof = headY(g, this.p, this.air) - g.H * this.p.squash + g.top - drop + dx * lean
      if (o.gone) {
        o.vy += GRAVITY * dt
        o.x += o.vx * dt
        o.y += o.vy * dt
        o.a -= dt * 1.9
        if (o.a <= 0) this.dot = null
        return
      }
      if (o.mode === 'fall') {
        o.vy += GRAVITY * dt
        o.y += o.vy * dt
        if (o.y >= roof && o.vy > 0) {
          o.y = roof
          if (o.hits++ === 0) {
            // bonk
            this.v.y -= 6
            this.v.squash -= 2.4
            o.vy *= -0.36
            this.pose({ open: 0.15, gy: -0.3 })
            this.script([170, () => this.pose({ open: 1.1, gy: -1 })])
          } else {
            o.mode = 'roll'
            o.vx = 24
            this.pose({ tilt: 7, gx: 0.6 })
          }
        }
      } else if (o.mode === 'roll') {
        o.vx = Math.min(80, o.vx + ((600 * slope) / (1 + slope * slope) + 10) * dt)
        o.x += o.vx * dt
        o.y = roof
        this.to.gx = clamp(dx / 30, 0, 1)
        if (off > reach * 0.78) {
          o.mode = 'free'
          o.vy = 90
          o.vx = this.o.roam ? 62 : 40
          this.pose({ tilt: 4, gx: 1, gy: 0.9 })
        }
      } else {
        o.vy += GRAVITY * dt
        o.x += o.vx * dt
        o.y += o.vy * dt
        // Slides down the side of the head, not through it.
        const top = headY(g, this.p, this.air) - g.H * this.p.squash + g.top,
          near = o.x - 60 - this.wx - g.H * lean * 0.5
        if (
          Math.abs(this.wz) < 0.05 &&
          o.vy > 0 &&
          o.y < headY(g, this.p, this.air) + DOT / 2 &&
          Math.abs(near) < g.W / 2 + DOT
        ) {
          const up = Math.max(0, top - o.y),
            wall = g.W / 2 - g.top + Math.sqrt(Math.max(0, reach ** 2 - up ** 2)),
            dir = near < 0 ? -1 : 1
          if (Math.abs(near) < wall) o.x += dir * (wall - Math.abs(near))
        }
        if (o.y >= o.rest) {
          o.y = o.rest
          o.vy = o.vy > 70 ? -o.vy * 0.48 : 0
          if (!o.vy) o.vx *= Math.exp(-(this.o.roam ? 4 : 12) * dt)
          else if (!this.o.roam) o.vx *= 0.3
        }
        if (o.y === o.rest && Math.abs(o.vx) < 3) {
          o.vx = 0
          o.still = true
          const f = o.then ?? (() => this.wonder())
          o.then = null
          f()
        }
      }
    }
    /** What is that? Looks, walks round it, peers from both sides, gives it a poke. */
    wonder() {
      if (this.state !== 'new') return
      this.pose('stand', { gx: 1, gy: 0.9, tilt: 4 })
      if (!this.o.roam) {
        this.script([500, () => this.blink(true)], [500, () => this.guard()])
        return
      }
      const peer = (dir, next) => {
        this.pose('peer', { tilt: 9 * dir, gx: dir, face: dir })
        this.script(
          [520, () => this.blink(true)],
          [560, () => this.pose({ tilt: 3 * dir, y: 0.8 })],
          [260, next],
        )
      }
      const poke = () =>
        this.approach((side) => {
          this.pose('stand', {
            yaw: AIM * side,
            knee: 1,
            face: side,
            gx: 0.6 * side,
            gy: 0.9,
            tilt: -3 * side,
            y: 0.95,
            ...this.foot(side, 4, 6, -8),
          })
          this.after(320, () => {
            this.pose(this.foot(side, 22, 4, -8))
            this.strike = {
              side,
              hit: () => {
                Object.assign(this.dot, { still: false, vx: 34 * side, vy: -60, then: () => {} })
                this.pose('tall', {
                  open: 1.15,
                  gx: side,
                  gy: 0.7,
                  tilt: -7 * side,
                  face: side,
                  ...this.foot(side, -4, 0, 0),
                })
                this.v.y += 2
                this.after(900, () => this.guard())
              },
            }
          })
        })
      this.script(
        [450, () => this.blink()],
        [
          350,
          () =>
            this.circle(0, Math.PI, () =>
              peer(-1, () => this.circle(Math.PI, TAU, () => peer(1, poke))),
            ),
        ],
      )
    }
    guard() {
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
      this.dot.then = null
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
              Object.assign(this.dot, {
                still: false,
                gone: true,
                vx: 250 * side,
                vy: -430,
                a: 1.4,
              })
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
    listen() {
      const t = this.o.trigger
      // The cursor left, or has not moved for a while: stop looking at where it was.
      const forget = () => {
        clearTimeout(this.lost)
        this.watching = false
        if (this.state === 'idle' && !this.trip && !this.pressed && !this.hover)
          this.pose({ gx: 0.45, gy: 0, tilt: 0 })
      }
      const gone = () => {
        if (this.watching) {
          clearTimeout(this.lost)
          this.lost = setTimeout(forget, 350)
        }
      }
      const aim = (e) => {
        if (this.state !== 'idle' || this.trip || this.pressed) return
        const r = this.svg.getBoundingClientRect(),
          ex = e.clientX - (r.left + r.width / 2),
          ey = e.clientY - (r.top + r.height * (this.ang ? 0.5 : 0.35)),
          q = (-this.ang * Math.PI) / 180
        const dx = ex * Math.cos(q) - ey * Math.sin(q),
          dy = ex * Math.sin(q) + ey * Math.cos(q),
          d = Math.hypot(dx, dy) || 1,
          k = Math.min(1, d / (r.width * 0.8))
        this.quietAt = performance.now() + this.o.sleepAfter * 1000
        this.watching = true
        clearTimeout(this.lost)
        this.lost = setTimeout(forget, 3500)
        this.pose({ gx: (dx / d) * k, gy: (dy / d) * k * 0.9, tilt: (dx / d) * k * 3 })
      }
      t.addEventListener('pointerenter', (e) => {
        this.touch = e.pointerType !== 'mouse'
        if (this.touch) return
        this.hover = true
        if (this.state === 'sulking') this.forgive()
        else if (this.state === 'asleep') this.wake()
        else if (this.state === 'drowsy' || (this.state === 'idle' && !this.trip)) this.rest()
      })
      t.addEventListener('pointerleave', () => {
        const held = this.pressed
        this.hover = this.pressed = false
        if (this.state === 'idle' && !this.trip) this.pose('stand')
        if (held && !this.flight && !this.pushing && !this.windup) this.rest()
      })
      t.addEventListener('pointerdown', (e) => {
        this.touch = e.pointerType !== 'mouse'
        if (REDUCED.matches || this.dot || this.trip || !['idle', 'jumping'].includes(this.state))
          return
        this.pressed = true
        if (!this.flight && !this.pushing && !this.windup) {
          this.timers.forEach(clearTimeout)
          this.timers.clear()
          this.landedAt = performance.now() - this.landedAt < 700 ? 1e15 : -1e9
          this.pose('crouch', { mad: this.landedAt > 0 ? this.temper() : 0 })
        }
      })
      t.addEventListener('pointerup', () => {
        this.pressed = false
        this.press()
      })
      t.addEventListener('pointercancel', () => {
        if (this.pressed) {
          this.pressed = false
          if (!this.flight && !this.pushing && !this.windup) this.rest()
        }
      })
      const area = this.o.follow ?? t
      area.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse') aim(e)
      })
      area.addEventListener('pointerleave', gone)
      document.documentElement.addEventListener('pointerleave', gone)
      window.addEventListener('blur', gone)
      new IntersectionObserver(([e]) => {
        this.visible = e.isIntersecting
        if (this.visible) this.run()
      }).observe(this.svg)
    }

    /** A still pose, for favicons, exports and docs. */
    static still(name = 'stand', { small, dot, pose, ...extra } = {}) {
      const svg = document.createElementNS(NS, 'svg'),
        g = small ? SMALL : REGULAR,
        el = parts(svg)
      setup(el, g)
      draw(
        el,
        g,
        { ...POSES[name], ...pose },
        { phase: 0.86, dot: dot && { a: 1, ...dot }, ...extra },
      )
      return svg
    }
  }
  window.Stilts = Stilts
})()
