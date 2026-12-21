import * as React from 'react'
import type { Doc, Id } from '@linkly/backend/data-model'
import { HugeiconsIcon } from '@hugeicons/react'
import { shortAgo } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import { Bookmark02Icon, Cancel01Icon, Clock01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { createMenuController } from '@linkly/ui/web/menu'
import { SegmentedControl, SegmentedControlItem } from '@linkly/ui/web/segmented-control'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { collectionsQuery } from '@/collections'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'
import { Hint } from '@/components/hint'
import { ItemMenu } from '@/components/item-menu'
import { RowAction, RowActions, RowHints } from '@/components/row-actions'
import { DayHeading, ItemRow } from '@/components/item-row'
import { groupByDay } from '@/lib/day-groups'
import { useHotkeys } from '@/lib/hotkeys'
import { useListKeys } from '@/lib/list-keys'
import { useSaveLinkMutation } from '@/saves'
import { DockAction, PageHeader, useDockSelection, useShell } from '@/shell'
import {
  useMarkAllPostsReadMutation,
  useSetPostsReadMutation,
  useSnoozePostsMutation,
} from './api/mutations'
import { feedQuery, type FeedFilter } from './api/queries'

function shortTitle(title: string): string {
  return title.split(/\s[—–|·-]\s/)[0] ?? title
}

type Post = Doc<'posts'> & { at: number; source: { title: string; host: string } }

const FILTERS: Array<{ value: FeedFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'changed', label: 'Changed' },
]

type UpdatesSearch = { filter?: FeedFilter; collection?: Id<'collections'> }

export const Route = createFileRoute('/_app/')({
  validateSearch: (search): UpdatesSearch => ({
    ...(search.filter === 'new' || search.filter === 'changed' ? { filter: search.filter } : {}),
    ...(typeof search.collection === 'string'
      ? { collection: search.collection as Id<'collections'> }
      : {}),
  }),
  loaderDeps: ({ search }) => ({ filter: search.filter ?? 'all', collection: search.collection }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(feedQuery(deps.filter, deps.collection)),
  component: UpdatesPage,
})

function UpdatesPage() {
  const { filter = 'all', collection } = Route.useSearch()
  const navigate = useNavigate({ from: '/' })
  const shell = useShell()
  const collections = useQuery(collectionsQuery())
  const collectionName = collections.data?.find((c) => c._id === collection)?.name
  const deferredFilter = React.useDeferredValue(filter)
  const markAllMutation = useMarkAllPostsReadMutation()
  useHotkeys({ 'shift+a': () => markAllMutation.mutate({ collectionId: collection }) })

  return (
    <>
      <PageHeader
        title="Updates"
        description={
          collection ? (
            <span className="inline-flex items-center gap-1">
              From links watched in {collectionName ?? 'this collection'}
              <button
                type="button"
                aria-label="Show all updates"
                onClick={() =>
                  void navigate({ search: (prev) => ({ ...prev, collection: undefined }) })
                }
                className="text-muted-foreground hover:text-foreground hover:bg-secondary grid size-6 place-items-center rounded-full transition-colors"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.8} />
              </button>
            </span>
          ) : undefined
        }
      >
        <SegmentedControl
          aria-label="Filter"
          value={filter}
          onValueChange={(value) =>
            value &&
            void navigate({
              search: (prev) => ({
                ...prev,
                filter: value === 'all' ? undefined : (value as FeedFilter),
              }),
            })
          }
        >
          {FILTERS.map((f) => (
            <SegmentedControlItem key={f.value} value={f.value}>
              {f.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <Hint label="Mark all read" keys="shift+a">
          <Button
            variant="ghost"
            onClick={() => markAllMutation.mutate({ collectionId: collection })}
          >
            Mark all read
          </Button>
        </Hint>
        <Hint label="Follow a site" keys="c">
          <Button className="max-md:hidden" onClick={() => shell.open('add-source')}>
            Follow
          </Button>
        </Hint>
      </PageHeader>
      <div className={deferredFilter !== filter ? 'opacity-60 transition-opacity' : undefined}>
        <Feed filter={deferredFilter} collectionId={collection} />
      </div>
    </>
  )
}

function Feed({ filter, collectionId }: { filter: FeedFilter; collectionId?: Id<'collections'> }) {
  const { data } = useSuspenseQuery(feedQuery(filter, collectionId))
  const posts = data as Post[]
  const shell = useShell()
  const [menu] = React.useState(() => createMenuController<Post>())
  const setReadMutation = useSetPostsReadMutation()
  const snoozeMutation = useSnoozePostsMutation()
  const saveMutation = useSaveLinkMutation()

  const openMenu = (post: Post) => {
    const anchor = document.querySelector<HTMLElement>(`#row-${post._id} [data-snooze]`)
    void menu.open({ payload: post, anchor: anchor ?? undefined })
  }
  const saveLater = (post: Post) =>
    saveMutation.mutate({
      url: post.url,
      title: post.title,
      postId: post._id,
      collectionId: undefined,
    })

  const list = useListKeys(posts, {
    onOpen: (post) => {
      window.open(post.url, '_blank', 'noreferrer')
      setReadMutation.mutate({ ids: [post._id], read: true })
    },
    onToggleRead: (items) =>
      setReadMutation.mutate({ ids: items.map((p) => p._id), read: items.some((p) => !p.read_at) }),
    onSave: saveLater,
    onSnooze: openMenu,
  })

  useDockSelection({
    count: list.selected.size,
    onClear: list.clear,
    actions: (
      <>
        <DockAction
          shortcut="E"
          onClick={() => {
            setReadMutation.mutate({ ids: list.targets.map((p) => p._id), read: true })
            list.clear()
          }}
        >
          Mark read
        </DockAction>
        <DockAction
          shortcut="B"
          onClick={() => {
            snoozeMutation.mutate({
              ids: list.targets.map((p) => p._id),
              until: Date.now() + 86_400_000,
            })
            list.clear()
          }}
        >
          Snooze a day
        </DockAction>
      </>
    ),
  })

  if (posts.length === 0)
    return (
      <EmptyState title="All caught up">
        Nothing new from your sources.{' '}
        <button
          type="button"
          className="text-foreground underline underline-offset-4"
          onClick={() => shell.open('add-source')}
        >
          Follow another site
        </button>
      </EmptyState>
    )

  return (
    <>
      <RowHints>
        <ul className="-mx-2 flex flex-col" onPointerLeave={() => list.setActiveId(null)}>
          {groupByDay(posts, (post) => post.at).map((group) => (
            <React.Fragment key={group.label}>
              <DayHeading label={group.label} />
              {group.items.map((post) => (
                <ItemRow
                  key={post._id}
                  id={post._id}
                  url={post.url}
                  title={post.title}
                  meta={`${shortTitle(post.source.title)}${post.kind === 'changed' ? ' · Updated' : ''}`}
                  time={shortAgo(post.at)}
                  unread={!post.read_at}
                  active={list.activeId === post._id}
                  selected={list.selected.has(post._id)}
                  onActivate={() => list.setActiveId(post._id)}
                  onOpen={() => setReadMutation.mutate({ ids: [post._id], read: true })}
                  onToggleSelect={() => list.toggle(post._id)}
                  actions={
                    <RowActions>
                      <RowAction
                        icon={Tick02Icon}
                        label={post.read_at ? 'Mark unread' : 'Mark read'}
                        keys="e"
                        onClick={() =>
                          setReadMutation.mutate({ ids: [post._id], read: !post.read_at })
                        }
                      />
                      <RowAction
                        icon={Bookmark02Icon}
                        label="Read later"
                        keys="s"
                        onClick={() => saveLater(post)}
                      />
                      <RowAction
                        icon={Clock01Icon}
                        label="Snooze"
                        keys="b"
                        data-snooze
                        onClick={() => openMenu(post)}
                      />
                    </RowActions>
                  }
                />
              ))}
            </React.Fragment>
          ))}
        </ul>
      </RowHints>
      <ItemMenu
        controller={menu}
        onSave={(post, collectionId) =>
          saveMutation.mutate({ url: post.url, title: post.title, postId: post._id, collectionId })
        }
        onSnooze={(post, until) => snoozeMutation.mutate({ ids: [post._id], until })}
      />
    </>
  )
}
