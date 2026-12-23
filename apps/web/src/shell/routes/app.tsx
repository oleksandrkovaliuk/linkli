import * as React from 'react'
import { createFileRoute, Outlet } from '@tanstack/react-router'
import { requireSignedIn } from '@/lib/auth-gate'
import { MobileMark, MobileTabBar } from '../mobile-nav'
import { AppPending } from '../app-pending'
import { AppSidebar } from '../app-sidebar'
import { CommandMenu } from '../command-menu'
import { GlobalHotkeys } from '../global-hotkeys'
import { PasteToSave } from '../paste-to-save'
import { ShortcutsDialog } from '../shortcuts-dialog'
import { DeleteAccountDialog } from '../delete-account-dialog'
import { EmailsDialog } from '../emails-dialog'
import { AddSourceDialog } from '@/sources'
import { Dock, DockProvider } from '../dock'
import { ShellProvider } from '../shell-context'
import { useHomeData } from '../home-data'
import { ShellWindow } from '../shell-window'

export const Route = createFileRoute('/_app')({
  beforeLoad: requireSignedIn,
  pendingMs: 0,
  pendingMinMs: 0,
  pendingComponent: AppPending,
  component: AppLayout,
})

function AppLayout() {
  useHomeData()
  return (
    <ShellProvider>
      <DockProvider>
        <MobileMark />
        <ShellWindow sidebar={<AppSidebar />}>
          <React.Suspense fallback={null}>
            <Outlet />
          </React.Suspense>
        </ShellWindow>
        <MobileTabBar />
        <Dock />
        <GlobalHotkeys />
        <PasteToSave />
        <CommandMenu />
        <ShortcutsDialog />
        <EmailsDialog />
        <DeleteAccountDialog />
        <AddSourceDialog />
      </DockProvider>
    </ShellProvider>
  )
}
