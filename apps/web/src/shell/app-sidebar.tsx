import { api } from '@linkly/backend/api'
import { Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Hint } from '@/components/hint'
import { convexQuery } from '@convex-dev/react-query'
import { useQuery } from '@tanstack/react-query'
import * as React from 'react'
import type { Id } from '@linkly/backend/data-model'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import {
  CollectionMenu,
  CollectionName,
  DeleteCollectionDialog,
  type DeleteTarget,
} from '@/collections'
import { AccountMenu } from './account-menu'
import { LinklyMark } from './linkly-mark'
import { useShell } from './shell-context'

const NAV = [
  { to: '/', label: 'Updates', keys: 'G U' },
  { to: '/later', label: 'Read later', keys: 'G L' },
  { to: '/collections', label: 'Collections', keys: 'G C' },
  { to: '/sources', label: 'Sources', keys: 'G S' },
] as const

const itemClass =
  'flex h-8 items-center gap-2.5 rounded-[10px] px-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-card/50 data-[status=active]:raised data-[status=active]:font-medium data-[status=active]:text-foreground'

export function AppSidebar() {
  const shell = useShell()
  const unread = useQuery(convexQuery(api.posts.unreadCount, {}))
  const unreadSaves = useQuery(convexQuery(api.saves.unreadCount, {}))
  const badge: Partial<Record<string, number | undefined>> = {
    '/': unread.data,
    '/later': unreadSaves.data,
  }
  const collections = useQuery(convexQuery(api.collections.list, {}))
  const navigate = useNavigate()
  const openId = useParams({ strict: false }).collectionId
  const [editingId, setEditingId] = React.useState<Id<'collections'> | null>(null)
  const [deleting, setDeleting] = React.useState<DeleteTarget | null>(null)

  return (
    <aside className="sticky top-0 hidden h-[calc(100dvh-16px)] w-60 shrink-0 flex-col gap-7 p-3 pt-4 md:flex">
      <div className="flex items-center justify-between px-1.5 pt-1">
        <Link to="/" className="flex items-center gap-2 rounded-lg">
          <LinklyMark />
          <span className="font-display text-[15px] font-semibold tracking-tight">Linkly</span>
        </Link>
        <Hint label="Search and jump" keys="mod+k">
          <button
            type="button"
            onClick={() => shell.open('command')}
            className="text-muted-foreground hover:text-foreground hover:bg-card grid size-8 place-items-center rounded-full transition-colors"
            aria-label="Search and jump"
          >
            <HugeiconsIcon icon={Search01Icon} size={16} strokeWidth={1.7} />
          </button>
        </Hint>
      </div>
      <nav className="flex flex-col gap-0.5" aria-label="Main">
        {NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === '/' }}
            className={itemClass}
          >
            {item.label}
            <UnreadBadge count={badge[item.to]} />
          </Link>
        ))}
      </nav>
      {collections.data && collections.data.length > 0 ? (
        <nav
          className="-mx-1.5 -my-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto overscroll-contain px-1.5 py-1"
          aria-label="Collections"
        >
          <p className="text-faint px-2.5 pb-1 text-xs font-medium">Collections</p>
          {collections.data.map((collection) => (
            <div key={collection._id} className="group/item relative">
              <Link
                to="/collections/$collectionId"
                params={{ collectionId: collection._id }}
                className={itemClass}
              >
                <CollectionName
                  id={collection._id}
                  name={collection.name}
                  editing={editingId === collection._id}
                  onEditingChange={(editing) => setEditingId(editing ? collection._id : null)}
                  onOpen={() =>
                    void navigate({
                      to: '/collections/$collectionId',
                      params: { collectionId: collection._id },
                    })
                  }
                  className="min-w-0 flex-1 leading-8"
                />
                <span className="text-faint ml-auto text-xs tabular-nums pointer-fine:group-hover/item:invisible pointer-fine:group-has-aria-expanded/item:invisible">
                  {collection.count}
                </span>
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
                className="absolute top-1/2 right-1 size-6 -translate-y-1/2 opacity-0 group-hover/item:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 pointer-coarse:hidden"
              />
            </div>
          ))}
        </nav>
      ) : null}
      <DeleteCollectionDialog
        target={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => {
          if (openId === deleting?.id) void navigate({ to: '/collections' })
        }}
      />
      <div className="mt-auto px-1 pb-1">
        <AccountMenu />
      </div>
    </aside>
  )
}

/** Ink pill with the number of things still unread; updates live from Convex. */
function UnreadBadge({ count }: { count: number | undefined }) {
  if (!count) return null
  return (
    <span
      aria-label={`${count} unread`}
      className="bg-foreground text-background ml-auto grid h-[18px] min-w-[18px] place-items-center rounded-full px-1.5 text-[11px] leading-none font-semibold tabular-nums"
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}
