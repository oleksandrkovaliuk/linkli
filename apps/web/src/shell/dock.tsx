import * as React from 'react'
import { Hint } from '@/components/hint'

type DockSelection = { count: number; onClear: () => void; actions: React.ReactNode }

const DockContext = React.createContext<React.Dispatch<
  React.SetStateAction<DockSelection | null>
> | null>(null)
const DockStateContext = React.createContext<DockSelection | null>(null)

export function DockProvider({ children }: { children: React.ReactNode }) {
  const [selection, setSelection] = React.useState<DockSelection | null>(null)
  return (
    <DockContext value={setSelection}>
      <DockStateContext value={selection}>{children}</DockStateContext>
    </DockContext>
  )
}

export function useDockSelection(selection: DockSelection) {
  const set = React.use(DockContext)
  const { count, onClear, actions } = selection
  React.useEffect(() => {
    set?.(count > 0 ? { count, onClear, actions } : null)
  }, [set, count, onClear, actions])
  React.useEffect(() => () => set?.(null), [set])
}

const pill =
  'bg-background/12 hover:bg-background/20 flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors'

export function DockAction({
  onClick,
  children,
  shortcut,
}: {
  onClick: (event: React.MouseEvent) => void
  children: React.ReactNode
  shortcut: string
}) {
  return (
    <Hint label={typeof children === 'string' ? children : ''} keys={shortcut.toLowerCase()}>
      <button type="button" onClick={onClick} className={pill}>
        {children}
      </button>
    </Hint>
  )
}

export function Dock() {
  const current = React.use(DockStateContext)
  const active = current !== null
  // Keep the last selection on screen while the dock fades out, so it never reads "0 selected".
  const [shown, setShown] = React.useState(current)
  if (current !== null && current !== shown) setShown(current)
  const selection = shown
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-40 flex justify-center px-3 md:bottom-5">
      <div
        role="toolbar"
        aria-label="Selection"
        aria-hidden={!active}
        inert={!active}
        data-dock
        data-hidden={!active}
        className="bg-foreground text-background pointer-events-auto flex h-11 items-center gap-1 rounded-full p-1.5 pl-4 text-sm whitespace-nowrap shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35)] transition-[opacity,translate] duration-200 ease-[cubic-bezier(.23,1,.32,1)] data-[hidden=true]:pointer-events-none data-[hidden=true]:translate-y-3 data-[hidden=true]:opacity-0 motion-reduce:translate-y-0"
      >
        <span className="mr-2 tabular-nums">{selection?.count ?? 0} selected</span>
        {selection?.actions}
        <button
          type="button"
          onClick={selection?.onClear}
          className="hover:bg-background/15 flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px]"
        >
          Clear
        </button>
      </div>
    </div>
  )
}
