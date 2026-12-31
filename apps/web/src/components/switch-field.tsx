import type * as React from 'react'
import { Switch } from '@linkly/ui/web/switch'

/** A setting that is on or off, with a line on what that means. */
export function SwitchField({
  title,
  checked,
  disabled,
  onChange,
  children,
}: {
  title: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
  children: React.ReactNode
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground text-[13px]">{children}</span>
      </span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  )
}
