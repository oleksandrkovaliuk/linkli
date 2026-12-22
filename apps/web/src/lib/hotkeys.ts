import * as React from 'react'

type Handler = (event: KeyboardEvent) => void

const SEQUENCE_MS = 800
const PREFIXES = new Set(['g'])

let previous = { combo: '', at: 0 }
let current = { combo: '', at: 0 }

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
}

function isPopupOpen(): boolean {
  return document.querySelector('[role="dialog"], [role="menu"], [role="alertdialog"]') !== null
}

function keyName(event: KeyboardEvent): string {
  const parts = []
  if (event.metaKey || event.ctrlKey) parts.push('mod')
  if (event.altKey) parts.push('alt')
  // Shift counts for letters and named keys. For symbols like ? it is part of the key itself.
  const letter = /^[a-z]$/i.test(event.key)
  if (event.shiftKey && (event.key.length > 1 || letter)) parts.push('shift')
  parts.push(event.key.length === 1 ? event.key.toLowerCase() : event.key)
  return parts.join('+')
}

if (typeof window !== 'undefined') {
  window.addEventListener(
    'keydown',
    (event) => {
      previous = current
      current = { combo: keyName(event), at: event.timeStamp }
    },
    { capture: true },
  )
}

function comboFor(): string {
  const sequence = PREFIXES.has(previous.combo) && current.at - previous.at < SEQUENCE_MS
  return sequence ? `${previous.combo} ${current.combo}` : current.combo
}

export function useHotkeys(bindings: Record<string, Handler>) {
  const run = React.useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return
    const combo = comboFor()
    // In a field, ⌘Z takes back typing.
    const everywhere = combo.startsWith('mod+') && combo !== 'mod+z'
    if (!everywhere && (isTyping(event.target) || isPopupOpen())) return
    const handler = bindings[combo]
    if (!handler) return
    event.preventDefault()
    handler(event)
  })

  React.useEffect(() => {
    window.addEventListener('keydown', run)
    return () => window.removeEventListener('keydown', run)
  }, [])
}
