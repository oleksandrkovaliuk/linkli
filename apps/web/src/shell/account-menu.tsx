import * as React from 'react'
import { cn } from '@linkly/ui/cn'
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
import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { useQuery } from '@tanstack/react-query'
import { toggleTheme } from '@/lib/theme'
import { tabItemClass } from './nav'
import { useShell } from './shell-context'

export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { user, isLoaded } = useUser()
  // Known before Clerk has loaded.
  const { data: me } = useQuery(convexQuery(api.users.me, {}))
  const { signOut } = useClerk()
  const shell = useShell()
  const [menu] = React.useState(() => createMenuController())
  const email = user?.primaryEmailAddress?.emailAddress ?? me?.email ?? ''
  const name = user?.fullName || me?.name || email.split('@')[0] || 'You'

  function onAction(value: string) {
    if (value === 'theme') toggleTheme()
    if (value === 'emails') shell.open('emails')
    if (value === 'shortcuts') shell.open('shortcuts')
    if (value === 'delete-account') shell.open('delete-account')
    if (value === 'privacy' || value === 'terms') window.open(`/${value}`, '_blank', 'noopener')
    if (value === 'sign-out') void signOut({ redirectUrl: '/sign-in' })
  }

  return (
    <>
      <MenuTrigger
        controller={menu}
        aria-label="Account"
        className={
          compact
            ? tabItemClass
            : 'hover:bg-card flex w-full min-w-0 items-center gap-2.5 rounded-full p-1 pr-3 transition-colors'
        }
      >
        {user?.hasImage ? (
          <img
            src={user.imageUrl}
            alt=""
            className={cn('rounded-full grayscale', compact ? 'size-6' : 'size-7')}
          />
        ) : !isLoaded ? (
          <span className={cn('bg-secondary rounded-full', compact ? 'size-6' : 'size-7')} />
        ) : (
          <span
            className={cn(
              'bg-foreground text-background grid place-items-center rounded-full font-semibold',
              compact ? 'size-6 text-[11px]' : 'size-7 text-xs',
            )}
          >
            {name[0]?.toUpperCase()}
          </span>
        )}
        {compact ? null : <span className="truncate text-sm font-medium">{name}</span>}
      </MenuTrigger>
      <Menu controller={menu} onAction={onAction}>
        <MenuContent align={compact ? 'end' : 'start'} side="top" className="w-60">
          <MenuGroup>
            <div className="px-2.5 pt-1.5 pb-2">
              <p className="text-foreground truncate text-sm font-medium">{name}</p>
              <p className="text-muted-foreground truncate text-[13px]">{email}</p>
            </div>
            <MenuItem value="emails">Emails</MenuItem>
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
          <MenuGroup>
            <MenuItem value="privacy">Privacy</MenuItem>
            <MenuItem value="terms">Terms</MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem value="sign-out">Sign out</MenuItem>
          <MenuItem value="delete-account" variant="destructive">
            Delete account
          </MenuItem>
        </MenuContent>
      </Menu>
    </>
  )
}
