import * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { createFileRoute, Link, notFound, useRouter } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'
import { ShellWindow } from '@/shell/shell-window'
import { StickMark } from '@/stick'
import { sharedFolderQuery } from './api/queries'
import { SharedFolder } from './components/shared-folder'

/** Open to anyone with the link. The backend writes this page's HTML: see `open` in its shares.ts. */
export const Route = createFileRoute('/s/$token')({
  loader: async ({ context, params }) => {
    const { pages } = await context.queryClient.ensureInfiniteQueryData(
      sharedFolderQuery(params.token),
    )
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
  const router = useRouter()
  return (
    <SharedFrame>
      <EmptyState
        title="Couldn’t open this folder"
        action={<Button onClick={() => void router.invalidate()}>Try again</Button>}
      >
        Check your connection.
      </EmptyState>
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
