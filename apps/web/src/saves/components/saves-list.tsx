import * as React from 'react'
import type { api } from '@linkly/backend/api'
import { LIMITS, shortAgo, type Follow } from '@linkly/shared'
import {
  Clock01Icon,
  Delete02Icon,
  Note01Icon,
  RssIcon,
  Tick02Icon,
} from '@hugeicons/core-free-icons'
import type { FunctionReturnType } from 'convex/server'
import { createDialogController } from '@linkly/ui/web/dialog'
import { createMenuController, MenuTrigger } from '@linkly/ui/web/menu'
import { createHoverCardController } from '@linkly/ui/web/hover-card'
import { PagePreview, PageThumbnail } from '@/components/preview'
import { SiteLine } from '@/components/site-line'
import type { Page } from '@/lib/previews'
import { pageTitle } from '@/lib/titles'
import { WordsDialog } from '@/components/words-dialog'
import { ItemMenu } from '@/components/item-menu'
import { ItemRow } from '@/components/item-row'
import { RowList } from '@/components/row-list'
import { RowAction, RowActions, RowHints } from '@/components/row-actions'
import { followLabel } from '@/sources'
import { DockAction, useDockSelection } from '@/shell'
import { useListKeys } from '@/lib/list-keys'
import {
  useMoveSavesMutation,
  useRemoveSavesMutation,
  useSetNoteMutation,
  useSetSavesReadMutation,
  useSnoozeSavesMutation,
  useFollowSavesMutation,
  useUnfollowSavesMutation,
} from '../api/mutations'
import { FollowMenu } from './follow-menu'

type Save = FunctionReturnType<typeof api.saves.list>['page'][number]

const NOT_FOLLOWED: Record<NonNullable<Save['follow_failed']>, string> = {
  full: `Not followed: you’re at ${LIMITS.following} of ${LIMITS.following}`,
  closed: 'Not followed: Linkli can’t open it',
  'no-posts': 'Not followed: no feed or sitemap',
}

/** What the link follows, and why not when that was asked for. New posts name their site themselves. */
function followStatus({ watch, follow_failed: failed }: Save): string | null {
  if (!watch) return failed ? NOT_FOLLOWED[failed] : null
  const what = followLabel(watch.follow, watch.url)
  if (watch.muted) return `${what}, off`
  // It still follows what it did before.
  if (failed) return `${what} · Couldn’t change it`
  return watch.newCount > 0 ? `${what} · ${watch.newCount} unread` : what
}

/** `kept`: links in a collection are kept for reference, so they carry no unread state. */
export function SavesList({ saves, kept = false }: { saves: Save[]; kept?: boolean }) {
  const [menu] = React.useState(() => createMenuController<Save>())
  const [preview] = React.useState(() => createHoverCardController<Page>())
  const setReadMutation = useSetSavesReadMutation()
  const snoozeMutation = useSnoozeSavesMutation()
  const removeMutation = useRemoveSavesMutation()
  const moveMutation = useMoveSavesMutation()
  const followMutation = useFollowSavesMutation()
  const unfollowMutation = useUnfollowSavesMutation()
  const noteMutation = useSetNoteMutation()
  const [noting, setNoting] = React.useState<Save | null>(null)
  const [noteDialog] = React.useState(() => createDialogController())
  const [followMenu] = React.useState(() => createMenuController())
  const [choosingId, setChoosingId] = React.useState<string | null>(null)

  /** The first time we pick; after that there is something to change. */
  function onFollow(save: Save) {
    if (!save.watch && !save.follow_failed) return followMutation.mutate({ ids: [save._id] })
    setChoosingId(save._id)
    const anchor = document.querySelector<HTMLElement>(`#row-${save._id} [data-follow]`)
    void followMenu.open({ anchor: anchor ?? undefined })
  }

  function onNote(save: Save, event?: React.MouseEvent) {
    setNoting(save)
    void noteDialog.open({ event: event?.nativeEvent })
  }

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
    onFollow,
    onNote: (save) => onNote(save),
    onSnooze: openMenu,
    onRemove: (items) => removeMutation.mutate({ ids: items.map((s) => s._id) }),
  })

  const onlySelected = list.selected.size === 1 ? list.targets[0] : undefined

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
        {onlySelected ? (
          <DockAction shortcut="N" onClick={(event) => onNote(onlySelected, event)}>
            Note
          </DockAction>
        ) : null}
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
                <SiteLine url={save.url} host={save.watch?.follow === 'posts' ? '' : save.host}>
                  {followStatus(save) ? (
                    <>
                      {save.watch?.follow === 'posts' ? null : ' · '}
                      <span className={save.watch?.newCount ? 'text-foreground' : undefined}>
                        {followStatus(save)}
                      </span>
                    </>
                  ) : null}
                  {save.note ? ` · ${save.note}` : null}
                </SiteLine>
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
                    icon={RssIcon}
                    label={save.watch ? 'Change what you follow' : 'Follow'}
                    keys="w"
                    data-follow
                    onClick={() => onFollow(save)}
                  />
                  <RowAction
                    icon={Note01Icon}
                    label={save.note ? 'Edit note' : 'Add a note'}
                    keys="n"
                    onClick={(event) => onNote(save, event)}
                  />
                  <RowAction
                    icon={Clock01Icon}
                    label="Snooze or move"
                    keys="b"
                    data-snooze
                    render={<MenuTrigger controller={menu} payload={save} />}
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
      <WordsDialog
        controller={noteDialog}
        title={noting?.note ? 'Edit note' : 'Add a note'}
        subject={noting ? pageTitle(noting) : ''}
        label="Note"
        words={noting?.note}
        placeholder="Why you saved it, or what to look at"
        onSave={(note) => noting && noteMutation.mutate({ id: noting._id, note })}
      />
      <FollowMenu
        controller={followMenu}
        save={saves.find((save) => save._id === choosingId)}
        onFollow={(save, want: Follow) => followMutation.mutate({ ids: [save._id], want })}
        onUnfollow={(save) => unfollowMutation.mutate({ ids: [save._id] })}
      />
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
