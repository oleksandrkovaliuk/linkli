import * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { Input } from '@linkly/ui/web/input'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'
import { Favicon } from '@/components/favicon'
import { PageHeader } from '@/shell'
import type { Id } from '@linkly/backend/data-model'
import { useCreateCollectionMutation } from './api/mutations'
import { CollectionMenu } from './components/collection-menu'
import { CollectionName } from './components/collection-name'
import { DeleteCollectionDialog, type DeleteTarget } from './components/delete-collection-dialog'
import { collectionsQuery } from './api/queries'

export const Route = createFileRoute('/_app/collections')({
  loader: ({ context }) => context.queryClient.ensureQueryData(collectionsQuery()),
  component: CollectionsPage,
})

function CollectionsPage() {
  const { data: collections } = useSuspenseQuery(collectionsQuery())
  const createMutation = useCreateCollectionMutation()
  const [name, setName] = React.useState('')
  const [editingId, setEditingId] = React.useState<Id<'collections'> | null>(null)
  const [deleting, setDeleting] = React.useState<DeleteTarget | null>(null)

  return (
    <>
      <PageHeader title="Collections">
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            createMutation.mutate({ name }, { onSuccess: () => setName('') })
          }}
        >
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="New collection"
            aria-label="New collection name"
            className="w-48"
          />
          <Button type="submit" disabled={!name.trim()} loading={createMutation.isPending}>
            Create
          </Button>
        </form>
      </PageHeader>
      {collections.length === 0 ? (
        <EmptyState title="No collections yet">
          Group saved links by project, topic or trip.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
          {collections.map((collection) => (
            <li key={collection._id} className="group/card relative">
              <Link
                to="/collections/$collectionId"
                params={{ collectionId: collection._id }}
                className="raised flex h-full flex-col gap-4 rounded-[20px] p-2 transition-transform duration-150 active:scale-[.98]"
              >
                <div className="sunken grid aspect-[16/9] grid-cols-2 gap-1.5 rounded-[12px] p-1.5">
                  {Array.from({ length: 4 }, (_, i) => collection.recent[i]).map((item, i) =>
                    item ? (
                      <div
                        key={i}
                        className="raised flex items-center gap-2 overflow-hidden rounded-[8px] p-2"
                      >
                        <Favicon url={`https://${item.host}`} className="size-5 rounded-[5px]" />
                        <span className="text-muted-foreground truncate text-[11px]">
                          {item.host}
                        </span>
                      </div>
                    ) : (
                      <div
                        key={i}
                        className="rounded-[8px] border border-dashed border-foreground/8"
                      />
                    ),
                  )}
                </div>
                <div className="flex h-8 items-center gap-2 pr-10 pb-1 pl-2">
                  {editingId === collection._id ? (
                    <CollectionName
                      id={collection._id}
                      name={collection.name}
                      editing
                      onEditingChange={(editing) => setEditingId(editing ? collection._id : null)}
                      className="font-medium"
                    />
                  ) : (
                    <span className="truncate font-medium">{collection.name}</span>
                  )}
                  <span className="text-faint text-[13px] tabular-nums">{collection.count}</span>
                </div>
              </Link>
              <CollectionMenu
                name={collection.name}
                onRename={() => setEditingId(collection._id)}
                onDelete={() =>
                  setDeleting({
                    id: collection._id,
                    name: collection.name,
                    count: collection.count,
                  })
                }
                className="absolute right-3 bottom-3 pointer-fine:opacity-0 pointer-fine:group-hover/card:opacity-100 pointer-fine:group-focus-within/card:opacity-100 pointer-fine:aria-expanded:opacity-100"
              />
            </li>
          ))}
        </ul>
      )}
      <DeleteCollectionDialog target={deleting} onClose={() => setDeleting(null)} />
    </>
  )
}
