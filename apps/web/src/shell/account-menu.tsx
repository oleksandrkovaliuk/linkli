import * as React from 'react'
import { useClerk, useUser } from '@clerk/react'
import {
  createMenuController,
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from '@linkly/ui/web/menu'
import { toggleTheme } from '@/lib/theme'
import { useShell } from './shell-context'

export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { user } = useUser()
  const { signOut } = useClerk()
  const shell = useShell()
  const [menu] = React.useState(() => createMenuController())
  const email = user?.primaryEmailAddress?.emailAddress ?? ''
  const name = user?.fullName || email.split('@')[0] || 'You'

  function onAction(value: string) {
    if (value === 'theme') toggleTheme()
    if (value === 'shortcuts') shell.open('shortcuts')
    if (value === 'sign-out') void signOut({ redirectUrl: '/sign-in' })
  }

  return (
    <>
      <MenuTrigger
        controller={menu}
        aria-label="Account"
        className={
          compact
            ? 'grid size-10 place-items-center rounded-full'
            : 'hover:bg-card flex w-full min-w-0 items-center gap-2.5 rounded-full p-1 pr-3 transition-colors'
        }
      >
        {user?.hasImage ? (
          <img src={user.imageUrl} alt="" className="size-7 rounded-full grayscale" />
        ) : (
          <span className="bg-foreground text-background grid size-7 place-items-center rounded-full text-xs font-semibold">
            {name[0]?.toUpperCase()}
          </span>
        )}
        {compact ? null : <span className="truncate text-sm font-medium">{name}</span>}
      </MenuTrigger>
      <Menu controller={menu} onAction={onAction}>
        <MenuContent
          align={compact ? 'end' : 'start'}
          side={compact ? 'bottom' : 'top'}
          className="w-60"
        >
          <MenuGroup>
            <div className="px-2.5 pt-1.5 pb-2">
              <p className="text-foreground truncate text-sm font-medium">{name}</p>
              <p className="text-muted-foreground truncate text-[13px]">{email}</p>
            </div>
            <MenuItem value="shortcuts">
              Keyboard shortcuts
              <MenuShortcut>?</MenuShortcut>
            </MenuItem>
            <MenuItem value="theme">
              Toggle theme
              <MenuShortcut>⌘⇧L</MenuShortcut>
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem value="sign-out">Sign out</MenuItem>
        </MenuContent>
      </Menu>
    </>
  )
}
