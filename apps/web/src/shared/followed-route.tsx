import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Loading, SampleRows } from '@/components/loading'
import { sessionQuery, settleStanding, sharedFolderQuery, standingQuery } from './api/queries'
import { FolderError } from './components/folder-error'
import { SharedFolder } from './components/shared-folder'

/** Someone else's folder inside the app, for those who follow it. */
export const Route = createFileRoute('/_app/following/$token')({
  loader: ({ context, params }) => {
    void context.queryClient.prefetchInfiniteQuery(sharedFolderQuery(params.token))
    void settleStanding(context.queryClient, params.token)
  },
  component: FollowedFolderPage,
  errorComponent: FolderError,
})

function FollowedFolderPage() {
  const { token } = Route.useParams()
  return (
    <Loading key={token} skeleton={<SampleRows />}>
      <FollowedFolder token={token} />
    </Loading>
  )
}

/** Opens once it is known whether they follow it, as the page changes with that. */
function FollowedFolder({ token }: { token: string }) {
  useSuspenseQuery(sessionQuery())
  useSuspenseQuery(standingQuery(token))
  return <SharedFolder token={token} />
}
