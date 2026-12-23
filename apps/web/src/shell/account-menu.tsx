import * as React from 'react'
import { cn } from '@linkly/ui/cn'
import { useClerk } from '@clerk/react'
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
import { tabItemClass } from './nav'
import { useShell } from './shell-context'
import { usePerson } from './use-person'

const LEGAL = [
  { value: 'privacy', label: 'Privacy' },
  { value: 'terms', label: 'Terms' },
]

export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { name, email, imageUrl, isLoaded } = usePerson()
  const { signOut } = useClerk()
  const shell = useShell()
  const [menu] = React.useState(() => createMenuController())

  function onAction(value: string) {
    if (value === 'settings') shell.open('settings/general')
    if (value === 'shortcuts') shell.open('shortcuts')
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
        {imageUrl ? (
          <img
            src={imageUrl}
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
            <MenuItem value="settings">Settings</MenuItem>
            <MenuItem value="shortcuts">
              Keyboard shortcuts
              <MenuShortcut>?</MenuShortcut>
            </MenuItem>
          </MenuGroup>
          <MenuItem value="sign-out">Sign out</MenuItem>
          <MenuSeparator />
          <MenuGroup className="flex">
            {LEGAL.map(({ value, label }) => (
              <MenuItem key={value} value={value} className="text-muted-foreground text-[13px]">
                {label}
              </MenuItem>
            ))}
          </MenuGroup>
        </MenuContent>
      </Menu>
    </>
  )
}
