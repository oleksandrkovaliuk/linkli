/** The roll hits the glass flat out, hangs on for a moment, then slides off and leaves its paper behind. */
export function splat(room: HTMLElement, glass: HTMLElement, width: number) {
  const [strip, burst, roll] = glass.children as unknown as [HTMLElement, SVGElement, SVGElement]
  const down = room.clientHeight / 2 + width
  glass.style.setProperty('--roll', `${width}px`)

  const slip = { duration: 800, delay: 230, easing: 'cubic-bezier(0.6, 0, 0.8, 0.5)' }
  glass.animate([{ visibility: 'visible' }, { visibility: 'visible' }], 2300)
  room.animate(
    [0, 14, -10, 6, -3, 0].map((y, i) => ({
      transform: `translate(${i % 2 ? y / 2 : -y / 2}px, ${y}px) scale(1.03)`,
    })),
    320,
  )
  roll.animate(
    [
      { transform: 'scale(0.92)', easing: 'ease-out' },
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
