import * as React from 'react'
import type { SharedFolder as Folder } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'
import { SampleRows } from '@/components/loading'
import { ListEnd } from '@/components/list-end'
import { useNearEnd } from '@/lib/use-near-end'
import { PageHeader } from '@/shell'
import { sharedFolderQuery } from '../api/queries'
import { useVisitor } from '../lib/use-visitor'
import { AgentsButton } from './agents-button'
import { FollowButton } from './follow-button'
import { followersLabel, ownerLabel } from '../lib/labels'
import { SharedLinks } from './shared-links'
import { SharedMenu } from './shared-menu'

/** Someone's folder as anyone with the link sees it: laid out like one's own, but read-only. */
export function SharedFolder({ token }: { token: string }) {
  const query = useSuspenseInfiniteQuery(sharedFolderQuery(token))
  const { data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query
  const folder = data.pages[0]
  const visitor = useVisitor(token, folder?.links[0]?.saved_at)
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
  // A link added between two pages pushes the last one of the first onto the second.
  const links = [
    ...new Map(
      data.pages.flatMap((page) => page?.links ?? []).map((link) => [link._id, link]),
    ).values(),
  ]

  return (
    <>
      <PageHeader title={folder.name} description={folder.description}>
        <FollowButton visitor={visitor} />
        <AgentsButton token={token} />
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

const bylineClass = 'text-faint -mt-5 mb-6 flex items-center gap-1.5 text-[13px]'

/** Stands in for the folder while it loads, laid out the same. */
export function SampleFolder() {
  return (
    <>
      <PageHeader title="A shared folder">
        <Button variant="outline">Unfollow</Button>
        <span data-perched>
          <Button>Copy for agents</Button>
        </span>
        <Button variant="ghost" size="icon" skullet-block="" />
      </PageHeader>
      <p className={bylineClass}>
        <span skullet-block="" className="size-5 rounded-full" />
        Shared by someone · 12 links
      </p>
      <SampleRows />
    </>
  )
}

function Byline({ folder: { owner, total, followers } }: { folder: Folder }) {
  return (
    <p className={bylineClass}>
      {owner?.image ? (
        <img
          src={owner.image}
          alt=""
          referrerPolicy="no-referrer"
          className="size-5 rounded-full"
        />
      ) : null}
      {ownerLabel(owner)} · {total === 1 ? '1 link' : `${total} links`}
      {followers > 0 ? ` · ${followersLabel(followers)}` : null}
    </p>
  )
}
