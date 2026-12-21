import * as React from 'react'

const QUERY = '(max-width: 767px)'

function subscribe(notify: () => void) {
  const mql = window.matchMedia(QUERY)
  mql.addEventListener('change', notify)
  return () => mql.removeEventListener('change', notify)
}

export function useIsMobile() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}
