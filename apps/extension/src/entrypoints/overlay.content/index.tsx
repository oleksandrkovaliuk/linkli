import * as React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { browser } from 'wxt/browser'
import { createShadowRootUi } from 'wxt/utils/content-script-ui/shadow-root'
import { defineContentScript } from 'wxt/utils/define-content-script'
import type { OverlayPush } from '@/lib/messages'
import { Overlay, type OverlayHandle } from './overlay'
import './style.css'

declare global {
  // Set once per page so a second injection only toggles the open overlay.
  var __linklyOverlay: boolean | undefined
}

/** Fetch the built CSS and point its font URLs at the extension, not the page. */
async function loadCss() {
  const base = browser.runtime.getURL('/')
  const css = await (await fetch(browser.runtime.getURL('/content-scripts/overlay.css'))).text()
  return css
    .replaceAll(':root', ':host')
    .replace(/url\((['"]?)\/(?!\/)/g, `url($1${base}`)
    .replace(/url\((['"]?)\.\.\/assets\//g, `url($1${base}assets/`)
}

export default defineContentScript({
  matches: ['<all_urls>'],
  registration: 'runtime',
  cssInjectionMode: 'manual',
  async main(ctx) {
    if (globalThis.__linklyOverlay) return
    globalThis.__linklyOverlay = true

    const handle: { current: OverlayHandle | null } = { current: null }
    let root: Root | null = null
    const ui = await createShadowRootUi(ctx, {
      name: 'linkly-overlay',
      position: 'overlay',
      zIndex: 2147483647,
      isolateEvents: ['keydown', 'keyup', 'keypress'],
      css: await loadCss(),
      onMount(container) {
        const scheme = matchMedia('(prefers-color-scheme: dark)')
        container.classList.add('linkly-root')
        container.classList.toggle('dark', scheme.matches)
        root = createRoot(container)
        root.render(
          <Overlay
            ref={(value) => {
              handle.current = value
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

    browser.runtime.onMessage.addListener((raw) => {
      const message = raw as OverlayPush
      if (message.type === 'overlay:toggle') {
        if (ui.mounted) handle.current?.primary()
        else ui.mount()
        return Promise.resolve(true)
      }
      if (message.type === 'overlay:update') handle.current?.update(message.state)
      return undefined
    })

    ui.mount()
  },
})
