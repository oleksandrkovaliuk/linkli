import * as React from 'react'

/** How far ahead of the end the next page is asked for. */
const AHEAD = '400px'

/** A ref for what follows a list. Calls `onNear` once whenever it comes near, if there is one. A new `watchKey` watches afresh. */
export function useNearEnd(onNear: (() => void) | undefined, watchKey?: string) {
  const end = React.useRef<HTMLDivElement>(null)
  const run = React.useEffectEvent(() => onNear?.())
  const isWatching = onNear !== undefined
  React.useEffect(() => {
    if (!isWatching || !end.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry!.isIntersecting) return
        observer.disconnect()
        run()
      },
      { rootMargin: `${AHEAD} 0px` },
    )
    observer.observe(end.current)
    return () => observer.disconnect()
  }, [isWatching, watchKey])
  return end
}
