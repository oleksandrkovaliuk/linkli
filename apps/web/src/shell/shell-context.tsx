import * as React from 'react'
import { createDialogController, type DialogController } from '@linkly/ui/web/dialog'

export type SettingsSection = 'general' | 'emails' | 'usage' | 'account'
type Panel = 'command' | 'shortcuts' | `settings/${SettingsSection}` | null

export const settingsPanel = <T extends SettingsSection>(section: T) =>
  `settings/${section}` as const

type Shell = {
  panel: Panel
  open: (panel: Exclude<Panel, null>) => void
  close: () => void
  addSource: DialogController
}

const ShellContext = React.createContext<Shell | null>(null)

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [panel, setPanel] = React.useState<Panel>(null)
  const [addSource] = React.useState(() => createDialogController())
  const value = React.useMemo<Shell>(
    () => ({ panel, open: setPanel, close: () => setPanel(null), addSource }),
    [panel, addSource],
  )
  return <ShellContext value={value}>{children}</ShellContext>
}

export function useShell(): Shell {
  const shell = React.use(ShellContext)
  if (!shell) throw new Error('useShell outside ShellProvider')
  return shell
}
