import * as React from 'react'
import { SkeletonBox } from 'skullet/react'
import { hostOf } from '@linkly/shared'
import { cn } from '@linkly/ui/cn'
import {
  type createHoverCardController,
  HoverCard,
  HoverCardContent,
} from '@linkly/ui/web/hover-card'
import { usePreview, type Page } from '@/lib/previews'
import { pageTitle } from '@/lib/titles'
import { ChangeLines } from './change-lines'
import { Favicon } from './favicon'

type ImageState = 'loading' | 'shown' | 'failed'
const seen = new Set<string>()

/** Images fade in the first time only: coming back to a page finds them in place. */
function useImageState(src: string | undefined) {
  const [state, setState] = React.useState<ImageState>('loading')
  const set = (next: ImageState) => {
    if (src && next === 'shown') seen.add(src)
    setState(next)
  }
  return [state === 'loading' && src && seen.has(src) ? 'shown' : state, set] as const
}

/** Fills the place of an image that is still to come. */
function ImageSkeleton() {
  return <SkeletonBox width="100%" height="100%" radius="0" className="absolute inset-0" />
}

/** One card for a whole list; each link in it is a trigger with its page as payload. */
export function PagePreview({
  controller,
}: {
  controller: ReturnType<typeof createHoverCardController<Page>>
}) {
  // A site's pages look alike: until one has loaded, expect the shape of the one before.
  const [square, setSquare] = React.useState(false)

  return (
    <HoverCard controller={controller} delay={250} closeDelay={80}>
      {/* Lets the pointer through, so the card is never in the way of the next row. */}
      <HoverCardContent<Page>
        side="bottom"
        align="start"
        sideOffset={2}
        className="pointer-events-none"
      >
        {({ payload }) =>
          payload?.change ? (
            <div className="flex flex-col gap-2 p-3.5">
              <p className="line-clamp-2 text-sm font-semibold">{pageTitle(payload)}</p>
              <ChangeLines change={payload.change} />
            </div>
          ) : payload ? (
            <Card key={payload._id} page={payload} expectSquare={square} onShape={setSquare} />
          ) : null
        }
      </HoverCardContent>
    </HoverCard>
  )
}

function Card({
  page,
  expectSquare,
  onShape,
}: {
  page: Page
  expectSquare: boolean
  onShape: (square: boolean) => void
}) {
  const { data, isPending } = usePreview(page)
  const [image, setImage] = useImageState(data?.image)
  // Screen recordings are tall; share images are made for 1.91:1.
  const square = isPending ? expectSquare : !!data?.video
  React.useEffect(() => onShape(square), [onShape, square])
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const waiting = isPending || (!!data?.image && image === 'loading')

  return (
    <>
      {/* The same size with or without an image, so the card doesn't jump. */}
      <div
        className={cn(
          'bg-secondary relative grid place-items-center',
          square ? 'aspect-square' : 'aspect-[1.91]',
        )}
      >
        {waiting ? <ImageSkeleton /> : <Favicon url={page.url} />}
        {data?.image && image !== 'failed' ? (
          <img
            src={data.image}
            alt=""
            referrerPolicy="no-referrer"
            onLoad={() => setImage('shown')}
            onError={() => setImage('failed')}
            className={cn(
              'absolute inset-0 size-full object-cover transition-opacity duration-150',
              image !== 'shown' && 'opacity-0',
            )}
          />
        ) : null}
        {data?.video && !reducedMotion ? (
          <video
            src={data.video}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 size-full object-cover"
          />
        ) : null}
      </div>
      <div className="flex flex-col gap-1 p-3.5">
        <p className="line-clamp-2 text-sm font-semibold">{pageTitle(page)}</p>
        <p className="text-muted-foreground line-clamp-2 min-h-[2lh] text-[13px] leading-snug">
          {isPending ? (
            <SkeletonBox width="75%" height="0.6em" radius="999px" />
          ) : (
            (data?.description ?? hostOf(page.url))
          )}
        </p>
        {page.note ? (
          <p className="mt-1.5 line-clamp-4 border-t pt-2.5 text-[13px] leading-snug whitespace-pre-line">
            {page.note}
          </p>
        ) : null}
      </div>
    </>
  )
}

/** Rows that only fly by while scrolling don't have their page looked at. */
const SETTLE = 200

/** The page's image, small, at the start of a row. */
export function PageThumbnail({
  page,
  className,
  style,
}: {
  page: Page
  className?: string
  style?: React.CSSProperties
}) {
  const [settled, setSettled] = React.useState(false)
  React.useEffect(() => {
    const timer = setTimeout(() => setSettled(true), SETTLE)
    return () => clearTimeout(timer)
  }, [])
  const { data, isPending } = usePreview(page, settled)
  const [image, setImage] = useImageState(data?.image)
  const waiting = isPending || (!!data?.image && image === 'loading')

  return (
    <span
      style={style}
      className={cn(
        'bg-secondary ring-border relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[8px] ring-1',
        className,
      )}
    >
      {waiting ? <ImageSkeleton /> : null}
      {!isPending && (!data?.image || image === 'failed') ? <Favicon url={page.url} /> : null}
      {data?.image && image !== 'failed' ? (
        <img
          src={data.image}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setImage('shown')}
          onError={() => setImage('failed')}
          className={cn(
            'absolute inset-0 size-full object-cover transition-opacity duration-150',
            image !== 'shown' && 'opacity-0',
          )}
        />
      ) : null}
    </span>
  )
}

/** The newest pages of a batch or a folder as a small pile: the newest on top, the next two leaning out left and right. */
export function PagePile({ pages }: { pages: Page[] }) {
  return (
    <span className="relative block size-9 [--open:0] group-hover/select:[--open:0]! motion-safe:group-hover/row:[--open:1]">
      {pages
        .slice(0, 3)
        .map((page, i) => (
          <PageThumbnail
            key={page._id}
            page={page}
            className="ring-card absolute top-1/2 left-1/2 size-6 rounded-[6px] shadow-[0_0_0_2px_rgb(0_0_0/0.1),0_2px_4px_1px_rgb(0_0_0/0.12)] ring-[1.5px] transition-transform duration-350 ease-[cubic-bezier(0.34,1.45,0.5,1)]"
            style={{ transform: lean(page._id, PILE[i]!), transitionDelay: `${i * 25}ms` }}
          />
        ))
        .reverse()}
    </span>
  )
}

/** Where each card lies, and how much further it goes when the row is hovered and the pile opens. */
const PILE = [
  { x: 0, y: -2, turn: 0, open: { x: 0, y: -2.5, turn: 3 } },
  { x: -7, y: 2, turn: -14, open: { x: -3, y: 0.5, turn: -9 } },
  { x: 7, y: 2, turn: 14, open: { x: 3, y: 0.5, turn: 9 } },
]

/** Off its place by a little, always the same for the same page. */
function lean(id: string, { x, y, turn, open }: (typeof PILE)[number]) {
  let hash = 7
  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
  const off = (shift: number) => ((hash >>> shift) % 100) / 50 - 1
  const at = (rest: number, more: number, unit: string) =>
    `calc(${rest}${unit} + var(--open) * ${more}${unit})`
  return [
    'translate(-50%, -50%)',
    `translate(${at(x + off(3), open.x, 'px')}, ${at(y + off(9), open.y, 'px')})`,
    `rotate(${at(turn + off(15) * 5, open.turn, 'deg')})`,
  ].join(' ')
}
