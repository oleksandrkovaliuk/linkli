import { registerShortcut } from '@linkly/ui/shortcuts'
import * as React from 'react'

type Handler = (event: KeyboardEvent) => void

/** The library has no sequences, so `g` opens a moment in which the second key counts. */
const PREFIX = 'g '
const SEQUENCE_MS = 800
const HELD_KEYS = new Set(['j', 'k', 'ArrowDown', 'ArrowUp'])

let prefixAt = -Infinity
const isAfterPrefix = () => performance.now() - prefixAt < SEQUENCE_MS

/** Runs while no modal is open. Keys without ⌘ stay out of text fields. */
export function useHotkeys(bindings: Record<string, Handler>) {
  const run = React.useEffectEvent((keys: string, event: KeyboardEvent) => {
    prefixAt = -Infinity
    bindings[keys]?.(event)
  })
  const allKeys = Object.keys(bindings).join('\n')

  React.useEffect(() => {
    const names = allKeys.split('\n')
    const stops = names.map((keys) => {
      const isSequence = keys.startsWith(PREFIX)
      return registerShortcut(
        isSequence ? keys.slice(PREFIX.length) : keys,
        (event) => run(keys, event),
        {
          when: () => isAfterPrefix() === isSequence,
          repeat: HELD_KEYS.has(keys),
          // In a field, ⌘Z takes back typing.
          allowInInput: keys === 'mod+z' ? false : 'modifier',
        },
      )
    })
    if (names.some((keys) => keys.startsWith(PREFIX)))
      stops.push(registerShortcut(PREFIX.trim(), () => (prefixAt = performance.now())))
    return () => stops.forEach((stop) => stop())
  }, [allKeys])
}
