import * as React from 'react'

export type Theme = 'system' | 'light' | 'dark'

/** index.html reads it too, before the first paint. */
const STORAGE_KEY = 'linkly-theme'
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

function currentTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'dark' || stored === 'light' ? stored : 'system'
}

function applyTheme() {
  const theme = currentTheme()
  const dark = theme === 'system' ? systemDark.matches : theme === 'dark'
  document.documentElement.classList.toggle('dark', dark)
  for (const listener of listeners) listener()
}

systemDark.addEventListener('change', applyTheme)

export function setTheme(theme: Theme) {
  if (theme === 'system') localStorage.removeItem(STORAGE_KEY)
  else localStorage.setItem(STORAGE_KEY, theme)
  applyTheme()
}

export function toggleTheme() {
  setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark')
}

export function useTheme(): Theme {
  return React.useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, currentTheme)
}
