import * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { cn } from '@linkly/ui/cn'
import { Input } from '@linkly/ui/web/input'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'
import { Loading } from '@/components/loading'
import { PageThumbnail } from '@/components/preview'
import { PageHeader } from '@/shell'
import type { Id } from '@linkly/backend/data-model'
import { useCreateCollectionMutation } from './api/mutations'
import { CollectionMenu } from './components/collection-menu'
import { CollectionName } from './components/collection-name'
import { DeleteCollectionDialog, type DeleteTarget } from './components/delete-collection-dialog'
import { collectionsQuery } from './api/queries'

export const Route = createFileRoute('/_app/folders')({
  loader: ({ context }) => void context.queryClient.prefetchQuery(collectionsQuery()),
  component: CollectionsPage,
})

function CollectionsPage() {
  const createMutation = useCreateCollectionMutation()
  const [name, setName] = React.useState('')

  return (
    <>
      <PageHeader title="Folders">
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
            placeholder="Stick's favorites"
            aria-label="New folder name"
            className="w-48"
          />
          <Button type="submit" disabled={!name.trim()} loading={createMutation.isPending}>
            Create
          </Button>
        </form>
      </PageHeader>
      <Loading skeleton={<SampleTiles />}>
        <Tiles />
      </Loading>
    </>
  )
}

const gridClass = 'grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3'
const tileClass = 'raised flex h-full flex-col gap-4 rounded-[20px] p-2'

function SampleTiles() {
  return (
    <ul className={gridClass}>
      {['A folder', 'Another one', 'A third'].map((name) => (
        <li key={name} className={tileClass}>
          <div skullet-block="" className="aspect-[16/9] rounded-[12px]" />
          <div className="flex h-8 items-center pb-1 pl-2">
            <span className="font-medium">{name}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Tiles() {
  const { data: collections } = useSuspenseQuery(collectionsQuery())
  const [editingId, setEditingId] = React.useState<Id<'collections'> | null>(null)
  const [deleting, setDeleting] = React.useState<DeleteTarget | null>(null)

  return (
    <>
      {collections.length === 0 ? (
        <EmptyState title="No folders yet">
          Everything for a trip or a project stays together, not spread across tabs and chats.
        </EmptyState>
      ) : (
        <ul className={gridClass}>
          {collections.map((collection) => (
            <li key={collection._id} className="group/card relative">
              <Link
                to="/folders/$collectionId"
                params={{ collectionId: collection._id }}
                className={cn(tileClass, 'transition-transform duration-150 active:scale-[.98]')}
              >
                <div className="sunken grid aspect-[16/9] grid-cols-2 gap-1.5 rounded-[12px] p-1.5">
                  {Array.from({ length: 4 }, (_, i) => collection.recent[i]).map((item, i) =>
                    item ? (
                      <PageThumbnail key={i} page={item} className="size-full" />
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
