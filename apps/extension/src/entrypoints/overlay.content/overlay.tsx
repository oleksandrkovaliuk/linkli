import * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { cn } from '@linkly/ui/cn'
import { PERCH, StiltsPerch } from '@linkly/ui/stilts/perch'
import { StiltsWrecker } from '@linkly/ui/stilts/wrecker'
import { Kbd } from '@linkly/ui/web/kbd'
import { browser } from 'wxt/browser'
import { webUrl } from '@/lib/env'
import type { CreateResult, ExtensionMessage, OverlayState, SaveResult } from '@/lib/messages'

export type OverlayHandle = {
  /** The shortcut pressed again: save, or dismiss when there's nothing to save. */
  primary: () => void
  close: () => void
  update: (state: OverlayState) => void
  /** Says something in the pill. */
  tell: (message: string) => void
}

/** open → saving → saved (the pill) → closing; reopening grows the pill back into a fresh card. */
type Phase = 'open' | 'saving' | 'saved' | 'reopening' | 'closing'

/** Card ↔ pill size change; the content waits for it. */
const MORPH_MS = 300

/** How long the saved pill stays before it fades. */
const PILL_MS = 1000

/** On Linkly itself there is nothing to save, so Stilts takes the card apart instead. */
const AT_HOME = location.origin === new URL(webUrl).origin
/** Long enough to see the card before it goes. */
const WRECK_AFTER_MS = 650

const UNDO_KEYS = /Mac/.test(navigator.userAgent) ? '⌘Z' : 'Ctrl+Z'

const READ_LATER = null
export const EMPTY: OverlayState = {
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
  initial,
  notice,
  onSaved,
  onClosed,
}: {
  ref: React.Ref<OverlayHandle>
  /** What was last known, so the card opens on the right collection. */
  initial: OverlayState
  /** Opens as the pill, just to say this. */
  notice?: string
  onSaved: (saveId: string | undefined) => void
  onClosed: () => void
}) {
  const [state, setState] = React.useState<OverlayState>(initial)
  const [phase, setPhase] = React.useState<Phase>(notice ? 'saved' : 'open')
  const [result, setResult] = React.useState<SaveResult | null>(
    notice ? { ok: true, message: notice } : null,
  )
  const [page] = React.useState(pageInfo)
  /** What the new collection is called so far. null while none is being made. */
  const [naming, setNaming] = React.useState<string | null>(null)
  const [creating, setCreating] = React.useState(false)
  const saveButton = React.useRef<HTMLButtonElement>(null)
  const newName = naming?.trim() ?? ''
  const shell = React.useRef<HTMLDivElement>(null)
  const pill = React.useRef<HTMLDivElement>(null)
  const [box, setBox] = React.useState<{ width: number; height: number } | null>(null)

  const choices = [
    { id: READ_LATER, name: 'Read later', count: 0, hosts: [] as string[] },
    ...state.collections,
  ]
  const chosen = choices.find((c) => c.id === state.collectionId) ?? choices[0]!

  const idle = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const closing = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const content = React.useRef<HTMLDivElement>(null)
  /** True while the card is the pill (or shrinking into it). */
  const pillRef = React.useRef(!!notice)

  const [wreck, setWreck] = React.useState<'no' | 'going' | 'done'>('no')
  /** From then on nothing may redraw the pieces. */
  const wrecking = React.useRef(false)
  const closeButton = React.useRef<HTMLButtonElement>(null)

  const close = React.useCallback(() => {
    clearTimeout(idle.current)
    setPhase('closing')
    // The pill slides off to the right, which takes longer than the card's fade.
    closing.current = setTimeout(onClosed, pillRef.current ? 320 : 160)
  }, [onClosed])

  React.useEffect(() => {
    void send<OverlayState>({ type: 'overlay:state' }).then((cached) => cached && update(cached))
    // Timers must not fire into an unmounted card.
    return () => {
      clearTimeout(idle.current)
      clearTimeout(closing.current)
    }
  }, [])

  function update(next: OverlayState) {
    if (!wrecking.current) setState(next)
  }

  React.useEffect(() => {
    if (!AT_HOME || notice || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => {
      wrecking.current = true
      closeButton.current?.focus({ preventScroll: true })
      setWreck('going')
    }, WRECK_AFTER_MS)
    return () => clearTimeout(timer)
  }, [notice])

  function tell(message: string) {
    clearTimeout(idle.current)
    clearTimeout(closing.current)
    pillRef.current = true
    setResult({ ok: true, message })
    setPhase('saved')
    idle.current = setTimeout(close, PILL_MS)
  }

  // The pill is as wide as its words.
  React.useLayoutEffect(() => {
    const p = pill.current
    if (p && pillRef.current) setBox({ width: p.offsetWidth, height: p.offsetHeight })
  }, [result])

  const say = React.useEffectEvent(tell)
  React.useEffect(() => {
    if (notice) say(notice)
  }, [notice])

  function choose(id: string | null) {
    setState((s) => ({ ...s, collectionId: id }))
    void send({ type: 'overlay:choose', collectionId: id })
  }

  /** Makes the named collection, or picks the one already called that. undefined when it failed. */
  async function create() {
    const same = choices.find((c) => c.name.toLowerCase() === newName.toLowerCase())
    if (same) {
      setNaming(null)
      choose(same.id)
      return same.id
    }
    setCreating(true)
    const made = await send<CreateResult>({ type: 'overlay:create-collection', name: newName })
    setCreating(false)
    if (!made.ok) {
      setResult(made)
      return undefined
    }
    const { collection } = made
    setResult(null)
    setNaming(null)
    setState((s) => ({
      ...s,
      collections: [...s.collections.filter((c) => c.id !== collection.id), collection],
      collectionId: collection.id,
    }))
    return collection.id
  }

  /** Enter in the name field: makes it, and leaves Enter ready to save. */
  async function finishNaming() {
    if (creating) return
    if (!newName) setNaming(null)
    else if ((await create()) === undefined) return
    saveButton.current?.focus()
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
        pillRef.current = true
        setPhase('saved')
        // Measure again once the shrink is done: a late web font can widen the words.
        setTimeout(() => {
          const q = pill.current
          if (q && pillRef.current) setBox({ width: q.offsetWidth, height: q.offsetHeight })
        }, MORPH_MS + 100)
      }),
    )
    idle.current = setTimeout(close, PILL_MS)
  }

  async function save() {
    if (phase !== 'open' || creating) return
    if (wrecking.current) return close()
    if (state.signedIn === false) return void send({ type: 'overlay:open-app' }).then(close)
    setPhase('saving')
    const collectionId = newName ? await create() : state.collectionId
    if (collectionId === undefined) return setPhase('open')
    const next = await send<SaveResult>({
      type: 'overlay:save',
      url: page.url,
      title: page.title,
      collectionId,
    })
    if (next.ok) {
      onSaved(next.saveId)
      morphTo(next)
    } else {
      setResult(next)
      setPhase('open')
    }
  }

  async function saveWindow() {
    if (phase !== 'open' || creating) return
    setPhase('saving')
    const collectionId = newName ? await create() : state.collectionId
    if (collectionId === undefined) return setPhase('open')
    const next = await send<SaveResult>({
      type: 'overlay:save-window',
      collectionId,
    })
    if (next.ok) morphTo(next)
    else {
      setResult(next)
      setPhase('open')
    }
  }

  /** Grow the pill back into the card, empty, then let a fresh card's content fade in. */
  function reopen() {
    clearTimeout(idle.current)
    clearTimeout(closing.current)
    pillRef.current = false
    setPhase('reopening')
    const height = content.current?.offsetHeight
    if (height) setBox({ width: 352, height })
    idle.current = setTimeout(() => {
      // Cleared only now, so the fading pill keeps its words.
      setResult(null)
      setBox(null)
      setPhase('open')
    }, MORPH_MS)
  }

  React.useImperativeHandle(ref, () => ({
    // Pressed again while the pill shows: a fresh card to save from, not a stuck "Saved" one.
    primary: () => (pillRef.current ? reopen() : void save()),
    close,
    update,
    tell,
  }))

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
    if (event.target instanceof HTMLInputElement) {
      // Typing a name: digits and arrows belong to the field.
      if (event.nativeEvent.isComposing) return
      if (event.key === 'Enter') {
        event.preventDefault()
        void finishNaming()
      }
      if (event.key === 'Escape') {
        setNaming(null)
        setResult(null)
        saveButton.current?.focus()
      }
      return
    }
    if (event.key === 'Escape') return close()
    if (wrecking.current && event.key !== 'Enter') return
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
    const plain = !event.metaKey && !event.ctrlKey && !event.altKey
    if (event.key.toLowerCase() === 'n' && plain && state.signedIn !== false) {
      event.preventDefault()
      return setNaming('')
    }
    const digit = Number(event.key)
    if (digit >= 1 && digit <= choices.length) choose(choices[digit - 1]!.id)
  }

  // The pill stays the pill while it fades out; only a card that never saved closes as a card.
  const saved = phase === 'saved' || (phase === 'closing' && box !== null)
  const empty = saved || phase === 'reopening'
  const keys = splitShortcut(state.shortcut)

  return (
    // Low enough for Stilts to sit on the card's edge.
    <div
      className={cn(
        'pointer-events-none fixed top-10 right-3 transition-[opacity,translate,scale] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]',
        'starting:-translate-y-2 starting:scale-[.97] starting:opacity-0 motion-reduce:transition-none',
        phase === 'closing' &&
          (saved
            ? 'translate-x-[calc(100%+24px)] opacity-0 duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]'
            : '-translate-y-1 scale-[.98] opacity-0 duration-150'),
      )}
    >
      <div
        ref={shell}
        role="dialog"
        aria-label="Save to Linkly"
        onKeyDown={onKeyDown}
        style={box ? { width: box.width, height: box.height } : undefined}
        className={cn(
          'pointer-events-auto relative w-[352px] text-left',
          // What Stilts throws has to leave the card.
          wreck === 'no' ? 'overflow-hidden' : 'overflow-visible',
          'bg-card text-foreground rounded-[22px]',
          'shadow-[inset_0_1px_light-dark(rgb(255_255_255/0.9),rgb(255_255_255/0.08)),0_0_0_1px_light-dark(rgb(0_0_0/0.08),rgb(255_255_255/0.08)),0_2px_4px_rgb(0_0_0/0.06),0_18px_48px_-12px_rgb(0_0_0/0.35)]',
          'transition-[width,height] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
          phase === 'saved' && 'delay-100 duration-[380ms]',
        )}
      >
        {/* The pill's words. No background of its own: the shrunk card is the pill, inset highlight and all. */}
        <div
          ref={pill}
          aria-live="polite"
          className={cn(
            'absolute top-0 right-0 flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-medium whitespace-nowrap transition-opacity duration-200',
            saved ? 'opacity-100 delay-[280ms]' : 'pointer-events-none opacity-0',
          )}
        >
          <svg
            viewBox="0 0 16 16"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d="M3.5 8.5l3 3 6-7"
              className={cn(
                '[stroke-dasharray:16]',
                saved
                  ? 'motion-safe:[stroke-dashoffset:16] motion-safe:animate-[toast-check_360ms_200ms_cubic-bezier(0.23,1,0.32,1)_both]'
                  : '',
              )}
            />
          </svg>
          {result?.ok ? result.message : 'Saved'}
          {result?.ok && result.saveId ? (
            <span className="text-faint text-[12px]">{UNDO_KEYS}</span>
          ) : null}
        </div>

        <div
          ref={content}
          className={cn(
            'flex w-[352px] flex-col gap-3 p-3 transition-[opacity,filter] duration-150 ease-out',
            empty && 'pointer-events-none opacity-0 blur-[2px]',
          )}
        >
          <header className="flex items-center gap-3">
            <div data-toss inert={wreck !== 'no'}>
              <PageIcon icon={page.icon} host={page.host} />
            </div>
            <div data-toss className="min-w-0 flex-1">
              {/* Stops short of the legs hanging over the edge. */}
              <p className="mr-13 truncate text-[14px] leading-5 font-semibold">{page.title}</p>
              <p className="text-faint truncate text-[12px] leading-4">{page.host}</p>
            </div>
            <button
              ref={closeButton}
              type="button"
              aria-label="Close"
              onClick={close}
              className="text-muted-foreground hover:text-foreground hover:bg-secondary grid size-7 shrink-0 place-items-center self-start rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              <svg
                viewBox="0 0 16 16"
                className="size-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          </header>

          {state.signedIn === false ? (
            <div data-toss className="sunken flex flex-col gap-1 rounded-[14px] px-3.5 py-3">
              <p className="text-[14px] font-medium">Sign in to save pages</p>
              <p className="text-muted-foreground text-[13px]">
                Open Linkly, sign in, then press the shortcut again.
              </p>
            </div>
          ) : (
            <div
              role="radiogroup"
              aria-label="Save to"
              inert={wreck !== 'no'}
              className={cn(
                '-mx-1 grid max-h-[236px] grid-cols-3 gap-2 overscroll-contain px-1 py-1 [scrollbar-width:none]',
                wreck === 'no' ? 'overflow-y-auto' : 'overflow-visible',
              )}
            >
              {choices.map((choice, i) => (
                <React.Fragment key={choice.id ?? 'read-later'}>
                  <CollectionBox
                    name={choice.name}
                    hosts={choice.hosts}
                    readLater={choice.id === READ_LATER}
                    selected={!newName && choice.id === chosen.id}
                    hint={i < 9 ? String(i + 1) : undefined}
                    onSelect={() => {
                      setNaming(null)
                      choose(choice.id)
                    }}
                  />
                  {/* Right after Read later, so a long list never scrolls it out of sight. */}
                  {i === 0 ? <NewBox name={naming} busy={creating} onName={setNaming} /> : null}
                </React.Fragment>
              ))}
            </div>
          )}

          <Button
            size="lg"
            ref={saveButton}
            autoFocus
            data-toss
            inert={wreck !== 'no'}
            loading={phase === 'saving'}
            onClick={() => void save()}
            className="w-full"
          >
            <span className="truncate">
              {state.signedIn === false ? 'Open Linkly' : `Save to ${newName || chosen.name}`}
            </span>
          </Button>

          <footer
            inert={wreck !== 'no'}
            className="text-faint flex min-h-6 items-center justify-between gap-2 px-1 text-[12px]"
          >
            {result && !result.ok ? (
              <span data-toss className="text-destructive font-medium">
                {result.message}
              </span>
            ) : (
              <span data-toss className="flex items-center gap-1.5">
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
                    <Kbd>↵</Kbd> to save ·
                    <button
                      type="button"
                      data-own-enter="true"
                      onClick={() => void send({ type: 'overlay:shortcuts' }).then(close)}
                      className="hover:text-foreground rounded-[6px] font-medium underline-offset-2 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                    >
                      Set a shortcut
                    </button>
                  </>
                )}
              </span>
            )}
            {state.signedIn !== false && state.closableCount > 1 ? (
              <button
                type="button"
                data-toss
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
      {wreck === 'no' ? (
        <div className="absolute right-[52px]" style={{ top: -PERCH.seat }}>
          <StiltsPerch mood={saved ? 'glad' : phase === 'saving' ? 'busy' : 'waiting'} />
        </div>
      ) : (
        <>
          <p
            aria-live="polite"
            className={cn(
              'absolute inset-x-0 top-[34%] text-center text-[14px] font-medium transition-opacity duration-300',
              wreck === 'done' ? 'opacity-100' : 'opacity-0',
            )}
          >
            {wreck === 'done' ? 'You’re already home' : null}
          </p>
          <StiltsWrecker card={shell} onDone={() => setWreck('done')} />
        </>
      )}
    </div>
  )
}

/** Chrome gives "⇧⌘S" on Mac and "Ctrl+Shift+S" elsewhere. */
function splitShortcut(shortcut: string) {
  if (!shortcut) return []
  if (shortcut.includes('+')) return shortcut.split('+')
  return Array.from(new Intl.Segmenter().segment(shortcut), (part) => part.segment)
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

/** An empty collection: press it and type its name where the name goes. */
function NewBox({
  name,
  busy,
  onName,
}: {
  name: string | null
  busy: boolean
  onName: (name: string | null) => void
}) {
  const tile = (
    <span className="border-foreground/15 text-muted-foreground group-hover:border-foreground/30 group-hover:text-foreground grid aspect-[4/3] place-items-center rounded-[9px] border border-dashed transition-colors">
      <svg
        viewBox="0 0 16 16"
        className={cn('size-4', busy && 'motion-safe:animate-pulse')}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M8 3v10M3 8h10" />
      </svg>
    </span>
  )
  if (name === null)
    return (
      <button
        type="button"
        data-toss
        aria-keyshortcuts="n"
        data-own-enter="true"
        onClick={() => onName('')}
        className="group hover:bg-secondary flex flex-col gap-1.5 rounded-[14px] p-1.5 text-left transition-[scale] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[.97]"
      >
        {tile}
        <span className="text-muted-foreground group-hover:text-foreground truncate px-0.5 text-[12px] leading-4 font-medium transition-colors">
          New collection
        </span>
      </button>
    )
  return (
    <label
      data-toss
      className="raised flex cursor-text flex-col gap-1.5 rounded-[14px] p-1.5 shadow-[0_0_0_2px_var(--foreground)]!"
    >
      {tile}
      <input
        autoFocus
        aria-label="Collection name"
        placeholder="Name it"
        value={name}
        readOnly={busy}
        maxLength={60}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onName(event.target.value)}
        onBlur={() => {
          if (!name.trim()) onName(null)
        }}
        className="placeholder:text-faint h-4 w-full min-w-0 bg-transparent px-0.5 text-[12px] leading-4 font-medium outline-none"
      />
    </label>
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
  const box = React.useRef<HTMLButtonElement>(null)
  // A collection just made, or picked with the keys, may sit below the fold.
  React.useEffect(() => {
    if (selected) box.current?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  return (
    <button
      ref={box}
      type="button"
      data-toss
      role="radio"
      aria-checked={selected}
      aria-keyshortcuts={hint}
      data-own-enter="true"
      onClick={onSelect}
      className={cn(
        'group relative flex flex-col gap-1.5 rounded-[14px] p-1.5 text-left transition-[scale] duration-150 active:scale-[.97]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        selected ? 'raised shadow-[0_0_0_2px_var(--foreground)]!' : 'hover:bg-secondary',
      )}
    >
      <span className="sunken grid aspect-[4/3] grid-cols-2 gap-1 rounded-[9px] p-1">
        {readLater ? (
          <span className="col-span-2 row-span-2 grid place-items-center">
            <svg
              viewBox="0 0 24 24"
              className="text-muted-foreground size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
              aria-hidden="true"
            >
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
          <svg
            viewBox="0 0 16 16"
            className="size-2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
        </span>
      ) : null}
    </button>
  )
}
