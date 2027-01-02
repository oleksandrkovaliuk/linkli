import { cn } from '@linkly/ui/cn'
import * as React from 'react'
import type { Doc } from '@linkly/backend/data-model'
import { ASKED_NOT_TO, followOf, timeAgo } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import { DialogTrigger } from '@linkly/ui/web/dialog'
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@linkly/ui/web/alert-dialog'
import {
  createHoverCardController,
  HoverCardTrigger,
  type HoverCardController,
} from '@linkly/ui/web/hover-card'
import { Switch } from '@linkly/ui/web/switch'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'
import { Loading, SampleRows } from '@/components/loading'
import { PagePreview, PageThumbnail } from '@/components/preview'
import { SiteLine } from '@/components/site-line'
import type { Page } from '@/lib/previews'
import { FollowedFolders, followedFoldersQuery } from '@/shared'
import { PageHeader, useShell } from '@/shell'
import { useRemoveSourceMutation, useSetSourceMutedMutation } from './api/mutations'
import { sourcesQuery } from './api/queries'
import { SiteMenu } from './components/site-menu'
import { groupBySite, type Site } from './sites'
import { FOLLOW_SHORT } from './follow-copy'

export const Route = createFileRoute('/_app/following')({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(sourcesQuery())
    void context.queryClient.prefetchQuery(followedFoldersQuery())
  },
  component: SourcesPage,
})

const dayMonth = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function status(sources: Doc<'sources'>[]) {
  const paused = sources.find((w) => w.paused_until)
  if (paused)
    return paused.paused_by === 'shared'
      ? 'Paused: Linkli is out of browser checks. That’s on us, it will carry on by itself'
      : `Paused until ${dayMonth.format(paused.paused_until)}: you’re out of browser checks this month`
  const failing = sources.find((w) => w.last_error)
  if (failing?.last_error === ASKED_NOT_TO) return ASKED_NOT_TO
  if (failing) return `Can’t reach it, retrying ${timeAgo(failing.next_check_at)}`
  const checked = Math.max(...sources.map((w) => w.last_checked_at ?? 0))
  return checked ? `Checked ${timeAgo(checked)}` : 'Checking…'
}

function SourcesPage() {
  const { data: sources } = useQuery(sourcesQuery())
  const shell = useShell()

  return (
    <>
      <PageHeader
        title="Following"
        count={sources && groupBySite(sources).length}
        description="You don’t have to check these anymore. Anything new shows up in Updates. Need a break from one? Turn it off, and it stays here."
      >
        <DialogTrigger controller={shell.addSource} render={<Button />}>
          Follow a site
        </DialogTrigger>
      </PageHeader>
      <Loading skeleton={<SampleRows className="h-16" />}>
        <FollowedFolders />
        <Sites />
      </Loading>
    </>
  )
}

function Sites() {
  const { data: sources } = useSuspenseQuery(sourcesQuery())
  const { data: folders } = useSuspenseQuery(followedFoldersQuery())
  const sites = React.useMemo(() => groupBySite(sources), [sources])
  const [preview] = React.useState(() => createHoverCardController<Page>())

  if (sites.length === 0 && folders.length > 0) return null
  if (sites.length === 0)
    return (
      <EmptyState title="Not following anything yet">
        Is there a site you keep checking for news? Follow it, and Stick will do it for you.
      </EmptyState>
    )
  return (
    <>
      <ul className="-mx-2 flex flex-col">
        {sites.map((site) => (
          <SiteRow key={site.url} site={site} preview={preview} />
        ))}
      </ul>
      <PagePreview controller={preview} />
    </>
  )
}

function SiteRow({ site, preview }: { site: Site; preview: HoverCardController<Page> }) {
  const { _id, preview: stored } = site.sources[0]!
  const page: Page = { _id, url: site.url, title: site.title, preview: stored }
  const mutedMutation = useSetSourceMutedMutation()
  const removeMutation = useRemoveSourceMutation()
  const [confirming, setConfirming] = React.useState(false)
  const ids = site.sources.map((w) => w._id)
  const follows = [...new Set(site.sources.map((s) => FOLLOW_SHORT[followOf(s.kind)]))].join(', ')
  const on = site.sources.some((w) => !w.muted)

  return (
    <li className="group/site hover:bg-secondary flex min-h-16 items-center gap-3 rounded-[16px] px-2.5 py-2">
      <HoverCardTrigger
        controller={preview}
        payload={page}
        href={site.url}
        target="_blank"
        rel="noreferrer"
        className="focus-visible:outline-ring flex min-w-0 flex-1 items-center gap-3 self-stretch rounded-md focus-visible:outline-2"
      >
        <PageThumbnail page={page} />
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate font-medium', !on && 'text-muted-foreground')}>
            {site.title}
          </span>
          <span className="text-faint block text-[13px]">
            <SiteLine url={site.url} host={site.host}>
              {' · '}
              {follows} · {status(site.sources)}
              {site.sources.some((w) => w.alert) && ' · Emails you at once'}
            </SiteLine>
          </span>
        </span>
      </HoverCardTrigger>
      <SiteMenu site={site} onUnfollow={() => setConfirming(true)} />
      <label className="text-muted-foreground flex cursor-pointer items-center gap-2.5 pl-1 text-[13px]">
        <span className="w-6 text-right">{on ? 'On' : 'Off'}</span>
        <Switch
          aria-label={`Show updates from ${site.title}`}
          checked={on}
          onCheckedChange={(checked) => mutedMutation.mutate({ ids, muted: !checked })}
        />
      </label>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unfollow {site.title}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its posts leave Updates. Links you saved from it stay in Read later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>Cancel</AlertDialogClose>
            <Button
              variant="danger"
              onClick={() => {
                setConfirming(false)
                removeMutation.mutate({ ids })
              }}
            >
              Unfollow
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}
