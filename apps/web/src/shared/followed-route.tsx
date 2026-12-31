import { createFileRoute } from '@tanstack/react-router'
import { Loading, SampleRows } from '@/components/loading'
import { sharedFolderQuery } from './api/queries'
import { FolderError } from './components/folder-error'
import { SharedFolder } from './components/shared-folder'

/** Someone else's folder inside the app, for those who follow it. */
export const Route = createFileRoute('/_app/following/$token')({
  loader: ({ context, params }) =>
    void context.queryClient.prefetchInfiniteQuery(sharedFolderQuery(params.token)),
  component: FollowedFolderPage,
  errorComponent: FolderError,
})

function FollowedFolderPage() {
  const { token } = Route.useParams()
  return (
    <Loading key={token} skeleton={<SampleRows />}>
      <SharedFolder token={token} />
    </Loading>
  )
}
