import * as React from 'react'
import { SkeletonBox } from 'skullet/react'
import { api } from '@linkly/backend/api'
import { Bookmark02Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Button } from '@linkly/ui/web/button'
import { cn } from '@linkly/ui/cn'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@linkly/ui/web/dialog'
import { createHoverCardController, HoverCardTrigger } from '@linkly/ui/web/hover-card'
import { Favicon } from '@/components/favicon'
import { RowAction, RowActions, RowHints } from '@/components/row-actions'
import { useInfiniteScroll } from '@/lib/use-infinite-scroll'
import type { Batch, BatchPost } from '../lib/batches'
import { PagePreview, PageThumbnail } from '@/components/preview'
import { pageTitle, shortTitle } from '@/lib/titles'

/** Everything a site brought in one day. Always mounted; opens when `batch` is set. */
export function BatchDialog({
  batch,
  onClose,
  onReadAll,
  ...actions
}: {
  batch: Batch | undefined
  onClose: () => void
  onReadAll: (batch: Batch) => void
} & PostActions) {
  const list = React.useRef<HTMLUListElement>(null)
  // Keep the last batch on screen while the dialog fades out.
  const [shown, setShown] = React.useState(batch)
  if (batch && batch !== shown) setShown(batch)

  return (
    <Dialog open={batch !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        initialFocus={() => list.current}
        className="flex max-h-[min(80dvh,720px)] flex-col gap-0 px-0 pb-0 sm:max-w-[600px]"
      >
        {shown ? (
          <>
            <DialogHeader className="flex-row items-center gap-2.5 pr-14 pb-4 pl-5 sm:gap-3 sm:pl-6">
              <Favicon url={shown.pages[0]!.url} />
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate">{shortTitle(shown.source.title)}</DialogTitle>
                <DialogDescription className="truncate tabular-nums">
                  {shown.source.host} · {shown.count} posts
                  {shown.unread > 0 ? `, ${shown.unread} new` : ''}
                </DialogDescription>
              </div>
              {shown.unread > 0 ? (
                <Button variant="ghost" onClick={() => onReadAll(shown)}>
                  Mark all read
                </Button>
              ) : null}
            </DialogHeader>
            <ul
              ref={list}
              tabIndex={-1}
              className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] outline-none"
            >
              {/* As tall as it will be, so the dialog opens at its size and stays there. */}
              <li
                aria-hidden="true"
                style={{ height: PADDING.top + shown.count * POST_HEIGHT + PADDING.bottom }}
              />
              <React.Suspense
                fallback={Array.from({ length: Math.min(shown.count, 12) }, (_, i) => (
                  <WaitingRow key={i} top={PADDING.top + i * POST_HEIGHT} />
                ))}
              >
                <BatchPosts key={shown._id} list={list} batch={shown} {...actions} />
              </React.Suspense>
            </ul>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

const POST_HEIGHT = 52
const PADDING = { top: 8, bottom: 12 }
const rowClass = 'absolute inset-x-3 flex items-center gap-2 rounded-[12px] pr-1.5 pl-2'

type PostActions = {
  onRead: (posts: BatchPost[], read: boolean) => void
  onSave: (post: BatchPost) => void
}

function WaitingRow({ top }: { top: number }) {
  return (
    <li aria-hidden="true" style={{ top, height: POST_HEIGHT }} className={cn(rowClass, 'gap-3')}>
      <SkeletonBox width={36} height={36} radius="8px" />
      <SkeletonBox width="40%" height={10} radius="999px" />
    </li>
  )
}

/** Only the posts in view are in the page: a batch can hold hundreds, too many to open at once. */
function BatchPosts({
  list,
  batch,
  onRead,
  onSave,
}: { list: React.RefObject<HTMLUListElement | null>; batch: Batch } & PostActions) {
  // The virtualizer is one object that changes inside, which the compiler would take for unchanged.
  'use no memo'
  const [preview] = React.useState(() => createHoverCardController<BatchPost>())
  const {
    items: posts,
    done,
    loadMore,
  } = useInfiniteScroll(api.posts.inBatch, {
    batch: batch.batch,
  })
  const rows = useVirtualizer({
    // Those still to come have their places, too.
    count: done ? posts.length : Math.max(batch.count, posts.length),
    getScrollElement: () => list.current,
    estimateSize: () => POST_HEIGHT,
    getItemKey: (i) => posts[i]?._id ?? i,
    overscan: 6,
    paddingStart: PADDING.top,
    paddingEnd: PADDING.bottom,
    // A guess for the first paint, before the list is measured.
    initialRect: { width: 600, height: 640 },
  })

  const shown = rows.getVirtualItems()
  const near = (shown.at(-1)?.index ?? 0) + 10 >= posts.length
  React.useEffect(() => {
    if (near) loadMore()
  }, [near, loadMore])

  return (
    <RowHints>
      {shown.map(({ index, key, start }) => {
        const post = posts[index]
        if (!post) return <WaitingRow key={key} top={start} />
        return (
          <li
            key={key}
            aria-setsize={batch.count}
            aria-posinset={index + 1}
            style={{ top: start, height: POST_HEIGHT }}
            className={cn(
              'group/post hover:bg-tint-primary/8 focus-within:bg-tint-primary/8',
              rowClass,
              !post.read_at && 'tab-marker',
            )}
          >
            <HoverCardTrigger
              controller={preview}
              payload={post}
              href={post.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => onRead([post], true)}
              className={cn(
                'flex min-w-0 flex-1 items-center gap-3 self-stretch rounded-md text-[15px]',
                post.read_at ? 'text-muted-foreground' : 'font-semibold',
              )}
            >
              <PageThumbnail page={post} />
              <span className="truncate">{pageTitle(post)}</span>
            </HoverCardTrigger>
            <div className="pointer-fine:opacity-0 pointer-fine:group-focus-within/post:opacity-100 pointer-fine:group-hover/post:opacity-100">
              <RowActions>
                <RowAction
                  icon={Tick02Icon}
                  label={post.read_at ? 'Mark unread' : 'Mark read'}
                  onClick={() => onRead([post], !post.read_at)}
                />
                <RowAction icon={Bookmark02Icon} label="Read later" onClick={() => onSave(post)} />
              </RowActions>
            </div>
          </li>
        )
      })}
      <PagePreview controller={preview} />
    </RowHints>
  )
}
