import * as React from 'react'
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
import type { Batch, Post } from '../lib/batches'
import { PagePreview, PageThumbnail } from '@/components/preview'
import { pageTitle, shortTitle } from '@/lib/titles'

/** Everything a site brought in one day. Always mounted; opens when `batch` is set. */
export function BatchDialog({
  batch,
  onClose,
  onRead,
  onSave,
}: {
  batch: Batch | undefined
  onClose: () => void
  onRead: (posts: Post[], read: boolean) => void
  onSave: (post: Post) => void
}) {
  const list = React.useRef<HTMLUListElement>(null)
  // Keep the last batch on screen while the dialog fades out.
  const [shown, setShown] = React.useState(batch)
  if (batch && batch !== shown) setShown(batch)
  const unread = shown?.posts.filter((post) => !post.read_at) ?? []

  return (
    <Dialog open={batch !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        initialFocus={() => list.current}
        className="flex max-h-[min(80dvh,720px)] flex-col gap-0 px-0 pb-0 sm:max-w-[600px]"
      >
        {shown ? (
          <>
            <DialogHeader className="flex-row items-center gap-2.5 pr-14 pb-4 pl-5 sm:gap-3 sm:pl-6">
              <Favicon url={shown.posts[0]!.url} />
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate">{shortTitle(shown.source.title)}</DialogTitle>
                <DialogDescription className="truncate tabular-nums">
                  {shown.source.host} · {shown.posts.length} posts
                  {unread.length > 0 ? `, ${unread.length} new` : ''}
                </DialogDescription>
              </div>
              {unread.length > 0 ? (
                <Button variant="ghost" onClick={() => onRead(unread, true)}>
                  Mark all read
                </Button>
              ) : null}
            </DialogHeader>
            <BatchPosts ref={list} posts={shown.posts} onRead={onRead} onSave={onSave} />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

const POST_HEIGHT = 52

/** Only the posts in view are in the page: a batch can hold hundreds, too many to open at once. */
function BatchPosts({
  ref,
  posts,
  onRead,
  onSave,
}: {
  ref: React.RefObject<HTMLUListElement | null>
  posts: Post[]
  onRead: (posts: Post[], read: boolean) => void
  onSave: (post: Post) => void
}) {
  // The virtualizer is one object that changes inside, which the compiler would take for unchanged.
  'use no memo'
  const [preview] = React.useState(() => createHoverCardController<Post>())
  const rows = useVirtualizer({
    count: posts.length,
    getScrollElement: () => ref.current,
    estimateSize: () => POST_HEIGHT,
    getItemKey: (i) => posts[i]!._id,
    overscan: 6,
    paddingStart: 8,
    paddingEnd: 12,
    // A guess for the first paint, before the list is measured.
    initialRect: { width: 600, height: 640 },
  })

  return (
    <RowHints>
      <ul
        ref={ref}
        tabIndex={-1}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] outline-none"
      >
        <li aria-hidden="true" style={{ height: rows.getTotalSize() }} />
        {rows.getVirtualItems().map(({ index, key, start }) => {
          const post = posts[index]!
          return (
            <li
              key={key}
              aria-setsize={posts.length}
              aria-posinset={index + 1}
              style={{ top: start, height: POST_HEIGHT }}
              className={cn(
                'group/post hover:bg-tint-primary/8 focus-within:bg-tint-primary/8 absolute inset-x-3 flex items-center gap-2 rounded-[12px] pr-1.5 pl-2',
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
                  <RowAction
                    icon={Bookmark02Icon}
                    label="Read later"
                    onClick={() => onSave(post)}
                  />
                </RowActions>
              </div>
            </li>
          )
        })}
      </ul>
      <PagePreview controller={preview} />
    </RowHints>
  )
}
