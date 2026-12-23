import * as React from 'react'
import { Roamer } from '@/stilts'
import { readStage } from '../lib/stage'
import { AuthCard, AuthLayout } from './auth-layout'

/** The sign-in page. `sent` is true once an email is on its way, which Stilts is glad about. */
export function AuthFrame({ children, sent }: { children: React.ReactNode; sent?: boolean }) {
  const main = React.useRef<HTMLElement>(null)
  const sky = React.useRef<SVGSVGElement>(null)
  const dude = React.useRef<SVGSVGElement>(null)
  const roamer = React.useRef<Roamer>(null)

  React.useEffect(() => {
    const page = main.current!
    const small = page.clientWidth < 768
    const size = small ? 78 : 108
    const active = () => page.querySelector<HTMLInputElement>('input:focus')
    const guest = new Roamer(dude.current!, {
      size,
      tabs: small ? 5 : 6,
      sky: sky.current!,
      stage: () => readStage(page, size),
      watch: () => {
        const input = active()
        if (!input || input.type === 'password') return null
        const box = input.getBoundingClientRect()
        const origin = page.getBoundingClientRect()
        return {
          x: box.left - origin.left + Math.min(box.width - 20, 20 + input.value.length * 8),
          y: box.top - origin.top + box.height / 2,
        }
      },
    })
    roamer.current = guest

    let frame = 0
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => guest.measure())
    }
    const typed = () => guest.typed()
    const sizes = new ResizeObserver(measure)
    sizes.observe(page)
    const changes = new MutationObserver(measure)
    changes.observe(page.querySelector('[data-stage=card]')!, { childList: true, subtree: true })
    void document.fonts.ready.then(measure)
    page.addEventListener('input', typed)
    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      changes.disconnect()
      page.removeEventListener('input', typed)
      guest.destroy()
      roamer.current = null
    }
  }, [])

  React.useEffect(() => {
    if (sent) roamer.current?.cheer()
  }, [sent])

  return (
    <AuthLayout ref={main}>
      <AuthCard>{children}</AuthCard>
      <svg
        ref={sky}
        aria-hidden="true"
        className="text-foreground pointer-events-none absolute inset-0 size-full overflow-visible [--stilts-eye:var(--canvas)] md:[--stilts-eye:var(--card)] *:pointer-events-auto"
      />
      <svg
        ref={dude}
        aria-hidden="true"
        className="text-foreground touch-manipulation overflow-visible select-none [--stilts-eye:var(--canvas)] md:[--stilts-eye:var(--card)] [-webkit-tap-highlight-color:transparent]"
      />
    </AuthLayout>
  )
}
