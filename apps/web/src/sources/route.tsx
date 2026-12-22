import { cn } from '@linkly/ui/cn'
import * as React from 'react'
import { Delete02Icon, RefreshIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Doc } from '@linkly/backend/data-model'
import { timeAgo } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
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
import { Hint } from '@/components/hint'
import { PageHeader, useShell } from '@/shell'
import {
  useCheckSourceMutation,
  useRemoveSourceMutation,
  useSetSourceMutedMutation,
} from './api/mutations'
import { sourcesQuery } from './api/queries'
import { WATCH_COPY, WATCH_ORDER } from './watch-copy'

export const Route = createFileRoute('/_app/sources')({
  loader: ({ context }) => void context.queryClient.prefetchQuery(sourcesQuery()),
  component: SourcesPage,
})

type Site = { url: string; title: string; host: string; watches: Doc<'sources'>[] }

/** One row per site: a site can be watched through its feed, its sitemap and its page. */
function groupBySite(sources: Doc<'sources'>[]): Site[] {
  const sites = new Map<string, Site>()
  for (const source of sources) {
    const site = sites.get(source.url) ?? {
      url: source.url,
      title: source.title,
      host: source.host,
      watches: [],
    }
    site.watches.push(source)
    sites.set(source.url, site)
  }
  for (const site of sites.values())
    site.watches.sort((a, b) => WATCH_ORDER.indexOf(a.kind) - WATCH_ORDER.indexOf(b.kind))
  return [...sites.values()]
}

function status(watches: Doc<'sources'>[]) {
  const failing = watches.find((w) => w.last_error)
  if (failing) return `Can’t reach it, retrying ${timeAgo(failing.next_check_at)}`
  const checked = Math.max(...watches.map((w) => w.last_checked_at ?? 0))
  return checked ? `Checked ${timeAgo(checked)}` : 'Checking…'
}

function SourcesPage() {
  const { data: sources } = useQuery(sourcesQuery())
  const shell = useShell()

  return (
    <>
      <PageHeader
        title="Sources"
        count={sources && groupBySite(sources).length}
        description="The blogs, authors and pages Linkly checks for you. Anything new shows up in Updates. Turn a site off to keep it here without hearing from it."
      >
        <Button onClick={() => shell.open('add-source')}>Follow a site</Button>
      </PageHeader>
      <Loading skeleton={<SampleRows className="h-16" />}>
        <Sites />
      </Loading>
    </>
  )
}

function Sites() {
  const { data: sources } = useSuspenseQuery(sourcesQuery())
  const sites = React.useMemo(() => groupBySite(sources), [sources])
  const [preview] = React.useState(() => createHoverCardController<Page>())

  if (sites.length === 0)
    return (
      <EmptyState title="No sources yet">
        Follow a blog or a page and Linkly checks it for you.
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
  const page: Page = { _id: site.watches[0]!._id, url: site.url, title: site.title }
  const mutedMutation = useSetSourceMutedMutation()
  const checkMutation = useCheckSourceMutation()
  const removeMutation = useRemoveSourceMutation()
  const [confirming, setConfirming] = React.useState(false)
  const ids = site.watches.map((w) => w._id)
  const on = site.watches.some((w) => !w.muted)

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
              {site.watches.map((w) => WATCH_COPY[w.kind].short).join(', ')} ·{' '}
              {status(site.watches)}
            </SiteLine>
          </span>
        </span>
      </HoverCardTrigger>
      <div className="flex items-center gap-1">
        <Hint label="Check now">
          <button
            type="button"
            aria-label={`Check ${site.title} now`}
            onClick={() => checkMutation.mutate({ ids })}
            className={cn(iconButton, 'hover:text-foreground hover:bg-card')}
          >
            <HugeiconsIcon icon={RefreshIcon} size={17} strokeWidth={1.7} />
          </button>
        </Hint>
        <Hint label="Unfollow">
          <button
            type="button"
            aria-label={`Unfollow ${site.title}`}
            onClick={() => setConfirming(true)}
            className={cn(iconButton, 'hover:text-destructive hover:bg-destructive/10')}
          >
            <HugeiconsIcon icon={Delete02Icon} size={17} strokeWidth={1.7} />
          </button>
        </Hint>
      </div>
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

const iconButton =
  'text-muted-foreground grid size-8 place-items-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
