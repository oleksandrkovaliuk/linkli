import * as React from 'react'
import {
  Toast as ToastPrimitive,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  toast,
} from '@ui-sdk/react/toast'
import type { ToastData, ToastType } from '@ui-sdk/react/toast'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Alert02Icon,
  Cancel01Icon,
  CancelCircleIcon,
  InformationCircleIcon,
} from '@hugeicons/core-free-icons'
import { cn } from '../cn'
import { buttonVariants } from './button'
import { Spinner } from './spinner'

type ToastExtras = {
  media?: React.ReactNode
}

function extrasOf(item: ToastData<React.ReactNode>): ToastExtras {
  return typeof item.data === 'object' && item.data !== null ? item.data : {}
}

function DrawnCheck() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5">
      <circle cx="10" cy="10" r="10" className="fill-background/15" />
      <path
        d="M6 10.4l2.6 2.6L14 7.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="[stroke-dasharray:1] [stroke-dashoffset:1] animate-[toast-check_320ms_cubic-bezier(.23,1,.32,1)_140ms_forwards] motion-reduce:[stroke-dashoffset:0] motion-reduce:animate-none"
      />
    </svg>
  )
}

const TYPE_ICON = {
  success: <DrawnCheck />,
  info: <HugeiconsIcon icon={InformationCircleIcon} className="size-4.5 opacity-70" />,
  warning: <HugeiconsIcon icon={Alert02Icon} className="size-4.5" />,
  error: <HugeiconsIcon icon={CancelCircleIcon} className="size-4.5" />,
  loading: <Spinner className="size-4.5 opacity-70" />,
  default: null,
} satisfies Record<ToastType, React.ReactNode>

const STACK_GAP = 10

/**
 * Toasts pause while hovered. One that appears under a resting pointer (say, where the selection
 * dock was) would then never leave, so the region ignores the pointer until it next moves.
 */
function ignorePointerUntilItMoves(region: HTMLElement | null) {
  if (!region || !matchMedia('(hover: hover)').matches) return
  region.style.pointerEvents = 'none'
  const arm = () => {
    region.style.pointerEvents = ''
  }
  window.addEventListener('pointermove', arm, { once: true })
}

function Toaster() {
  return (
    <ToastRegion
      side="bottom"
      align="center"
      maxVisible={3}
      aria-label="Notifications"
      data-slot="toaster"
      data-toaster=""
      className={cn(
        'group/toaster fixed z-50 block inset-auto m-0 overflow-visible border-0 bg-transparent p-0',
        'w-[min(420px,calc(100vw-32px))] h-(--toast-front-height)',
        'data-expanded:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*8px)]',
        'bottom-6 left-1/2 -translate-x-1/2',
      )}
      style={{ '--toast-gap': `${STACK_GAP}px` } as React.CSSProperties}
    >
      {(item) => <ToastCard item={item} />}
    </ToastRegion>
  )
}

function ToastCard({ item }: { item: ToastData<React.ReactNode> }) {
  const { media } = extrasOf(item)
  const type = item.type ?? 'default'
  const lead = media ?? TYPE_ICON[type]
  const staysUntilDismissed = item.duration === Infinity && type !== 'loading'

  const body = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    ignorePointerUntilItMoves(body.current?.closest<HTMLElement>('[data-toaster]') ?? null)
  }, [])

  return (
    <ToastPrimitive
      className={cn(
        'group/toast absolute left-1/2 h-(--toast-height) w-max max-w-full -translate-x-1/2 select-none',
        'bg-foreground text-background rounded-full shadow-[0_1px_0_rgb(255_255_255/0.08)_inset,0_10px_30px_-10px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.25)]',
        'not-data-front:not-data-expanded:shadow-none',
        'z-[calc(100-var(--toast-index))] [scale:calc(1-var(--toast-index)*0.04)]',
        '[translate:var(--toast-swipe-x,0px)_calc(var(--y)+var(--toast-swipe-y,0px))]',
        'transition-[translate,scale,opacity] duration-400 ease-[ease]',
        'bottom-0 [--y:calc(var(--toast-index)*-1*var(--toast-gap))]',
        'not-data-front:not-data-expanded:h-(--toast-front-height) not-data-front:not-data-expanded:overflow-hidden',
        'data-expanded:scale-100',
        'data-expanded:[--y:calc(-1*(var(--toast-offset)+var(--toast-index)*var(--toast-gap)))]',
        'data-starting-style:transition-none data-swiping:transition-none',
        'data-starting-style:data-front:[--y:calc(100%+24px)]',
        'data-starting-style:not-data-front:opacity-0 data-ending-style:opacity-0',
        'data-ending-style:data-front:not-data-swipe-direction:[--y:100%]',
        'data-ending-style:not-data-front:not-data-expanded:not-data-swipe-direction:[--y:40%] data-ending-style:not-data-front:not-data-expanded:not-data-swipe-direction:duration-[500ms,500ms,200ms]',
        'data-ending-style:data-[swipe-direction=right]:animate-toast-swipe-right',
        'data-ending-style:data-[swipe-direction=left]:animate-toast-swipe-left',
        'data-ending-style:data-[swipe-direction=down]:animate-toast-swipe-down',
        'motion-reduce:transition-[opacity]',
      )}
    >
      <div
        ref={body}
        className={cn(
          'flex h-11 items-center gap-2.5 overflow-hidden rounded-full pr-1.5 pl-3 transition-opacity duration-200 has-[[data-slot=toast-action]:empty]:pr-4.5',
          'group-not-data-front/toast:group-not-data-expanded/toast:opacity-0',
        )}
      >
        {lead ? (
          <div data-slot="toast-media" className="flex shrink-0 items-center justify-center">
            {lead}
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col pr-3">
          <ToastTitle className="truncate text-sm font-medium [&_b]:font-semibold" />
          <ToastDescription className="sr-only" />
        </div>
        <ToastAction
          data-slot="toast-action"
          className={cn(
            buttonVariants({ size: 'sm' }),
            'face-[color-mix(in_oklch,var(--background)_16%,var(--foreground))] shrink-0 empty:hidden',
          )}
        />
      </div>
      {staysUntilDismissed && (
        <ToastClose
          aria-label="Dismiss notification"
          className={cn(
            'bg-popover border-border text-muted-foreground hover:text-foreground focus-visible:outline-ring absolute -top-2 -left-2 flex size-5.5 items-center justify-center rounded-full border transition duration-150 hit-area-2 focus-visible:outline-2 focus-visible:outline-offset-2',
            'pointer-fine:opacity-0 pointer-fine:group-hover/toast:opacity-100 pointer-fine:group-focus-within/toast:opacity-100',
          )}
        >
          <HugeiconsIcon icon={Cancel01Icon} className="size-3" />
        </ToastClose>
      )}
    </ToastPrimitive>
  )
}

export { Toaster, toast }
export type { ToastExtras }
