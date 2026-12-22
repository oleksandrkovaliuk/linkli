import * as React from 'react'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import {
  createTooltipController,
  Tooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from '@linkly/ui/web/tooltip'

type Hint = { label: string; keys?: string }

const HintContext = React.createContext<ReturnType<typeof createTooltipController<Hint>> | null>(
  null,
)

export function RowHints({ children }: { children: React.ReactNode }) {
  const [tooltip] = React.useState(() => createTooltipController<Hint>())
  return (
    <HintContext value={tooltip}>
      {children}
      <Tooltip controller={tooltip} delay={400}>
        <TooltipContent<Hint>>
          {(state) => (
            <>
              {state.payload?.label}
              {state.payload?.keys ? <TooltipShortcut shortcut={state.payload.keys} /> : null}
            </>
          )}
        </TooltipContent>
      </Tooltip>
    </HintContext>
  )
}

type RowActionProps = {
  icon: IconSvgElement
  label: string
  keys?: string
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void
} & Omit<React.ComponentProps<'button'>, 'onClick'>

export function RowAction({ icon, label, keys, onClick, ...props }: RowActionProps) {
  const tooltip = React.use(HintContext)
  return (
    <TooltipTrigger
      controller={tooltip ?? undefined}
      payload={{ label, keys }}
      aria-label={label}
      onClick={onClick}
      className="text-muted-foreground hover:text-foreground hover:bg-card grid size-8 place-items-center rounded-full transition-[scale] duration-100 ease-out active:scale-95"
      {...props}
    >
      <HugeiconsIcon icon={icon} size={17} strokeWidth={1.6} />
    </TooltipTrigger>
  )
}

export function RowActions({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-0.5">{children}</div>
}
