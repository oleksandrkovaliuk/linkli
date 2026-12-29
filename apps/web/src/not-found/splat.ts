/** Where the roll is on the glass, from its middle, in pixels. */
export type Flight = { x: number; y: number; width: number; done: number }

/** One and the same roll from the hand to the floor: it turns to show its end as it comes at you. */
export function fly(glass: HTMLElement, { x, y, width, done }: Flight) {
  const roll = glass.lastElementChild as SVGElement
  if (!glass.style.visibility) {
    for (const old of glass.getAnimations({ subtree: true })) old.cancel()
    glass.style.visibility = 'visible'
  }
  glass.style.setProperty('--roll', `${width}px`)
  roll.style.transform = `translate(${x}px, ${y}px)`

  const turn = done * done * (3 - 2 * done)
  const [body, flap, edge, ...rings] = roll.children as unknown as SVGElement[]
  const left = 4 + 32 * turn
  const bulge = 28 * turn
  body!.setAttribute(
    'd',
    `M${left} 4H${196 - bulge}c${16 * turn} 0 ${bulge} 47 ${bulge} 106s${-12 * turn} 104 ${-bulge} 104H${left}z`,
  )
  // The loose sheet goes round with it, and is at the front again when it lands.
  const round = 0.405 - (1 - done) * (2 * Math.PI + 0.305)
  const top = 109 + 104 * Math.sin(round)
  const sheet = left + 30 * turn
  const front = Math.max(0, Math.cos(round))
  const long = (64 + 176 * (1 - done) ** 4) * Math.min(1, front * 1.2)
  flap!.setAttribute('d', `M${sheet} ${top}H196v${long}H${sheet}z`)
  edge!.setAttribute('d', `M${sheet} ${top}H196`)
  flap!.style.opacity = edge!.style.opacity = front ? '1' : '0'
  ;[32, 22, 13, 9].forEach((rx, i) => {
    rings[i]!.setAttribute('cx', `${left + (i === 3 ? 2 * turn : 0)}`)
    rings[i]!.setAttribute('rx', `${rx * turn}`)
  })
}

/** The roll hits the glass flat out, hangs on for a moment, then slides off and leaves its paper behind. */
export function splat(room: HTMLElement, glass: HTMLElement) {
  const [strip, burst, roll] = glass.children as unknown as [HTMLElement, SVGElement, SVGElement]
  const down = room.clientHeight / 2 + roll.clientWidth
  fly(glass, { x: 0, y: 0, width: roll.clientWidth, done: 1 })
  roll.style.transform = ''

  const slip = { duration: 800, delay: 230, easing: 'cubic-bezier(0.6, 0, 0.8, 0.5)' }
  glass.animate([{ visibility: 'visible' }, { visibility: 'visible' }], 2300)
  glass.style.visibility = ''
  room.animate(
    [0, 14, -10, 6, -3, 0].map((y, i) => ({
      transform: `translate(${i % 2 ? y / 2 : -y / 2}px, ${y}px) scale(1.03)`,
    })),
    320,
  )
  roll.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'scale(1.34, 0.7)', offset: 0.14, easing: 'ease-in-out' },
      { transform: 'scale(0.93, 1.09)', offset: 0.42, easing: 'ease-in-out' },
      { transform: 'scale(1.04, 0.97)', offset: 0.7, easing: 'ease-in-out' },
      { transform: 'none' },
    ],
    420,
  )
  burst.animate(
    [
      { transform: 'scale(0.55)', opacity: 1 },
      { transform: 'scale(1)', opacity: 1, offset: 0.6 },
      { transform: 'scale(1.08)', opacity: 0 },
    ],
    { duration: 300, easing: 'cubic-bezier(0.19, 1, 0.22, 1)', fill: 'forwards' },
  )
  roll.animate([{ translate: '0 0' }, { translate: `0 ${down}px` }], { ...slip, fill: 'forwards' })
  strip.animate([{ height: '0px' }, { height: `${down}px` }], { ...slip, fill: 'forwards' })
  // The strip lets go last, one corner first.
  strip.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'rotate(5deg)', offset: 0.3, easing: 'cubic-bezier(0.55, 0, 0.9, 0.5)' },
      { transform: `translateY(${down * 1.2}px) rotate(-9deg)` },
    ],
    { duration: 750, delay: 1080, fill: 'forwards' },
  )
}
