import type * as React from 'react'

/** ⌘↵ or Ctrl+↵ sends a form whose field takes plain Enter for a new line. */
export function submitOnModEnter(event: React.KeyboardEvent<HTMLFormElement>) {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) event.currentTarget.requestSubmit()
}
