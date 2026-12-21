import type * as React from 'react'
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from '@linkly/ui/web/tooltip'

export function Hint({
  label,
  keys,
  children,
}: {
  label: string
  keys?: string
  children: React.ReactElement
}) {
  return (
    <Tooltip shortcut={keys} delay={500}>
      <TooltipTrigger render={children} />
      <TooltipContent>
        {label}
        {keys ? <TooltipShortcut /> : null}
      </TooltipContent>
    </Tooltip>
  )
}
