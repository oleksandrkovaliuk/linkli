import * as React from 'react'
import { ChartBarLineIcon, Mail01Icon, Settings01Icon, UserIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { Dialog, DialogContent, DialogTitle } from '@linkly/ui/web/dialog'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@linkly/ui/web/tabs'
import { settingsPanel, useShell, type SettingsSection } from '../shell-context'
import { AccountSettings } from './account-settings'
import { EmailSettings } from './email-settings'
import { GeneralSettings } from './general-settings'
import { UsageSettings } from './usage-settings'

const SECTIONS: {
  value: SettingsSection
  label: string
  icon: IconSvgElement
  Panel: React.ComponentType
}[] = [
  { value: 'general', label: 'General', icon: Settings01Icon, Panel: GeneralSettings },
  { value: 'emails', label: 'Emails', icon: Mail01Icon, Panel: EmailSettings },
  { value: 'usage', label: 'Usage', icon: ChartBarLineIcon, Panel: UsageSettings },
  { value: 'account', label: 'Account', icon: UserIcon, Panel: AccountSettings },
]

export function SettingsDialog() {
  const shell = useShell()
  const open = SECTIONS.find(({ value }) => shell.panel === settingsPanel(value))?.value
  // Stays on its section while it fades out.
  const [shown, setShown] = React.useState<SettingsSection>('general')
  if (open && open !== shown) setShown(open)

  return (
    <Dialog open={open !== undefined} onOpenChange={(next) => !next && shell.close()}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[680px]">
        <Tabs
          orientation="vertical"
          value={shown}
          onValueChange={(value) => shell.open(settingsPanel(value as SettingsSection))}
          className="gap-0 max-sm:flex-col sm:h-[420px]"
        >
          <div className="border-border flex shrink-0 flex-col gap-4 max-sm:px-6 max-sm:pt-4 sm:w-48 sm:border-r sm:p-3 sm:pt-6">
            <DialogTitle className="sm:px-2.5">Settings</DialogTitle>
            <TabsList
              aria-label="Settings"
              className="gap-0.5 border-0 p-0 max-sm:group-data-[orientation=vertical]/tabs:flex-row sm:w-full"
            >
              {SECTIONS.map(({ value, label, icon }) => (
                <TabsTab key={value} value={value} className="h-8 gap-2.5 px-2.5 text-sm">
                  <HugeiconsIcon icon={icon} strokeWidth={1.7} className="max-sm:hidden" />
                  {label}
                </TabsTab>
              ))}
            </TabsList>
          </div>
          {SECTIONS.map(({ value, label, Panel }) => (
            <TabsPanel
              key={value}
              value={value}
              className="min-w-0 overflow-y-auto p-6 max-sm:min-h-64 max-sm:pt-5"
            >
              <h2 className="text-title-18 mb-6 max-sm:sr-only">{label}</h2>
              <div>
                <Panel />
              </div>
            </TabsPanel>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
