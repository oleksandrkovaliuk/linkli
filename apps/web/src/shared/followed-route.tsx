import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { collectionsQuery } from '@/collections/api/queries'
import { Loading } from '@/components/loading'
import { followedFoldersQuery, sharedFolderQuery } from './api/queries'
import { FolderError } from './components/folder-error'
import { SampleFolder, SharedFolder } from './components/shared-folder'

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
    <Loading key={token} skeleton={<SampleFolder />}>
      <FollowedFolder token={token} />
    </Loading>
  )
}

/** Waits for the lists that say whether they follow it. The browser keeps those, so mostly it doesn't. */
function FollowedFolder({ token }: { token: string }) {
  useSuspenseQuery(collectionsQuery())
  useSuspenseQuery(followedFoldersQuery())
  return <SharedFolder token={token} />
}
