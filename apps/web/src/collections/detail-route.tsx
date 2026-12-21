import { Kbd } from '@linkly/ui/web/kbd'
import type { Id } from '@linkly/backend/data-model'
import * as React from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Button } from '@linkly/ui/web/button'
import { Hint } from '@/components/hint'
import { useHotkeys } from '@/lib/hotkeys'
import { AddLinksDialog } from './components/add-links-dialog'
import { EmptyState } from '@/components/empty-state'
import { SavesList, savesQuery } from '@/saves'
import { PageHeader } from '@/shell'
import { CollectionMenu } from './components/collection-menu'
import { CollectionName } from './components/collection-name'
import { DeleteCollectionDialog, type DeleteTarget } from './components/delete-collection-dialog'
import { collectionsQuery } from './api/queries'

export const Route = createFileRoute('/_app/collections/$collectionId')({
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(collectionsQuery()),
      context.queryClient.ensureQueryData(savesQuery(params.collectionId as Id<'collections'>)),
    ]),
  component: CollectionPage,
})

function CollectionPage() {
  const collectionId = Route.useParams().collectionId as Id<'collections'>
  const navigate = useNavigate()
  const { data: collections } = useSuspenseQuery(collectionsQuery())
  const { data: saves } = useSuspenseQuery(savesQuery(collectionId))
  const [editing, setEditing] = React.useState(false)
  const [deleting, setDeleting] = React.useState<DeleteTarget | null>(null)
  const [adding, setAdding] = React.useState(false)
  const collection = collections.find((c) => c._id === collectionId)
  const newCount = saves.reduce((sum, save) => sum + (save.watch?.newCount ?? 0), 0)
  const watching = saves.some((save) => save.watch)
  useHotkeys({ a: () => setAdding(true) })

  if (!collection) return <EmptyState title="Collection not found" />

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
      >
        {watching ? (
          <Button variant="ghost" render={<Link to="/" search={{ collection: collectionId }} />}>
            Updates{newCount > 0 ? ` · ${newCount}` : ''}
          </Button>
        ) : null}
        <Hint label="Add links" keys="a">
          <Button onClick={() => setAdding(true)}>Add links</Button>
        </Hint>
        <CollectionMenu
          name={collection.name}
          onRename={() => setEditing(true)}
          onDelete={() =>
            setDeleting({ id: collection._id, name: collection.name, count: saves.length })
          }
        />
      </PageHeader>
      <AddLinksDialog
        collectionId={collection._id}
        collectionName={collection.name}
        open={adding}
        onOpenChange={setAdding}
      />
      <DeleteCollectionDialog
        target={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => void navigate({ to: '/collections' })}
      />
      {saves.length === 0 ? (
        <EmptyState title="Empty for now">
          Paste a link anywhere on this page, press <Kbd>A</Kbd> to add a few, or hover any update
          and press <Kbd>B</Kbd> to move it here.
        </EmptyState>
      ) : (
        <SavesList saves={saves} kept />
      )}
    </>
  )
}
