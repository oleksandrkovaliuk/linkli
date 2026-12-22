import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  type createMenuController,
} from '@linkly/ui/web/menu'
import { convexQuery } from '@convex-dev/react-query'
import { useQuery } from '@tanstack/react-query'
import { SNOOZE_OPTIONS } from '@/lib/snooze'

type ItemMenuProps<T> = {
  controller: ReturnType<typeof createMenuController<T>>
  saveLabel?: string
  /** Without it, the menu only snoozes. */
  onSave?: (item: T, collectionId: Id<'collections'> | undefined) => void
  onSnooze: (item: T, until: number) => void
  onRemove?: (item: T) => void
}

export function ItemMenu<T>({
  controller,
  saveLabel = 'Read later',
  onSave,
  onSnooze,
  onRemove,
}: ItemMenuProps<T>) {
  const collections = useQuery(convexQuery(api.collections.list, {}))

  function onAction(value: string) {
    const item = controller.getPayload()
    if (item === undefined) return
    const [kind, arg] = value.split(':')
    if (kind === 'later') onSave?.(item, undefined)
    if (kind === 'collection') onSave?.(item, arg as Id<'collections'>)
    if (kind === 'snooze') {
      const option = SNOOZE_OPTIONS.find((o) => o.key === arg)
      if (option) onSnooze(item, option.until())
    }
    if (kind === 'remove') onRemove?.(item)
  }

  return (
    <Menu controller={controller} onAction={onAction}>
      <MenuContent align="end" className="w-56 transition-none">
        <MenuGroup>
          <MenuGroupLabel>Snooze until</MenuGroupLabel>
          {SNOOZE_OPTIONS.map((option) => (
            <MenuItem key={option.key} value={`snooze:${option.key}`}>
              {option.label}
            </MenuItem>
          ))}
        </MenuGroup>
        {onSave ? (
          <>
            <MenuSeparator />
            <MenuGroup>
              <MenuGroupLabel>Move to</MenuGroupLabel>
              <MenuItem value="later">{saveLabel}</MenuItem>
              {collections.data?.slice(0, 6).map((collection) => (
                <MenuItem key={collection._id} value={`collection:${collection._id}`}>
                  <span className="truncate">{collection.name}</span>
                </MenuItem>
              ))}
            </MenuGroup>
          </>
        ) : null}
      </MenuContent>
    </Menu>
  )
}
