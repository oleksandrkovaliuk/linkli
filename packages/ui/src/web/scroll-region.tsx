import * as React from 'react'

type ScrollRegion = Omit<React.ComponentProps<'div'>, 'ref'> & { label: string }

function ScrollRegion({ label, ...props }: ScrollRegion) {
  const [element, setElement] = React.useState<HTMLDivElement | null>(null)
  const scrolls = useScrolls(element)

  return (
    <div
      ref={setElement}
      data-slot="scroll-region"
      {...(scrolls ? { tabIndex: 0, role: 'region', 'aria-label': label } : {})}
      {...props}
    />
  )
}

function useScrolls(element: HTMLElement | null) {
  const subscribe = React.useCallback(
    (notify: () => void) => {
      if (!element) return () => undefined
      const observer = new ResizeObserver(notify)
      observer.observe(element)
      for (const child of element.children) observer.observe(child)

      return () => observer.disconnect()
    },
    [element],
  )

  return React.useSyncExternalStore(
    subscribe,
    () =>
      !!element &&
      (element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight),
    () => false,
  )
}

export { ScrollRegion }
