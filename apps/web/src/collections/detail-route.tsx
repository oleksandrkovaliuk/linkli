import { api } from '@linkly/backend/api'
import { Kbd } from '@linkly/ui/web/kbd'
import type { Id } from '@linkly/backend/data-model'
import * as React from 'react'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Button } from '@linkly/ui/web/button'
import { createDialogController, DialogTrigger } from '@linkly/ui/web/dialog'
import { Hint } from '@/components/hint'
import { useHotkeys } from '@/lib/hotkeys'
import { AddLinksDialog } from './components/add-links-dialog'
import { WordsDialog } from '@/components/words-dialog'
import { EmptyState } from '@/components/empty-state'
import { Loading, SampleRows } from '@/components/loading'
import { ListEnd } from '@/components/list-end'
import { useInfiniteScroll } from '@/lib/use-infinite-scroll'
import { firstSavesQuery, SavesList } from '@/saves'
import { PageHeader } from '@/shell'
import { ShareButton } from '@/shared'
import { useDescribeCollectionMutation } from './api/mutations'
import { CollectionMenu } from './components/collection-menu'
import { CollectionName } from './components/collection-name'
import { DeleteCollectionDialog, type DeleteTarget } from './components/delete-collection-dialog'
import { collectionNewsQuery, collectionsQuery } from './api/queries'

export const Route = createFileRoute('/_app/folders/$collectionId')({
  loader: async ({ context, params }) => {
    const id = params.collectionId as Id<'collections'>
    void context.queryClient.prefetchQuery(firstSavesQuery(id))
    void context.queryClient.prefetchQuery(collectionNewsQuery(id))
    await context.queryClient.ensureQueryData(collectionsQuery())
  },
  component: CollectionPage,
})

function CollectionPage() {
  const collectionId = Route.useParams().collectionId as Id<'collections'>
  const navigate = useNavigate()
  const { data: collections } = useSuspenseQuery(collectionsQuery())
  const { data: news } = useQuery(collectionNewsQuery(collectionId))
  const [editing, setEditing] = React.useState(false)
  const describeMutation = useDescribeCollectionMutation()
  const [describing] = React.useState(() => createDialogController())
  const [deleting, setDeleting] = React.useState<DeleteTarget | null>(null)
  const [adding] = React.useState(() => createDialogController())
  const collection = collections.find((c) => c._id === collectionId)
  useHotkeys({ a: () => void adding.open() })

  if (!collection) return <EmptyState title="Folder not found" />

  return (
    <>
      <PageHeader
        title={
          <CollectionName
            id={collection._id}
            name={collection.name}
            editing={editing}
            onEditingChange={setEditing}
          />
        }
        description={collection.description}
      >
        {news ? (
          <Button variant="ghost" render={<Link to="/" search={{ collection: collectionId }} />}>
            Updates{news.unread > 0 ? ` · ${news.unread}` : ''}
          </Button>
        ) : null}
        <ShareButton
          id={collection._id}
          name={collection.name}
          wasShared={!!collection.shareToken}
        />
        <Hint label="Add links" keys="a">
          <DialogTrigger controller={adding} render={<Button />}>
            Add links
          </DialogTrigger>
        </Hint>
        <CollectionMenu
          name={collection.name}
          onRename={() => setEditing(true)}
          onDescribe={(event) => void describing.open({ event })}
          onDelete={() =>
            setDeleting({ id: collection._id, name: collection.name, count: collection.count })
          }
        />
      </PageHeader>
      <AddLinksDialog
        collectionId={collection._id}
        collectionName={collection.name}
        controller={adding}
      />
      <WordsDialog
        controller={describing}
        title="Folder description"
        subject={collection.name}
        label="Description"
        words={collection.description}
        placeholder="What it’s for, and what belongs in it"
        onSave={(description) => describeMutation.mutate({ id: collection._id, description })}
      />
      <DeleteCollectionDialog
        target={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => void navigate({ to: '/folders' })}
      />
      <Loading key={collectionId} skeleton={<SampleRows />}>
        <Links collectionId={collectionId} />
      </Loading>
    </>
  )
}

function Links({ collectionId }: { collectionId: Id<'collections'> }) {
  const { items: saves, done, end } = useInfiniteScroll(api.saves.list, { collectionId })
  return (
    <>
      {saves.length === 0 && done ? (
        <EmptyState title="Empty for now">
          Paste a link anywhere on this page, press <Kbd>A</Kbd> to add a few, or hover any update
          and press <Kbd>B</Kbd> to move it here.
        </EmptyState>
      ) : (
        <SavesList saves={saves} kept />
      )}
      <ListEnd {...end} />
    </>
  )
}
