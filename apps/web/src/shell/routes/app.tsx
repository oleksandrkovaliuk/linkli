import * as React from 'react'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { ensureUser, waitForConvexAuth } from '@/lib/auth-gate'
import { MobileTabBar, MobileTopBar } from '../mobile-nav'
import { AppSidebar } from '../app-sidebar'
import { CommandMenu } from '../command-menu'
import { GlobalHotkeys } from '../global-hotkeys'
import { PasteToSave } from '../paste-to-save'
import { ShortcutsDialog } from '../shortcuts-dialog'
import { AddSourceDialog } from '@/sources'
import { Dock, DockProvider } from '../dock'
import { ShellProvider } from '../shell-context'

export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ context }) => {
    if (!(await waitForConvexAuth())) throw redirect({ to: '/sign-in/$', params: { _splat: '' } })
    await ensureUser(context.queryClient)
  },
  pendingComponent: () => <div className="bg-canvas min-h-dvh" />,
  component: AppLayout,
})

function AppLayout() {
  return (
    <ShellProvider>
      <DockProvider>
        <MobileTopBar />
        <div className="max-md:bg-card md:bg-canvas flex min-h-dvh max-md:min-h-[calc(100dvh-3.5rem)] md:p-2 md:pl-0">
          <AppSidebar />
          <main className="bg-card md:ring-border min-w-0 flex-1 overflow-x-clip px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+8rem)] md:rounded-[28px] md:px-12 md:pt-14 md:pb-28 md:ring-1">
            <div className="mx-auto w-full max-w-[720px]">
              <React.Suspense fallback={null}>
                <Outlet />
              </React.Suspense>
            </div>
          </main>
        </div>
        <MobileTabBar />
        <Dock />
        <GlobalHotkeys />
        <PasteToSave />
        <CommandMenu />
        <ShortcutsDialog />
        <AddSourceDialog />
      </DockProvider>
    </ShellProvider>
  )
}
