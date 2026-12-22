import * as React from 'react'
import type { api } from '@linkly/backend/api'
import { shortAgo } from '@linkly/shared'
import {
  Clock01Icon,
  Delete02Icon,
  Tick02Icon,
  ViewIcon,
  ViewOffSlashIcon,
} from '@hugeicons/core-free-icons'
import type { FunctionReturnType } from 'convex/server'
import { createMenuController } from '@linkly/ui/web/menu'
import { createHoverCardController } from '@linkly/ui/web/hover-card'
import { PagePreview, PageThumbnail } from '@/components/preview'
import { SiteLine } from '@/components/site-line'
import type { Page } from '@/lib/previews'
import { pageTitle } from '@/lib/titles'
import { ItemMenu } from '@/components/item-menu'
import { ItemRow } from '@/components/item-row'
import { RowList } from '@/components/row-list'
import { RowAction, RowActions, RowHints } from '@/components/row-actions'
import { DockAction, useDockSelection } from '@/shell'
import { useListKeys } from '@/lib/list-keys'
import {
  useMoveSavesMutation,
  useRemoveSavesMutation,
  useSetSavesReadMutation,
  useSnoozeSavesMutation,
  useUnwatchSavesMutation,
  useWatchSavesMutation,
} from '../api/mutations'

type Save = FunctionReturnType<typeof api.saves.list>['page'][number]

function watchLabel(save: Save): string | null {
  if (!save.watch) return null
  if (save.watch.muted) return 'Watching, muted'
  return save.watch.newCount > 0 ? `${save.watch.newCount} new` : 'Watching'
}

/** `kept`: links in a collection are kept for reference, so they carry no unread state. */
export function SavesList({ saves, kept = false }: { saves: Save[]; kept?: boolean }) {
  const [menu] = React.useState(() => createMenuController<Save>())
  const [preview] = React.useState(() => createHoverCardController<Page>())
  const setReadMutation = useSetSavesReadMutation()
  const snoozeMutation = useSnoozeSavesMutation()
  const removeMutation = useRemoveSavesMutation()
  const moveMutation = useMoveSavesMutation()
  const watchMutation = useWatchSavesMutation()
  const unwatchMutation = useUnwatchSavesMutation()
  const toggleWatch = (save: Save) =>
    save.watch
      ? unwatchMutation.mutate({ ids: [save._id] })
      : watchMutation.mutate({ ids: [save._id] })

  const openMenu = (save: Save) => {
    const anchor = document.querySelector<HTMLElement>(`#row-${save._id} [data-snooze]`)
    void menu.open({ payload: save, anchor: anchor ?? undefined })
  }

  const list = useListKeys(saves, {
    onOpen: (save) => {
      window.open(save.url, '_blank', 'noreferrer')
      setReadMutation.mutate({ ids: [save._id], read: true })
    },
    onToggleRead: kept
      ? undefined
      : (items) =>
          setReadMutation.mutate({
            ids: items.map((s) => s._id),
            read: items.some((s) => !s.read_at),
          }),
    onSave: openMenu,
    onWatch: toggleWatch,
    onSnooze: openMenu,
    onRemove: (items) => removeMutation.mutate({ ids: items.map((s) => s._id) }),
  })

  useDockSelection({
    count: list.selected.size,
    onClear: list.clear,
    actions: (
      <>
        {kept ? null : (
          <DockAction
            shortcut="E"
            onClick={() => {
              setReadMutation.mutate({ ids: list.targets.map((s) => s._id), read: true })
              list.clear()
            }}
          >
            Mark read
          </DockAction>
        )}
        <DockAction
          shortcut="#"
          onClick={() => {
            removeMutation.mutate({ ids: list.targets.map((s) => s._id) })
            list.clear()
          }}
        >
          Remove
        </DockAction>
      </>
    ),
  })

  return (
    <>
      <RowHints>
        <RowList groups={[{ items: saves }]} list={list}>
          {(save) => (
            <ItemRow
              id={save._id}
              url={save.url}
              title={pageTitle(save)}
              thumbnail={<PageThumbnail page={save} />}
              card={{ controller: preview, payload: save }}
              meta={
                save.watch ? (
                  <SiteLine url={save.url} host={save.host}>
                    {' · '}
                    <span className={save.watch.newCount > 0 ? 'text-foreground' : undefined}>
                      {watchLabel(save)}
                    </span>
                  </SiteLine>
                ) : (
                  <SiteLine url={save.url} host={save.host} />
                )
              }
              time={shortAgo(save.created_at)}
              unread={!kept && !save.read_at}
              active={list.activeId === save._id}
              selected={list.selected.has(save._id)}
              onActivate={() => list.setActiveId(save._id)}
              onOpen={() => setReadMutation.mutate({ ids: [save._id], read: true })}
              onToggleSelect={() => list.toggle(save._id)}
              onPaintSelect={() => list.paint(save._id)}
              actions={
                <RowActions>
                  {kept ? null : (
                    <RowAction
                      icon={Tick02Icon}
                      label={save.read_at ? 'Mark unread' : 'Mark read'}
                      keys="e"
                      onClick={() =>
                        setReadMutation.mutate({ ids: [save._id], read: !save.read_at })
                      }
                    />
                  )}
                  <RowAction
                    icon={save.watch ? ViewOffSlashIcon : ViewIcon}
                    label={save.watch ? 'Stop watching' : 'Watch for updates'}
                    keys="w"
                    onClick={() => toggleWatch(save)}
                  />
                  <RowAction
                    icon={Clock01Icon}
                    label="Snooze or move"
                    keys="b"
                    data-snooze
                    onClick={() => openMenu(save)}
                  />
                  <RowAction
                    icon={Delete02Icon}
                    label="Remove"
                    keys="#"
                    onClick={() => removeMutation.mutate({ ids: [save._id] })}
                  />
                </RowActions>
              }
            />
          )}
        </RowList>
      </RowHints>
      <PagePreview controller={preview} />
      <ItemMenu
        controller={menu}
        saveLabel="Move to Read later"
        onSave={(save, collectionId) => moveMutation.mutate({ ids: [save._id], collectionId })}
        onSnooze={(save, until) => snoozeMutation.mutate({ ids: [save._id], until })}
        onRemove={(save) => removeMutation.mutate({ ids: [save._id] })}
      />
    </>
  )
}
