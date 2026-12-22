import * as React from 'react'
import type { Id } from '@linkly/backend/data-model'
import { cn } from '@linkly/ui/cn'
import { useRenameCollectionMutation } from '../api/mutations'

/** A collection's name that turns into a field on double-click or when `editing` is set. */
export function CollectionName({
  id,
  name,
  editing,
  onEditingChange,
  onOpen,
  className,
}: {
  id: Id<'collections'>
  name: string
  editing: boolean
  onEditingChange: (editing: boolean) => void
  /** Set when the name sits inside a link: one click opens it, a double-click renames. */
  onOpen?: () => void
  className?: string
}) {
  const openTimer = React.useRef<number | undefined>(undefined)
  const renameMutation = useRenameCollectionMutation()
  const [draft, setDraft] = React.useState(name)

  function commit() {
    onEditingChange(false)
    const next = draft.trim()
    if (next && next !== name) renameMutation.mutate({ id, name: next })
    else setDraft(name)
  }

  if (!editing)
    return (
      <span
        // Room below the line, or the big title's descenders are cut off.
        className={cn('-mb-[0.2em] block truncate pb-[0.2em]', !onOpen && 'cursor-text', className)}
        onClick={(event) => {
          if (!onOpen) return
          event.preventDefault()
          window.clearTimeout(openTimer.current)
          if (event.detail === 1) openTimer.current = window.setTimeout(onOpen, 220)
        }}
        onDoubleClick={(event) => {
          event.preventDefault()
          window.clearTimeout(openTimer.current)
          setDraft(name)
          onEditingChange(true)
        }}
        title="Double-click to rename"
      >
        {name}
      </span>
    )

  return (
    <input
      autoFocus
      aria-label="Collection name"
      value={draft}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onClick={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Enter') event.currentTarget.blur()
        if (event.key === 'Escape') {
          setDraft(name)
          onEditingChange(false)
        }
      }}
      className={cn(
        // Same box as the text it replaces: inherit every metric so nothing moves on swap.
        'm-0 h-[1lh] max-w-full min-w-[1ch] [field-sizing:content] rounded-[3px] border-0 bg-transparent p-0 align-baseline [font:inherit] tracking-[inherit] [color:inherit] outline-1 outline-offset-2 outline-ring selection:bg-selection',
        className,
      )}
    />
  )
}
