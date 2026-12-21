import * as React from 'react'
import { MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@linkly/ui/cn'
import {
  createMenuController,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@linkly/ui/web/menu'

/** The ⋯ menu for a collection: rename and delete. */
export function CollectionMenu({
  name,
  onRename,
  onDelete,
  className,
}: {
  name: string
  onRename: () => void
  onDelete: () => void
  className?: string
}) {
  const [menu] = React.useState(() => createMenuController())
  return (
    <>
      <MenuTrigger
        controller={menu}
        aria-label={`Actions for ${name}`}
        onClick={(event) => event.preventDefault()}
        className={cn(
          'text-muted-foreground hover:text-foreground hover:bg-secondary aria-expanded:bg-secondary aria-expanded:text-foreground grid size-8 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          className,
        )}
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={18} strokeWidth={1.8} />
      </MenuTrigger>
      <Menu
        controller={menu}
        onAction={(value: string) => (value === 'rename' ? onRename() : onDelete())}
      >
        <MenuContent align="end" className="w-44">
          <MenuItem value="rename">Rename</MenuItem>
          <MenuSeparator />
          <MenuItem value="delete" variant="destructive">
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
    </>
  )
}
