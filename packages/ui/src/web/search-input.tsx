import type * as React from 'react'
import { InputGroup, InputGroupAddon, InputGroupClear, InputGroupInput } from './input-group'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons'

export function SearchInput({
  value,
  onValueChange,
  label,
  placeholder,
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof InputGroupInput>,
  'value' | 'onValueChange' | 'type' | 'className' | 'children'
> & {
  value: string
  onValueChange: (value: string) => void
  label: string
  className?: string
  children?: React.ReactNode
}) {
  function clearOnEscape(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && value) {
      event.stopPropagation()
      onValueChange('')
    }
  }

  return (
    <InputGroup className={className}>
      <InputGroupAddon>
        <HugeiconsIcon icon={Search01Icon} />
      </InputGroupAddon>
      <InputGroupInput
        type="text"
        enterKeyHint="search"
        aria-label={label}
        value={value}
        onValueChange={onValueChange}
        onKeyDown={clearOnEscape}
        placeholder={placeholder ?? label}
        {...props}
      />
      {value ? (
        <InputGroupAddon align="inline-end">
          <InputGroupClear aria-label="Clear search">
            <HugeiconsIcon icon={Cancel01Icon} />
          </InputGroupClear>
        </InputGroupAddon>
      ) : null}
      {children}
    </InputGroup>
  )
}
