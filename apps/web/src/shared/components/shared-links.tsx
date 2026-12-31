import * as React from 'react'
import type { Id } from '@linkly/backend/data-model'
import { shortAgo, type SharedLink } from '@linkly/shared'
import { createHoverCardController } from '@linkly/ui/web/hover-card'
import { ItemRow } from '@/components/item-row'
import { PagePreview, PageThumbnail } from '@/components/preview'
import { RowList } from '@/components/row-list'
import { SiteLine } from '@/components/site-line'
import { useListKeys } from '@/lib/list-keys'
import type { Page } from '@/lib/previews'
import { pageTitle } from '@/lib/titles'

/** Always fresh: a visitor can't have us look at a page, so what came with the link is all there is. */
const asPage = ({ preview, ...link }: SharedLink): Page => ({
  ...link,
  _id: link._id as Id<'saves'>,
  preview: { ...preview, fetched_at: Infinity },
})

export function SharedLinks({ links }: { links: SharedLink[] }) {
  const [preview] = React.useState(() => createHoverCardController<Page>())
  const list = useListKeys(links, {
    onOpen: (link) => window.open(link.url, '_blank', 'noreferrer'),
  })
  return (
    <>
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
            unread={false}
            active={list.activeId === link._id}
            onActivate={() => list.setActiveId(link._id)}
          />
        )}
      </RowList>
      <PagePreview controller={preview} />
    </>
  )
}
