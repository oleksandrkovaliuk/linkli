import * as React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { browser } from 'wxt/browser'
import { createShadowRootUi } from 'wxt/utils/content-script-ui/shadow-root'
import { defineContentScript } from 'wxt/utils/define-content-script'
import {
  EMPTY_STATE,
  type ExtensionMessage,
  type OverlayPush,
  type OverlayState,
  type ToggleReply,
} from '@/lib/messages'
import { Overlay, type OverlayHandle } from './overlay'
import './style.css'

declare global {
  // The live script's context, so a second injection only toggles the open overlay.
  // It outlives an extension reload (same isolated world), so a dead one is replaced.
  var __linklyOverlay: unknown
}

/**
 * Fetch the built CSS, point its font URLs at the extension, and turn rem into px: rem follows the
 * page's root font size (YouTube sets 10px), which would shrink every gap and line height.
 */
async function loadCss() {
  const base = browser.runtime.getURL('/')
  const css = await (
    await fetch(browser.runtime.getURL('/content-scripts/overlay.css' as '/'))
  ).text()
  return css
    .replaceAll(':root', ':host')
    .replace(/(\d*\.?\d+)rem\b/g, (_, n: string) => `${Number(n) * 16}px`)
    .replace(/url\((['"]?)\/(?!\/)/g, `url($1${base}`)
    .replace(/url\((['"]?)\.\.\/assets\//g, `url($1${base}assets/`)
}

/** How long ⌘Z on the page still means the save. After that it is the page's own again. */
const UNDO_MS = 10_000

function isTyping(event: KeyboardEvent) {
  const target = event.composedPath()[0]
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  )
}

export default defineContentScript({
  // Injected on demand through activeTab, so it needs no site access of its own.
  registration: 'runtime',
  cssInjectionMode: 'manual',
  async main(ctx) {
    // An older build may have left `true` here, so only a live context counts.
    const live = globalThis.__linklyOverlay as { isInvalid?: boolean } | undefined
    if (live?.isInvalid === false) return
    globalThis.__linklyOverlay = ctx
    for (const stale of document.querySelectorAll('linkly-overlay')) stale.remove()

    const handle: { current: OverlayHandle | null } = { current: null }
    let root: Root | null = null
    let initial = EMPTY_STATE
    let notice: string | undefined
    let undoable: { saveId: string; until: number } | null = null
    const ui = await createShadowRootUi(ctx, {
      name: 'linkly-overlay',
      // The page must not read the collections or press the buttons.
      mode: 'closed',
      position: 'inline',
      anchor: 'html',
      append: 'last',
      isolateEvents: ['keydown', 'keyup', 'keypress'],
      css: await loadCss(),
      onMount(container, _shadow, host) {
        // The top layer sits above every page element, whatever its z-index or transforms.
        host.setAttribute('popover', 'manual')
        host.style.cssText =
          'position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none;color-scheme:light dark'
        host.showPopover()
        const scheme = matchMedia('(prefers-color-scheme: dark)')
        container.classList.add('linkly-root')
        container.classList.toggle('dark', scheme.matches)
        root = createRoot(container)
        root.render(
          <Overlay
            ref={(value) => {
              handle.current = value
            }}
            initial={initial}
            notice={notice}
            onSaved={(saveId) => {
              undoable = saveId ? { saveId, until: Date.now() + UNDO_MS } : null
            }}
            onClosed={() => ui.remove()}
          />,
        )
        return root
      },
      onRemove(mounted) {
        mounted?.unmount()
        root = null
      },
    })

    /** Opens the card with what was last known, read first so it never opens on the wrong collection. */
    async function open(words?: string) {
      const message: ExtensionMessage = { type: 'overlay:cached' }
      const cached: Promise<OverlayState> = browser.runtime.sendMessage(message)
      initial = await cached.catch(() => EMPTY_STATE)
      notice = words
      if (!ui.mounted) ui.mount()
    }

    ctx.addEventListener(
      window,
      'keydown',
      (event) => {
        if (event.key.toLowerCase() !== 'z' || !(event.metaKey || event.ctrlKey)) return
        if (!event.isTrusted || event.shiftKey || event.altKey || isTyping(event)) return
        if (ui.mounted && ui.shadow.activeElement instanceof HTMLInputElement) return
        if (!undoable || Date.now() > undoable.until) return
        event.preventDefault()
        event.stopImmediatePropagation()
        const { saveId } = undoable
        undoable = null
        const message: ExtensionMessage = { type: 'overlay:undo', saveId }
        void browser.runtime.sendMessage(message).then((words: string) => {
          if (ui.mounted) handle.current?.tell(words)
          else void open(words)
        })
      },
      { capture: true },
    )

    browser.runtime.onMessage.addListener((raw) => {
      const message = raw as OverlayPush
      if (message.type === 'overlay:toggle') {
        if (!ui.mounted) return Promise.resolve<ToggleReply>('closed')
        if (message.via === 'shortcut') handle.current?.primary()
        else handle.current?.close()
        return Promise.resolve<ToggleReply>('handled')
      }
      if (message.type === 'overlay:mount') {
        return open().then(() => true)
      }
      if (message.type === 'overlay:update') handle.current?.update(message.state)
      return undefined
    })

    await open()
  },
})
