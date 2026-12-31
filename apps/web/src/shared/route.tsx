import type * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { ShellWindow } from '@/shell/shell-window'
import { StickMark } from '@/stick'
import { settleStanding, sharedFolderQuery } from './api/queries'
import { FolderError } from './components/folder-error'
import { SharedFolder } from './components/shared-folder'

/** Open to anyone with the link. The backend writes this page's HTML: see `open` in its shares.ts. */
export const Route = createFileRoute('/s/$token')({
  loader: async ({ context, params }) => {
    const [{ pages }] = await Promise.all([
      context.queryClient.ensureInfiniteQueryData(sharedFolderQuery(params.token)),
      settleStanding(context.queryClient, params.token),
    ])
    if (!pages[0]) throw notFound()
  },
  component: SharedFolderPage,
  errorComponent: CouldNotOpen,
})

function SharedFolderPage() {
  const { token } = Route.useParams()
  return (
    <SharedFrame>
      <SharedFolder token={token} />
    </SharedFrame>
  )
}

function CouldNotOpen() {
  return (
    <SharedFrame>
      <FolderError />
    </SharedFrame>
  )
}

/** The app's window without its sidebar, which belongs to someone signed in. */
function SharedFrame({ children }: { children: React.ReactNode }) {
  return (
    <ShellWindow>
      <div className="mb-8 flex items-center justify-between">
        <Link to="/" aria-label="Linkli home" className="rounded-lg">
          <StickMark className="size-9 [--stick-eye:var(--card)]" />
        </Link>
        <Button variant="ghost" render={<Link to="/" />}>
          Open Linkli
        </Button>
      </div>
      {children}
    </ShellWindow>
  )
}
