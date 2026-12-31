import { clamp, mix } from '@linkly/ui/stick/rig'
import type { Flight } from './splat'
import { FRAGMENT, SMOOTH, VERTEX } from './room.glsl'

type Vec = [number, number, number]

type Cue = [number, () => void]
/** One visit: what it does, and when it notices you (a noise skips to that). */
type Take = { noticed: number; cues: Cue[] }

const LEAST = 0.04 // of these:
const MOST = 7_000_000 // pixels drawn per frame, at first
const AJAR = 95 // degrees: open, with the door still in view on the left
const FLIGHT = 0.4 // seconds the paper is in the air
// Where you stand, seen from the toilet. The shader has the same numbers.
const AWAY = 7
const ABOVE = 1.75
const FAR = Math.hypot(AWAY, ABOVE)
const SPIN = 15 // radians a second the paper turns
const EYE = 5.9 // where the glass is that it hits
const ROLL: Vec = [0.92, 0.86, -0.52] // where the paper hangs

class Spring {
  v = 0
  to: number
  constructor(
    public x: number,
    public hz: number,
    public damping = 1,
  ) {
    this.to = x
  }
  step(dt: number) {
    const w = this.hz * Math.PI * 2
    this.v += ((this.to - this.x) * w * w - 2 * this.damping * w * this.v) * dt
    this.x += this.v * dt
  }
}

/** Stick on the toilet, and the door between you. Every time you open it, it is up to something else. */
export class Caught {
  private canvas = document.createElement('canvas')
  private gl: WebGLRenderingContext
  private room: WebGLProgram
  private smooth: WebGLProgram
  private picture: WebGLTexture
  private frame: WebGLFramebuffer
  private at = new Map<string, WebGLUniformLocation | null>()
  private s = pose()
  private clock = 0
  private breath = 0 // its own time, as a noise makes the clock jump
  private next = 0
  private raf = 0
  private frames = 0
  // A phone gets fewer from the start: its screen is small, and so is its battery.
  private scale = matchMedia('(pointer: coarse)').matches ? 0.3 : 1
  private slow = 0
  private lag = 0
  private angle: number
  private visits = 0
  private state: 'open' | 'closing' | 'shut' | 'opening' = 'open'
  private swing = 0
  private mouse = { x: 0, y: 0 }
  private paperIs: 'hanging' | 'held' | 'flying' | 'landed' = 'hanging'
  private sizes: ResizeObserver
  private take: Take

  /** Throws if the browser can't draw it. */
  constructor(
    private stage: HTMLElement,
    private hall: HTMLElement,
    private door: HTMLElement,
    private onfly: (at: Flight) => void,
    private onhit: () => void,
    private onshut: (shut: boolean) => void,
  ) {
    const gl = this.canvas.getContext('webgl', {
      antialias: false,
      failIfMajorPerformanceCaveat: true,
      powerPreference: 'high-performance',
    })
    if (!gl) throw new Error('No WebGL')
    // Drawn by the processor, it would crawl. Better a shut door.
    const about = gl.getExtension('WEBGL_debug_renderer_info')
    const chip = String(gl.getParameter(about ? about.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    if (/swiftshader|llvmpipe|basic render|software/i.test(chip))
      throw new Error('No graphics chip')
    this.gl = gl
    const program = (this.room = build(gl, FRAGMENT))
    this.smooth = build(gl, SMOOTH)
    this.picture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.picture)
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, name, value)
    this.frame = gl.createFramebuffer()!
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number
    for (let i = 0; i < count; i++) {
      const { name } = gl.getActiveUniform(program, i)!
      this.at.set(name, gl.getUniformLocation(program, name))
    }
    gl.uniform1f(this.at.get('night')!, isDark(stage) ? 1 : 0)

    stage.append(this.canvas)
    // The browser keeps the hall as one picture, at the size it first saw it. Letting it
    // redraw that while it is scaled up takes so long that the hall drops out for a moment,
    // so it gets to see it at its real size first, behind the room.
    hall.style.willChange = 'transform'
    stage.style.zIndex = '1'
    this.angle = AJAR
    this.take = this.firstVisit()
    this.fit()
    this.sizes = new ResizeObserver(() => {
      this.fit()
      // Resizing wipes it.
      this.draw()
    })
    this.sizes.observe(stage)
    this.hang()
    this.draw()

    this.run()
  }
  private run() {
    cancelAnimationFrame(this.raf)
    let last = 0
    const tick = (now: number) => {
      const dt = last ? (now - last) / 1000 : 0
      last = now
      this.pace(dt)
      for (let left = Math.min(dt, 0.25); left > 0; left -= 1 / 240)
        this.step(Math.min(left, 1 / 240))
      if (++this.frames === 4) this.stage.style.zIndex = ''
      this.hang()
      if (this.paperIs === 'flying') this.onfly(this.seen())
      if (this.state !== 'shut') this.draw()
      if (
        this.state !== 'shut' ||
        Math.abs(this.s.jolt.v) > 1 ||
        this.angle > 0 ||
        this.s.back.x < 0.999
      )
        this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }
  destroy() {
    cancelAnimationFrame(this.raf)
    this.sizes.disconnect()
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
    this.canvas.remove()
    this.hall.style.willChange = this.hall.style.transform = this.stage.style.zIndex = ''
  }
  /** You made a noise. */
  hurry() {
    if (this.state === 'shut' || this.clock >= this.take.noticed) return
    // One start upwards, that the stare settles.
    this.s.y.to = 0.055
    this.clock = this.take.noticed
    this.next = this.take.cues.findIndex(([at]) => at >= this.take.noticed)
  }
  look(x: number, y: number) {
    this.mouse = { x, y }
  }
  /** You try the handle. */
  open() {
    if (this.state !== 'shut') return
    const visits = [
      () => this.photo(),
      () => this.paper(),
      () => this.giggle(),
      () => this.selfie(),
    ]
    this.s = pose()
    this.s.back.x = 1
    this.paperIs = 'hanging'
    this.clock = this.next = 0
    this.take = visits[this.visits++ % visits.length]!()
    this.state = 'opening'
    this.swing = 0
    this.draw()
    this.canvas.style.visibility = ''
    this.onshut(false)
    this.run()
  }

  private aim(to: Partial<Record<Part, number>>) {
    for (const [k, v] of Object.entries(to)) this.s[k as Part].to = v
  }
  private lids(open: number) {
    this.aim({ left: open, right: open })
  }
  /** A swipe of the thumb: the hand slides up the phone, and its eyes jump back to the top. */
  private flick() {
    this.s.py.v += 0.16
    this.s.swipe.v += 1.1
    this.s.gy.v += 5
    this.s.light.v -= 9
    this.s.light.to = 0.85 + Math.random() * 0.3
  }
  private snap(bright: number) {
    this.s.flash.x = bright
  }
  /** Both hands back on the phone, in its lap. */
  private lap() {
    this.aim({ px: 0, py: 0.695, pz: 0.5, holdL: 1, holdR: 1, wide: 0, flip: 0, dim: 0 })
  }
  private stare(at: number, cross: number): Cue[] {
    return [
      [at, () => this.aim({ gx: 0, gy: 0.15, left: 0.8, right: 0.8, cheek: 0 })],
      [
        at + 0.13,
        () => {
          this.aim({ yaw: 0, pitch: -0.05, tilt: 0, y: 0.025, cross })
          this.lids(1.16)
        },
      ],
      [at + 0.5, () => this.lids(0)],
      [at + 0.58, () => this.lids(1.16 - cross * 0.2)],
    ]
  }
  private kick(at: number): Cue[] {
    const { s } = this
    return [
      [at, () => this.aim({ y: -0.03, tilt: -0.09, x: 0.03, footY: 0.16, footX: -0.28 })],
      [
        at + 0.12,
        () => {
          this.aim({ tilt: 0.16, x: -0.09, y: 0.02, yaw: -0.12, py: 0.67 })
          // Out of the picture on the left, wherever that is.
          this.aim({ footX: -this.wide() * 0.66, footY: 0.75, footZ: 2.1 })
        },
      ],
      [
        at + 0.32,
        () => {
          this.state = 'closing'
          s.back.to = 1 // and you step back
          this.swing = 0
          this.aim({ tilt: -0.12, x: 0.05, yaw: 0.05 })
        },
      ],
    ]
  }

  /* ---- the visits ---- */
  /** With the good camera, so the phone is the wrong way round, and with the lights down, for the flash. */
  private pout() {
    this.aim({ flip: 1, dim: 1 })
    this.aim({ px: 0.5, py: 1.12, pz: 0.8, holdL: 0, lx: -0.66, ly: 1.02, lz: 0.22 })
    this.aim({ yaw: 0.24, pitch: -0.08, tilt: 0.1, gx: 0.75, gy: 0.4, cheek: 0.5 })
    this.lids(1)
  }
  private firstVisit(): Take {
    const noticed = 3
    return {
      noticed,
      cues: [
        [0.15, () => this.flick()],
        [0.4, () => this.flick()],
        [0.62, () => this.aim({ gx: -1, gy: 0.1, left: 1, right: 1 })],
        [0.66, () => this.aim({ yaw: -0.4, pitch: 0, tilt: -0.03 })],
        [0.98, () => this.aim({ gx: 1 })],
        [1.04, () => this.aim({ yaw: 0.4, tilt: 0.05 })],
        // Nobody about: selfie.
        [1.36, () => this.pout()],
        [2.2, () => this.aim({ right: 0 })],
        [2.4, () => this.snap(1.6)],
        [2.75, () => this.aim({ right: 1 })],
        ...this.stare(noticed, 0),
        [noticed + 0.2, () => this.lap()],
        ...this.kick(noticed + 0.8),
      ],
    }
  }
  /** Takes your picture. */
  private photo(): Take {
    const noticed = 0.75
    return {
      noticed,
      cues: [
        [0.25, () => this.flick()],
        [0.52, () => this.flick()],
        ...this.stare(noticed, 0.5),
        [
          1.6,
          () =>
            this.aim({
              py: 0.98,
              pz: 0.62,
              px: 0.36,
              holdL: 0,
              lx: -0.6,
              ly: 0.5,
              tilt: -0.08,
              right: 0.3,
            }),
        ],
        [2.15, () => this.snap(1.3)],
        [2.5, () => this.aim({ cheek: 0.55, cross: 0, right: 1 })],
        [2.6, () => this.lap()],
        ...this.kick(2.95),
      ],
    }
  }
  /** Throws the toilet paper at you. */
  private paper(): Take {
    const noticed = 0.6
    return {
      noticed,
      cues: [
        [0.3, () => this.flick()],
        ...this.stare(noticed, 1),
        [1.2, () => this.aim({ holdR: 0, rx: 0.86, ry: 0.86, rz: -0.36, tilt: -0.1, gx: 0.6 })],
        [1.5, () => (this.paperIs = 'held')],
        // Winds up, all the way back,
        [
          1.52,
          () =>
            this.aim({ rx: 0.8, ry: 1.24, rz: -0.3, yaw: 0.34, tilt: -0.24, x: 0.05, y: -0.03 }),
        ],
        // and lets go with its whole body.
        [
          1.98,
          () => {
            this.s.rz.hz = this.s.rx.hz = this.s.ry.hz = 7
            this.s.tilt.hz = this.s.yaw.hz = 5
            this.aim({ rx: 0.3, ry: 0.8, rz: 0.75, yaw: -0.3, tilt: 0.2, x: -0.06, y: 0.05 })
          },
        ],
        [2.06, () => (this.paperIs = 'flying')],
        [2.06 + FLIGHT, () => this.hit()],
        [2.6, () => this.aim({ yaw: 0, tilt: 0, x: 0, y: 0, cross: 0.3, cheek: 0.6 })],
        [2.65, () => this.lap()],
        [2.8, () => (this.s.y.v += 0.42)],
        [2.98, () => (this.s.y.v += 0.42)],
        ...this.kick(3.7),
      ],
    }
  }
  private hit() {
    this.paperIs = 'landed'
    this.onhit()
  }
  /** Something funny on the phone, until it looks up. */
  private giggle(): Take {
    const noticed = 1.5
    const ha = () => {
      this.s.y.v += 0.42
      this.s.tilt.v += 0.5
    }
    return {
      noticed,
      cues: [
        [0, () => this.aim({ wide: 1, py: 0.72 })],
        [0.45, () => this.aim({ cheek: 0.6, left: 0.9, right: 0.9 })],
        [0.55, ha],
        [0.73, ha],
        [0.91, ha],
        [1.15, ha],
        ...this.stare(noticed, 1),
        ...this.kick(noticed + 0.75),
      ],
    }
  }
  private selfie(): Take {
    const noticed = 2.3
    return {
      noticed,
      cues: [
        [0.05, () => this.pout()],
        [0.95, () => this.snap(1.6)],
        [1.25, () => this.aim({ tilt: -0.14, yaw: 0.35, left: 0, ly: 0.9 })],
        [1.8, () => this.snap(1.6)],
        ...this.stare(noticed, 1),
        [noticed + 0.15, () => this.lap()],
        ...this.kick(noticed + 0.75),
      ],
    }
  }

  private step(dt: number) {
    this.clock += dt
    this.breath += dt
    const { cues, noticed } = this.take
    for (; this.next < cues.length && cues[this.next]![0] <= this.clock; this.next++)
      cues[this.next]![1]()
    // Once it knows, it keeps an eye on your cursor.
    if (this.clock > noticed + 0.13 && this.paperIs !== 'held')
      this.aim({ gx: this.mouse.x * 0.8, gy: 0.15 - this.mouse.y * 0.6 })
    for (const spring of Object.values(this.s)) spring.step(dt)
    this.fly(dt)
    if (this.state === 'opening') {
      // The handle goes down first.
      if (this.clock > 0.12) this.angle += (AJAR + 6 - this.angle) * (1 - Math.exp(-dt * 9))
      if (this.angle < AJAR) return
      this.angle = AJAR
      this.state = 'open'
    }
    if (this.state === 'open') return
    this.swing -= 900 * dt
    this.angle += this.swing * dt
    if (this.angle > 0) return
    this.angle = 0
    this.swing = 0
    if (this.state !== 'closing') return
    this.state = 'shut'
    this.canvas.style.visibility = 'hidden'
    this.s.jolt.v = 200
    this.onshut(true)
  }
  private roll: Vec = [...ROLL]
  private rollV: Vec = [0, 0, 0]
  private tail: Vec = [...ROLL]
  private spin = 0
  private fly(dt: number) {
    const { s } = this
    if (this.paperIs === 'hanging') {
      this.roll = [...ROLL]
      this.spin = 0
    } else if (this.paperIs === 'held') {
      this.roll = [s.rx.x, s.ry.x + 0.09, s.rz.x + 0.03]
      // Aimed between your eyes.
      const eye = this.lookHeight() + (ABOVE * EYE) / AWAY
      this.rollV = [
        -this.roll[0] / FLIGHT,
        (eye - this.roll[1]) / FLIGHT,
        (EYE - this.roll[2]) / FLIGHT,
      ]
    } else if (this.paperIs === 'flying') {
      this.spin += dt * SPIN
      for (let i = 0; i < 3; i++) this.roll[i]! += this.rollV[i]! * dt
    } else this.roll = [0, -9, 0] // on the glass now
    // The loose end trails behind, and catches up as the roll lands.
    const air = this.spin / SPIN
    const loose =
      this.paperIs === 'flying' ? Math.min(0.24, air * 0.8, Math.max(0, FLIGHT - air)) : 0
    this.tail = [
      this.roll[0] - this.rollV[0] * loose,
      this.roll[1] - this.rollV[1] * loose - loose * 0.5,
      this.roll[2] - this.rollV[2] * loose,
    ]
  }

  /** Where the flying roll is on your screen. Undoes what the shader does to a point. */
  private seen(): Flight {
    const { clientHeight } = this.stage
    const [x, y, z] = this.roll
    const dy = y - this.lookHeight() - ABOVE
    const dz = z - AWAY
    const depth = (-ABOVE * dy - AWAY * dz) / FAR
    const metre = (clientHeight * FAR) / (2 * this.tall() * depth)
    return {
      x: x * metre,
      y: ((-AWAY * dy + ABOVE * dz) / FAR) * metre,
      width: 0.2 * metre,
      done: Math.min(1, this.spin / SPIN / FLIGHT),
    }
  }

  /* ---- the door ---- */
  private hang() {
    const { hall, door, stage, s } = this
    // Up close the doorway is as wide as the window, and its trim is out of sight.
    const close = Math.max(1, (stage.clientWidth * 1.05) / door.offsetWidth)
    const back = this.frames < 3 ? 1 : s.back.x
    // Sharp when it hangs still, one picture while it moves.
    door.style.willChange = Math.abs(s.back.to - s.back.x) > 0.001 ? 'transform' : ''
    hall.style.transform = `translateX(${s.jolt.x}px) scale(${close ** (1 - back)})`
    door.style.transform = `rotateY(${this.angle}deg)`
    // Seen nearly edge on, fine grain is only noise.
    door.toggleAttribute('data-far', this.angle > 82)
    door.style.setProperty('--far', `${clamp((this.angle - 45) / 40, 0, 1)}`)
    door.style.setProperty(
      '--shade',
      `${0.3 * Math.sin((clamp(this.angle, 0, 90) * Math.PI) / 180)}`,
    )
  }

  /* ---- the picture ---- */
  private fit() {
    const { clientWidth: w, clientHeight: h } = this.stage,
      // Twice the pixels at least: flat colour shows every stair in an edge.
      ratio = Math.min(Math.max(devicePixelRatio, 2), Math.sqrt((MOST * this.scale) / (w * h)))
    this.canvas.width = Math.round(w * ratio)
    this.canvas.height = Math.round(h * ratio)
    const { gl, canvas } = this
    gl.viewport(0, 0, canvas.width, canvas.height)
    const { width, height } = canvas
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, width, height, 0, gl.RGB, gl.UNSIGNED_BYTE, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.picture, 0)
  }
  /** Half of what you see at the toilet, in metres. */
  private tall() {
    return Math.max(0.9, (0.74 * this.stage.clientHeight) / this.stage.clientWidth)
  }
  /** How high you look at the room. */
  private lookHeight() {
    return 0.66 + 0.15 * (this.tall() - 0.9)
  }
  private wide() {
    return (this.tall() * this.stage.clientWidth) / this.stage.clientHeight
  }
  /** Draws fewer pixels on a machine that can't keep up. */
  private pace(dt: number) {
    // The first moments are always bumpy, and say nothing about the machine.
    if (this.clock < 0.4) return
    this.slow = dt > 0.024 ? this.slow + (dt > 0.1 ? 3 : 1) : Math.max(0, this.slow - 1)
    this.lag += (Math.min(dt, 0.25) - this.lag) * 0.3
    if (this.slow < 5) return
    this.slow = 0
    // Straight to what it can manage. If that is still nothing, it gets the scene over with.
    if (this.scale > LEAST) {
      const now = (this.canvas.width * this.canvas.height) / MOST
      this.scale = Math.max(LEAST, now * clamp(0.016 / this.lag, 0.15, 0.75))
      this.fit()
    } else if (this.lag > 0.07) this.hurry()
  }
  private draw() {
    const { gl, s } = this
    gl.useProgram(this.room)
    const cy = Math.cos(s.yaw.x),
      sy = Math.sin(s.yaw.x)
    const cp = Math.cos(s.pitch.x),
      sp = Math.sin(s.pitch.x)
    const ct = Math.cos(s.tilt.x),
      st = Math.sin(s.tilt.x)
    // Its own right, up and forward: turned, bowed, then leaned over.
    const lean = ([x, y, z]: Vec): Vec => [x * ct - y * st, x * st + y * ct, z]
    const right = lean([cy, 0, -sy]),
      up = lean([sy * sp, cp, cy * sp]),
      front = lean([sy * cp, -sp, cy * cp])
    const breath = Math.sin(this.breath * 2.6) * 0.004
    const seat: Vec = [s.x.x, 0.5 + s.y.x + breath, 0]
    const vec = (name: string, v: Vec) => gl.uniform3f(this.at.get(name)!, ...v)
    gl.uniform2f(this.at.get('size')!, this.canvas.width, this.canvas.height)
    gl.uniformMatrix3fv(this.at.get('turn')!, false, [
      right[0],
      up[0],
      front[0],
      right[1],
      up[1],
      front[1],
      right[2],
      up[2],
      front[2],
    ])
    gl.uniform1f(this.at.get('tall')!, this.tall())
    vec('seat', seat)
    // Only part of a turn reaches the hips: it is sitting on them.
    const hip = (side: number): Vec => [
      seat[0] + side * 0.27,
      seat[1] + 0.075 + side * 0.27 * st,
      0.08 - side * 0.27 * Math.sin(s.yaw.x * 0.35),
    ]
    const h = hip(-1),
      foot: Vec = [s.footX.x, s.footY.x, s.footZ.x]
    vec('a0', h)
    const out = clamp((foot[2] - 0.5) / 0.8, 0, 1)
    vec('a1', [
      mix(-0.24 + s.x.x * 0.5, (h[0] + foot[0]) / 2, out),
      mix(0.53, (h[1] + foot[1]) / 2, out),
      mix(0.52, (h[2] + foot[2]) / 2, out),
    ])
    // Generous: it only has to hold everything.
    gl.uniform1f(this.at.get('span')!, 0.95 + Math.max(0, Math.hypot(foot[0], foot[2]) - 0.6))
    gl.uniform1f(this.at.get('front')!, this.paperIs === 'flying' ? 6.6 : 2.5)
    vec('a2', foot)
    vec('a3', [foot[0] + 0.04 - 0.17 * out, foot[1] + 0.12 * out, foot[2] + 0.13 * (1 - out)])
    vec('b0', hip(1))
    vec('b1', [0.24 + s.x.x * 0.5, 0.53, 0.52])
    vec('b2', [0.25, 0.06, 0.5])
    vec('b3', [0.23, 0.055, 0.63])
    const phone: Vec = [s.px.x + s.x.x, s.py.x + s.y.x * 0.8, s.pz.x]
    vec('phone', phone)
    // The screen faces its eyes.
    const f = unit([phone[0] - seat[0], phone[1] - seat[1] - 0.42, phone[2] - 0.05])
    const flat = unit([f[2], 0, -f[0]])
    const up_: Vec = [f[1] * flat[2], f[2] * flat[0] - f[0] * flat[2], -f[1] * flat[0]]
    // Held upright, or on its side for a video.
    const cw = Math.cos((s.wide.x * Math.PI) / 2),
      sw = Math.sin((s.wide.x * Math.PI) / 2)
    const across = flat.map((v, i) => v * cw + up_[i]! * sw) as Vec
    const y = up_.map((v, i) => v * cw - flat[i]! * sw) as Vec
    // Turned round, its back is to the eyes.
    const cf = Math.cos(s.flip.x * Math.PI),
      sf = Math.sin(s.flip.x * Math.PI)
    const x = across.map((v, i) => v * cf + f[i]! * sf) as Vec
    const z = f.map((v, i) => v * cf - across[i]! * sf) as Vec
    gl.uniformMatrix3fv(this.at.get('hold')!, false, [
      x[0],
      y[0],
      z[0],
      x[1],
      y[1],
      z[1],
      x[2],
      y[2],
      z[2],
    ])
    const big = 1 + 0.35 * s.flip.x
    for (const [side, name, free, hold] of [
      [-1, 'l', [s.lx.x, s.ly.x, s.lz.x], s.holdL.x],
      [1, 'r', [s.rx.x, s.ry.x, s.rz.x], s.holdR.x],
    ] as const) {
      const hand: Vec = [
        mix(free[0], phone[0] + side * (0.092 + 0.07 * s.wide.x + 0.018 * s.flip.x), hold),
        mix(
          free[1],
          phone[1] - 0.06 + 0.045 * s.wide.x - 0.09 * s.flip.x + (side > 0 ? s.swipe.x : 0),
          hold,
        ),
        // Behind it, out of the way of the screen.
        mix(free[2], phone[2] - 0.07 * s.flip.x, hold),
      ]
      const [sx, sy, sz] = [
        seat[0] + side * 0.45 * ct,
        seat[1] + 0.16 + side * 0.45 * st,
        -side * 0.45 * Math.sin(s.yaw.x),
      ]
      // The elbow hangs down and out by whatever length the reach leaves over.
      const reach = Math.hypot(hand[0] - sx, hand[1] - sy, hand[2] - sz)
      const bend = Math.sqrt(Math.max(0.0025, 0.36 ** 2 - (reach / 2) ** 2))
      vec(`${name}a`, [
        (sx + hand[0]) / 2 + side * bend * 0.75,
        (sy + hand[1]) / 2 - bend * 0.65,
        (sz + hand[2]) / 2,
      ])
      vec(`${name}b`, hand)
    }
    vec('paper', this.roll)
    vec('tail', this.tail)
    gl.uniform1f(this.at.get('spin')!, this.spin)
    gl.uniform1f(
      this.at.get('flown')!,
      this.paperIs === 'flying' || this.paperIs === 'landed' ? 1 : 0,
    )
    gl.uniform1f(this.at.get('flash')!, Math.max(0, s.flash.x))
    gl.uniform1f(this.at.get('live')!, s.flip.x > 0.05 ? 1 : 0)
    gl.uniform1f(this.at.get('big')!, big)
    gl.uniform1f(this.at.get('dim')!, clamp(s.dim.x, 0, 1))
    gl.uniform1f(this.at.get('light')!, Math.max(0, s.light.x))
    gl.uniform2f(this.at.get('eyes')!, s.gx.x, s.gy.x)
    gl.uniform4f(
      this.at.get('lids')!,
      clamp(s.left.x, 0, 1.25),
      clamp(s.right.x, 0, 1.25),
      s.cross.x,
      s.cheek.x,
    )
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(this.smooth)
    gl.uniform2f(gl.getUniformLocation(this.smooth, 'size'), this.canvas.width, this.canvas.height)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

/** Sitting there, reading. */
const pose = () => ({
  yaw: new Spring(0, 3.4, 0.85),
  pitch: new Spring(0.1, 3.2, 0.8),
  tilt: new Spring(0.03, 3.2, 0.7),
  x: new Spring(0, 4, 0.8),
  y: new Spring(0, 5, 0.5),
  gx: new Spring(0, 7),
  gy: new Spring(-0.45, 7),
  left: new Spring(0.55, 11),
  right: new Spring(0.55, 11),
  cross: new Spring(0, 7),
  cheek: new Spring(0, 8),
  px: new Spring(0, 3.4, 0.75),
  py: new Spring(0.695, 3.4, 0.75),
  pz: new Spring(0.5, 3.4, 0.75),
  wide: new Spring(0, 3, 0.8),
  flip: new Spring(0, 2.6, 0.85), // 1 with its back camera to Stick
  dim: new Spring(0, 2.2),
  swipe: new Spring(0, 3.4, 0.6),
  holdL: new Spring(1, 4),
  holdR: new Spring(1, 4),
  lx: new Spring(-0.6, 3.6, 0.7),
  ly: new Spring(0.6, 3.6, 0.7),
  lz: new Spring(0.3, 3.6, 0.7),
  rx: new Spring(0.6, 4, 0.8),
  ry: new Spring(0.6, 4, 0.8),
  rz: new Spring(0.3, 4, 0.8),
  light: new Spring(1, 7),
  flash: new Spring(0, 2.2),
  footX: new Spring(-0.25, 5, 0.9),
  footY: new Spring(0.06, 5, 0.9),
  footZ: new Spring(0.5, 5, 0.9),
  back: new Spring(0, 1.15), // 0 in the doorway, 1 out in the hall
  jolt: new Spring(0, 9, 0.2),
})
type Part = keyof ReturnType<typeof pose>

function build(gl: WebGLRenderingContext, fragment: string) {
  const program = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, 'a')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(
      `${gl.getProgramInfoLog(program)} ${gl
        .getAttachedShaders(program)!
        .map((x) => gl.getShaderInfoLog(x))
        .join(' ')}`,
    )
  return program
}

const unit = ([x, y, z]: Vec): Vec => {
  const l = Math.hypot(x, y, z)
  return [x / l, y / l, z / l]
}
const isDark = (el: Element) => {
  const [r = 255] = getComputedStyle(el)
    .getPropertyValue('--foreground')
    .match(/[\da-f]{2}/gi)!
    .map((x) => parseInt(x, 16))
  return r > 127
}
