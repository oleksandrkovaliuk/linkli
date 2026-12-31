import * as React from 'react'
import { Bookmark02Icon } from '@hugeicons/core-free-icons'
import { shortAgo, type SharedLink } from '@linkly/shared'
import { createHoverCardController } from '@linkly/ui/web/hover-card'
import { ItemRow } from '@/components/item-row'
import { PagePreview, PageThumbnail } from '@/components/preview'
import { RowAction, RowActions, RowHints } from '@/components/row-actions'
import { RowList } from '@/components/row-list'
import { SiteLine } from '@/components/site-line'
import { useListKeys } from '@/lib/list-keys'
import type { Page } from '@/lib/previews'
import { pageTitle } from '@/lib/titles'
import { asPage } from '../lib/as-page'

export function SharedLinks({
  links,
  newSince,
  onSave,
}: {
  links: SharedLink[]
  newSince: number | null
  /** Missing for the owner, who has them already, and until we know who is looking. */
  onSave?: (link: { url: string; title: string }) => void
}) {
  const save = onSave && (({ url, title }: SharedLink) => onSave({ url, title }))
  const [preview] = React.useState(() => createHoverCardController<Page>())
  const list = useListKeys(links, {
    onOpen: (link) => window.open(link.url, '_blank', 'noreferrer'),
    onSave: save,
  })
  return (
    <>
      <RowHints>
        <RowList groups={[{ items: links }]} list={list}>
          {(link) => (
            <ItemRow
              id={link._id}
              url={link.url}
              title={pageTitle(link)}
              thumbnail={<PageThumbnail page={asPage(link)} />}
              card={{ controller: preview, payload: asPage(link) }}
              meta={
                <SiteLine url={link.url} host={link.host}>
                  {link.note ? ` · ${link.note}` : null}
                </SiteLine>
              }
              time={shortAgo(link.saved_at)}
              unread={newSince !== null && link.saved_at > newSince}
              active={list.activeId === link._id}
              onActivate={() => list.setActiveId(link._id)}
              hasTouchActions={!!save}
              actions={
                save && (
                  <RowActions>
                    <RowAction
                      icon={Bookmark02Icon}
                      label="Read later"
                      keys="s"
                      onClick={() => save(link)}
                    />
                  </RowActions>
                )
              }
            />
          )}
        </RowList>
      </RowHints>
      <PagePreview controller={preview} />
    </>
  )
}
