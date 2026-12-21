import * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { cn } from '@linkly/ui/cn'
import { Kbd } from '@linkly/ui/web/kbd'
import { browser } from 'wxt/browser'
import type { ExtensionMessage, OverlayState, SaveResult } from '@/lib/messages'

export type OverlayHandle = {
  /** The shortcut pressed again: save, or dismiss when there's nothing to save. */
  primary: () => void
  update: (state: OverlayState) => void
}

type Phase = 'open' | 'saving' | 'saved' | 'closing'

const READ_LATER = null
const EMPTY: OverlayState = {
  signedIn: null,
  collections: [],
  collectionId: null,
  shortcut: '',
  closableCount: 0,
}

function send<T>(message: ExtensionMessage) {
  return browser.runtime.sendMessage(message) as Promise<T>
}

function pageInfo() {
  const icon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.href
  return {
    url: location.href,
    title: document.title || location.hostname,
    host: location.hostname.replace(/^www\./, ''),
    icon: icon || `${location.origin}/favicon.ico`,
  }
}

export function Overlay({
  ref,
  onClosed,
}: {
  ref: React.Ref<OverlayHandle>
  onClosed: () => void
}) {
  const [state, setState] = React.useState<OverlayState>(EMPTY)
  const [phase, setPhase] = React.useState<Phase>('open')
  const [result, setResult] = React.useState<SaveResult | null>(null)
  const [page] = React.useState(pageInfo)
  const shell = React.useRef<HTMLDivElement>(null)
  const pill = React.useRef<HTMLDivElement>(null)
  const [box, setBox] = React.useState<{ width: number; height: number } | null>(null)

  const choices = [
    { id: READ_LATER, name: 'Read later', count: 0, hosts: [] as string[] },
    ...state.collections,
  ]
  const chosen = choices.find((c) => c.id === state.collectionId) ?? choices[0]!

  React.useEffect(() => {
    void send<OverlayState>({ type: 'overlay:state' }).then((cached) => cached && setState(cached))
  }, [])

  const close = React.useCallback(() => {
    setPhase('closing')
    setTimeout(onClosed, 160)
  }, [onClosed])

  function choose(id: string | null) {
    setState((s) => ({ ...s, collectionId: id }))
    void send({ type: 'overlay:choose', collectionId: id })
  }

  function morphTo(next: SaveResult) {
    // Freeze the card at its size, then let it shrink into the pill.
    const rect = shell.current?.getBoundingClientRect()
    if (rect) setBox({ width: rect.width, height: rect.height })
    setResult(next)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const p = pill.current
        if (p) setBox({ width: p.offsetWidth, height: p.offsetHeight })
        setPhase('saved')
      }),
    )
    setTimeout(close, 1700)
  }

  async function save() {
    if (phase !== 'open') return
    if (state.signedIn === false) return void send({ type: 'overlay:open-app' }).then(close)
    setPhase('saving')
    const next = await send<SaveResult>({
      type: 'overlay:save',
      url: page.url,
      title: page.title,
      collectionId: state.collectionId,
    })
    if (next.ok) morphTo(next)
    else {
      setResult(next)
      setPhase('open')
    }
  }

  async function saveWindow() {
    if (phase !== 'open') return
    setPhase('saving')
    const next = await send<SaveResult>({
      type: 'overlay:save-window',
      collectionId: state.collectionId,
    })
    if (next.ok) morphTo(next)
    else {
      setResult(next)
      setPhase('open')
    }
  }

  React.useImperativeHandle(ref, () => ({ primary: () => void save(), update: setState }))

  // Click anywhere on the page to dismiss, like a popover.
  React.useEffect(() => {
    const host = (shell.current?.getRootNode() as ShadowRoot | undefined)?.host
    const onDown = (event: PointerEvent) => {
      if (host && !event.composedPath().includes(host)) close()
    }
    document.addEventListener('pointerdown', onDown, true)
    return () => document.removeEventListener('pointerdown', onDown, true)
  }, [close])

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') return close()
    if (event.key === 'Enter' && !(event.target as HTMLElement).dataset.ownEnter) {
      event.preventDefault()
      return void save()
    }
    const index = choices.findIndex((c) => c.id === chosen.id)
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const step = event.key === 'ArrowRight' ? 1 : -1
      choose(choices[(index + step + choices.length) % choices.length]!.id)
    }
    const digit = Number(event.key)
    if (digit >= 1 && digit <= choices.length) choose(choices[digit - 1]!.id)
  }

  const saved = phase === 'saved'
  const keys = state.shortcut ? [...state.shortcut] : []

  return (
    <div
      ref={shell}
      role="dialog"
      aria-label="Save to Linkly"
      onKeyDown={onKeyDown}
      style={box ? { width: box.width, height: box.height } : undefined}
      className={cn(
        'fixed top-3 right-3 w-[352px] overflow-hidden text-left',
        'bg-card text-foreground rounded-[22px]',
        'shadow-[inset_0_1px_light-dark(rgb(255_255_255/0.9),rgb(255_255_255/0.08)),0_0_0_1px_light-dark(rgb(0_0_0/0.08),rgb(255_255_255/0.08)),0_2px_4px_rgb(0_0_0/0.06),0_18px_48px_-12px_rgb(0_0_0/0.35)]',
        'transition-[opacity,translate,scale,width,height,border-radius,background-color,color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]',
        'starting:-translate-y-2 starting:scale-[.97] starting:opacity-0 motion-reduce:transition-none',
        saved && 'bg-foreground text-background rounded-full',
        phase === 'closing' && '-translate-y-1 scale-[.98] opacity-0 duration-150',
      )}
    >
      {/* The pill the card turns into. Measured while hidden, shown once saved. */}
      <div
        ref={pill}
        aria-live="polite"
        className={cn(
          'absolute top-0 right-0 flex h-11 items-center gap-2 px-4 text-[14px] font-medium whitespace-nowrap transition-opacity duration-200',
          saved ? 'opacity-100 delay-150' : 'pointer-events-none opacity-0',
        )}
      >
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 8.5l3 3 6-7" className={cn('[stroke-dasharray:16]', saved ? 'motion-safe:[stroke-dashoffset:16] motion-safe:animate-[toast-check_360ms_200ms_cubic-bezier(0.23,1,0.32,1)_both]' : '')} />
        </svg>
        {result?.ok ? result.message : 'Saved'}
      </div>

      <div
        className={cn(
          'flex w-[352px] flex-col gap-3 p-3 transition-opacity duration-100',
          saved && 'pointer-events-none opacity-0',
        )}
      >
        <header className="flex items-center gap-3">
          <PageIcon icon={page.icon} host={page.host} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] leading-5 font-semibold">{page.title}</p>
            <p className="text-faint truncate text-[12px] leading-4">{page.host}</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="text-muted-foreground hover:text-foreground hover:bg-secondary grid size-7 shrink-0 place-items-center self-start rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          >
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </header>

        {state.signedIn === false ? (
          <div className="sunken flex flex-col gap-1 rounded-[14px] px-3.5 py-3">
            <p className="text-[14px] font-medium">Sign in to save pages</p>
            <p className="text-muted-foreground text-[13px]">
              Open Linkly, sign in, then press the shortcut again.
            </p>
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="Save to"
            className="-mx-1 grid max-h-[212px] grid-cols-3 gap-2 overflow-y-auto overscroll-contain px-1 py-1"
          >
            {choices.map((choice, i) => (
              <CollectionBox
                key={choice.id ?? 'read-later'}
                name={choice.name}
                hosts={choice.hosts}
                readLater={choice.id === READ_LATER}
                selected={choice.id === chosen.id}
                hint={i < 9 ? String(i + 1) : undefined}
                onSelect={() => choose(choice.id)}
              />
            ))}
          </div>
        )}

        <Button
          size="lg"
          autoFocus
          loading={phase === 'saving'}
          onClick={() => void save()}
          className="w-full"
        >
          <span className="truncate">
            {state.signedIn === false ? 'Open Linkly' : `Save to ${chosen.name}`}
          </span>
        </Button>

        <footer className="text-faint flex min-h-6 items-center justify-between gap-2 px-1 text-[12px]">
          {result && !result.ok ? (
            <span className="text-destructive font-medium">{result.message}</span>
          ) : (
            <span className="flex items-center gap-1.5">
              {keys.length ? (
                <>
                  <span className="flex gap-0.5">
                    {keys.map((k, i) => (
                      <Kbd key={i}>{k}</Kbd>
                    ))}
                  </span>
                  again to save
                </>
              ) : (
                <>
                  <Kbd>↵</Kbd> to save
                </>
              )}
            </span>
          )}
          {state.signedIn !== false && state.closableCount > 1 ? (
            <button
              type="button"
              data-own-enter="true"
              onClick={() => void saveWindow()}
              className="hover:text-foreground rounded-[6px] px-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              Save all {state.closableCount} tabs
            </button>
          ) : null}
        </footer>
      </div>
    </div>
  )
}

function PageIcon({ icon, host }: { icon: string; host: string }) {
  const [failed, setFailed] = React.useState(false)
  return (
    <span className="sunken grid size-10 shrink-0 place-items-center overflow-hidden rounded-[12px]">
      {failed ? (
        <span className="text-muted-foreground text-[14px] font-semibold">
          {host.charAt(0).toUpperCase()}
        </span>
      ) : (
        <img src={icon} alt="" className="size-5 rounded-[4px]" onError={() => setFailed(true)} />
      )}
    </span>
  )
}

/** A collection drawn like the app's cards: a 2×2 tile preview over its name. */
function CollectionBox({
  name,
  hosts,
  readLater,
  selected,
  hint,
  onSelect,
}: {
  name: string
  hosts: string[]
  readLater: boolean
  selected: boolean
  hint?: string
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-keyshortcuts={hint}
      data-own-enter="true"
      onClick={onSelect}
      className={cn(
        'group relative flex flex-col gap-1.5 rounded-[14px] p-1.5 text-left transition-[box-shadow,scale] duration-150 active:scale-[.97]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        selected ? 'raised shadow-[0_0_0_2px_var(--foreground)]!' : 'hover:bg-secondary',
      )}
    >
      <span className="sunken grid aspect-[4/3] grid-cols-2 gap-1 rounded-[9px] p-1">
        {readLater ? (
          <span className="col-span-2 row-span-2 grid place-items-center">
            <svg viewBox="0 0 24 24" className="text-muted-foreground size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z" />
            </svg>
          </span>
        ) : (
          Array.from({ length: 4 }, (_, i) => hosts[i]).map((host, i) =>
            host ? (
              <span
                key={i}
                className="bg-card text-muted-foreground grid place-items-center rounded-[5px] text-[10px] font-semibold"
              >
                {host.charAt(0).toUpperCase()}
              </span>
            ) : (
              <span key={i} className="border-foreground/10 rounded-[5px] border border-dashed" />
            ),
          )
        )}
      </span>
      <span className="truncate px-0.5 text-[12px] leading-4 font-medium">{name}</span>
      {selected ? (
        <span className="bg-foreground text-background absolute top-0.5 right-0.5 grid size-4.5 place-items-center rounded-full">
          <svg viewBox="0 0 16 16" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
        </span>
      ) : null}
    </button>
  )
}
