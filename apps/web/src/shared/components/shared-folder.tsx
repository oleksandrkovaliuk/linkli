import * as React from 'react'
import type { SharedFolder as Folder } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'
import { ListEnd } from '@/components/list-end'
import { useNearEnd } from '@/lib/use-near-end'
import { PageHeader } from '@/shell'
import { sharedFolderQuery } from '../api/queries'
import { copyWith } from '../lib/copy-with'
import { copyForAgents } from '../lib/links'
import { useVisitor } from '../lib/use-visitor'
import { FollowButton } from './follow-button'
import { followersLabel } from '../lib/followers'
import { SharedLinks } from './shared-links'
import { SharedMenu } from './shared-menu'

/** Someone's folder as anyone with the link sees it: laid out like one's own, but read-only. */
export function SharedFolder({ token }: { token: string }) {
  const query = useSuspenseInfiniteQuery(sharedFolderQuery(token))
  const { data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query
  const folder = data.pages[0]
  const visitor = useVisitor(token)
  const canLoad = hasNextPage && !isFetchingNextPage && !isFetchNextPageError
  const end = useNearEnd(canLoad ? () => void fetchNextPage() : undefined)
  const name = folder?.name
  React.useEffect(() => {
    if (!name) return
    document.title = `${name} · Linkli`
    return () => {
      document.title = 'Linkli'
    }
  }, [name])
  // It may stop being shared while someone is looking.
  if (!folder) throw notFound()
  const links = data.pages.flatMap((page) => page?.links ?? [])

  return (
    <>
      <PageHeader title={folder.name} description={folder.description}>
        <FollowButton visitor={visitor} />
        <Button onClick={() => void copyWith(() => copyForAgents(token), 'Prompt copied')}>
          Copy for agents
        </Button>
        <SharedMenu token={token} pages={folder.pages} />
      </PageHeader>
      <Byline folder={folder} />
      {links.length === 0 ? (
        <EmptyState title="Empty for now">Links show up here as they are added.</EmptyState>
      ) : (
        <SharedLinks links={links} newSince={visitor.newSince} onSave={visitor.save} />
      )}
      <ListEnd
        ref={end}
        loading={isFetchingNextPage}
        onRetry={isFetchNextPageError ? () => void fetchNextPage() : undefined}
      />
    </>
  )
}

function Byline({ folder: { owner, total, followers } }: { folder: Folder }) {
  return (
    <p className="text-faint -mt-5 mb-6 flex items-center gap-1.5 text-[13px]">
      {owner?.image ? (
        <img
          src={owner.image}
          alt=""
          referrerPolicy="no-referrer"
          className="size-5 rounded-full"
        />
      ) : null}
      {owner ? `Shared by ${owner.name}` : 'Shared folder'} ·{' '}
      {total === 1 ? '1 link' : `${total} links`}
      {followers > 0 ? ` · ${followersLabel(followers)}` : null}
    </p>
  )
}
