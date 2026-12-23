import { useClerk } from '@clerk/react'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@linkly/ui/web/command'
import { Dialog, DialogContent, DialogTitle } from '@linkly/ui/web/dialog'
import { useNavigate } from '@tanstack/react-router'
import { toggleTheme } from '@/lib/theme'
import { useShell } from './shell-context'

const GROUPS = [
  {
    label: 'Go to',
    items: [
      { value: 'go-updates', label: 'Updates', keys: 'G U' },
      { value: 'go-later', label: 'Read later', keys: 'G L' },
      { value: 'go-collections', label: 'Collections', keys: 'G C' },
      { value: 'go-sources', label: 'Sources', keys: 'G S' },
    ],
  },
  {
    label: 'Actions',
    items: [
      { value: 'add-source', label: 'Follow a site', keys: 'C' },
      { value: 'settings', label: 'Settings', keys: '' },
      { value: 'emails', label: 'Email settings', keys: '' },
      { value: 'theme', label: 'Toggle light and dark', keys: '⌘ ⇧ L' },
      { value: 'shortcuts', label: 'Keyboard shortcuts', keys: '⇧ ?' },
      { value: 'sign-out', label: 'Sign out', keys: '' },
    ],
  },
]

export function CommandMenu() {
  const shell = useShell()
  const navigate = useNavigate()
  const clerk = useClerk()

  function onAction(value: string) {
    shell.close()
    if (value === 'go-updates') void navigate({ to: '/' })
    if (value === 'go-later') void navigate({ to: '/later' })
    if (value === 'go-collections') void navigate({ to: '/collections' })
    if (value === 'go-sources') void navigate({ to: '/sources' })
    if (value === 'add-source') shell.open('add-source')
    if (value === 'settings') shell.open('settings/general')
    if (value === 'emails') shell.open('settings/emails')
    if (value === 'shortcuts') shell.open('shortcuts')
    if (value === 'theme') toggleTheme()
    if (value === 'sign-out') void clerk.signOut()
  }

  return (
    <Dialog open={shell.panel === 'command'} onOpenChange={(open) => !open && shell.close()}>
      <DialogContent
        instant
        showCloseButton={false}
        className="top-[18dvh] max-w-[560px] gap-0 self-start overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Command menu</DialogTitle>
        <Command onAction={onAction} className="bg-transparent backdrop-blur-none">
          <div className="border-border flex items-center border-b px-4">
            <CommandInput
              aria-label="Search commands"
              placeholder="Tell Stick what to do…"
              className="h-12 text-[15px]"
            />
          </div>
          <CommandEmpty className="text-muted-foreground">Nothing matches.</CommandEmpty>
          <CommandList className="max-h-80 p-1.5">
            {GROUPS.map((group) => (
              <CommandGroup key={group.label}>
                <CommandGroupLabel>{group.label}</CommandGroupLabel>
                {group.items.map((item) => (
                  <CommandItem
                    key={item.value}
                    value={item.value}
                    keywords={[item.label]}
                    className="h-9 rounded-[10px] px-2.5"
                  >
                    <span>{item.label}</span>
                    {item.keys ? <CommandShortcut>{item.keys}</CommandShortcut> : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
