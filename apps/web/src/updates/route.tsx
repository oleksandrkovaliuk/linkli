import * as React from 'react'
import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { HugeiconsIcon } from '@hugeicons/react'
import { shortAgo } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import { DialogTrigger } from '@linkly/ui/web/dialog'
import { Bookmark02Icon, Cancel01Icon, Clock01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { createMenuController, MenuTrigger } from '@linkly/ui/web/menu'
import { SegmentedControl, SegmentedControlItem } from '@linkly/ui/web/segmented-control'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { collectionsQuery } from '@/collections'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { headline } from '@/components/change-lines'
import { EmptyState } from '@/components/empty-state'
import { Hint } from '@/components/hint'
import { ItemMenu } from '@/components/item-menu'
import { RowAction, RowActions, RowHints } from '@/components/row-actions'
import { ItemRow } from '@/components/item-row'
import { Loading, SampleRows } from '@/components/loading'
import { ListEnd } from '@/components/list-end'
import { SiteLine } from '@/components/site-line'
import { RowList } from '@/components/row-list'
import { groupByDay } from '@/lib/day-groups'
import { useHotkeys } from '@/lib/hotkeys'
import { useListKeys } from '@/lib/list-keys'
import { useInfiniteScroll } from '@/lib/use-infinite-scroll'
import { useSaveLinkMutation } from '@/saves'
import { FolderNews, folderNewsQuery } from '@/shared'
import { DockAction, PageHeader, useDockSelection, useShell } from '@/shell'
import {
  useMarkAllPostsReadMutation,
  useSetPostsReadMutation,
  useSnoozePostsMutation,
} from './api/mutations'
import { BatchDialog } from './components/batch-dialog'
import { PagePile, PagePreview, PageThumbnail } from '@/components/preview'
import { createHoverCardController } from '@linkly/ui/web/hover-card'
import { isBatch, targetsOf, unreadOf, type Batch, type Entry, type Post } from './lib/batches'
import { pageTitle, shortTitle } from '@/lib/titles'
import { feedArgs, firstBatchQuery, firstFeedQuery, type FeedFilter } from './api/queries'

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
  loader: ({ context, deps }) => {
    void context.queryClient.prefetchQuery(firstFeedQuery(deps.filter, deps.collection))
    void context.queryClient.prefetchQuery(folderNewsQuery())
  },
  component: UpdatesPage,
})

/** They are new links, and in no folder of one's own. */
const canShowFolderNews = (filter: FeedFilter, collectionId?: Id<'collections'>) =>
  filter !== 'changed' && !collectionId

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
              From links followed in {collectionName ?? 'this folder'}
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
          <DialogTrigger controller={shell.addSource} render={<Button className="max-md:hidden" />}>
            Follow
          </DialogTrigger>
        </Hint>
      </PageHeader>
      <div className={deferredFilter !== filter ? 'opacity-60 transition-opacity' : undefined}>
        <Loading skeleton={<SampleRows />}>
          {canShowFolderNews(deferredFilter, collection) ? <FolderNews /> : null}
          <Feed filter={deferredFilter} collectionId={collection} />
        </Loading>
      </div>
    </>
  )
}

/** ms on a row before its posts are fetched, so that passing over one is not enough. */
const POINTED_AT = 60

function Feed({ filter, collectionId }: { filter: FeedFilter; collectionId?: Id<'collections'> }) {
  const {
    items: entries,
    done,
    end,
  } = useInfiniteScroll(api.posts.feed, feedArgs(filter, collectionId))
  const { data: folderNews } = useQuery(folderNewsQuery())
  const queryClient = useQueryClient()
  const shell = useShell()
  const [menu] = React.useState(() => createMenuController<Post>())
  const [batchMenu] = React.useState(() => createMenuController<Batch>())
  const [preview] = React.useState(() => createHoverCardController<Post>())
  const [openBatch, setOpenBatch] = React.useState<string | null>(null)
  const setReadMutation = useSetPostsReadMutation()
  const snoozeMutation = useSnoozePostsMutation()
  const saveMutation = useSaveLinkMutation()

  const openMenu = (entry: Entry) => {
    const anchor =
      document.querySelector<HTMLElement>(`#row-${entry._id} [data-snooze]`) ?? undefined
    if (isBatch(entry)) void batchMenu.open({ payload: entry, anchor })
    else void menu.open({ payload: entry, anchor })
  }
  const setRead = (items: Entry[], read: boolean) =>
    setReadMutation.mutate({ ...targetsOf(items), read })
  const toggleRead = (items: Entry[]) =>
    setRead(
      items,
      items.some((entry) => unreadOf(entry) > 0),
    )
  const snooze = (items: Entry[], until: number) =>
    snoozeMutation.mutate({ ...targetsOf(items), until })
  const saveLater = (post: Pick<Post, '_id' | 'url' | 'title'>, collectionId?: Id<'collections'>) =>
    saveMutation.mutate({ url: post.url, title: pageTitle(post), postId: post._id, collectionId })

  const list = useListKeys<Entry>(entries, {
    onOpen: (entry) => {
      if (isBatch(entry)) return setOpenBatch(entry._id)
      window.open(entry.url, '_blank', 'noreferrer')
      setRead([entry], true)
    },
    onToggleRead: toggleRead,
    onSave: (entry) => !isBatch(entry) && saveLater(entry),
    onSnooze: openMenu,
  })
  const { targets } = list

  // A batch's posts come only once someone is about to open it.
  const pointedAt = entries.find((entry) => entry._id === list.activeId)
  const prefetch = React.useEffectEvent(() => {
    if (pointedAt && isBatch(pointedAt)) void queryClient.prefetchQuery(firstBatchQuery(pointedAt))
  })
  React.useEffect(() => {
    const timer = setTimeout(prefetch, POINTED_AT)
    return () => clearTimeout(timer)
  }, [list.activeId])

  useDockSelection({
    count:
      list.selected.size > 0
        ? targets.reduce((sum, entry) => sum + (isBatch(entry) ? entry.count : 1), 0)
        : 0,
    onClear: list.clear,
    actions: (
      <>
        <DockAction
          shortcut="E"
          onClick={() => {
            setRead(targets, true)
            list.clear()
          }}
        >
          Mark read
        </DockAction>
        <DockAction
          shortcut="B"
          onClick={() => {
            snooze(targets, Date.now() + 86_400_000)
            list.clear()
          }}
        >
          Snooze a day
        </DockAction>
      </>
    ),
  })

  const isEmpty = entries.length === 0 && done
  if (isEmpty && canShowFolderNews(filter, collectionId) && folderNews?.length) return null
  if (isEmpty)
    return (
      <EmptyState
        title="All caught up"
        action={
          <DialogTrigger controller={shell.addSource} render={<Button variant="line" />}>
            Follow another site
          </DialogTrigger>
        }
      >
        Nothing new, so there’s nothing to check. Go do your thing.
      </EmptyState>
    )

  return (
    <>
      <RowHints>
        <RowList groups={groupByDay(entries, (entry) => entry.at)} list={list}>
          {(entry) => {
            const unread = unreadOf(entry)
            const { url } = isBatch(entry) ? entry.pages[0]! : entry
            const site = shortTitle(entry.source.title)
            return (
              <ItemRow
                id={entry._id}
                url={url}
                title={isBatch(entry) ? site : pageTitle(entry)}
                meta={
                  <SiteLine url={url} host={entry.source.host}>
                    {isBatch(entry)
                      ? ` · ${entry.count} posts`
                      : entry.change && ` · ${headline(entry.change)}`}
                  </SiteLine>
                }
                time={shortAgo(entry.at)}
                unread={unread > 0}
                active={list.activeId === entry._id}
                selected={list.selected.has(entry._id)}
                opensDialog={isBatch(entry)}
                thumbnail={
                  isBatch(entry) ? <PagePile pages={entry.pages} /> : <PageThumbnail page={entry} />
                }
                card={isBatch(entry) ? undefined : { controller: preview, payload: entry }}
                onActivate={() => list.setActiveId(entry._id)}
                onOpen={() => (isBatch(entry) ? setOpenBatch(entry._id) : setRead([entry], true))}
                onToggleSelect={() => list.toggle(entry._id)}
                onPaintSelect={() => list.paint(entry._id)}
                actions={
                  <RowActions>
                    <RowAction
                      icon={Tick02Icon}
                      label={unread > 0 ? 'Mark read' : 'Mark unread'}
                      keys="e"
                      onClick={() => toggleRead([entry])}
                    />
                    {isBatch(entry) ? null : (
                      <RowAction
                        icon={Bookmark02Icon}
                        label="Read later"
                        keys="s"
                        onClick={() => saveLater(entry)}
                      />
                    )}
                    <RowAction
                      icon={Clock01Icon}
                      label="Snooze"
                      keys="b"
                      data-snooze
                      render={
                        isBatch(entry) ? (
                          <MenuTrigger controller={batchMenu} payload={entry} />
                        ) : (
                          <MenuTrigger controller={menu} payload={entry} />
                        )
                      }
                    />
                  </RowActions>
                }
              />
            )
          }}
        </RowList>
      </RowHints>
      <ListEnd {...end} />
      <PagePreview controller={preview} />
      <BatchDialog
        batch={entries.filter(isBatch).find((batch) => batch._id === openBatch)}
        onClose={() => setOpenBatch(null)}
        onRead={(posts, read) => setReadMutation.mutate({ ids: posts.map((p) => p._id), read })}
        onReadAll={(batch) => setRead([batch], true)}
        onSave={(post) => saveLater(post)}
      />
      <ItemMenu
        controller={menu}
        onSave={saveLater}
        onSnooze={(post, until) => snooze([post], until)}
      />
      <ItemMenu controller={batchMenu} onSnooze={(batch, until) => snooze([batch], until)} />
    </>
  )
}
