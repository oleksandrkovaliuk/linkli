import { faviconOf } from '@linkly/shared'
import { cn } from '@linkly/ui/cn'

export function Favicon({
  url,
  selected = false,
  className,
}: {
  url: string
  selected?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-[10px]',
        selected ? 'bg-foreground' : 'bg-secondary group-data-active/row:bg-card',
        className,
      )}
    >
      {selected ? (
        <svg
          viewBox="0 0 16 16"
          className="text-background size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      ) : (
        <>
          <img
            src={faviconOf(url, 64)}
            alt=""
            width={16}
            height={16}
            className="size-4 rounded-[4px] grayscale [grid-area:1/1] group-hover/select:opacity-0 group-focus-visible/select:opacity-0"
            decoding="sync"
          />
          {/* Hovering the icon turns it into an empty checkbox, so selecting is discoverable. */}
          <span
            aria-hidden="true"
            className="border-foreground/35 bg-card size-[18px] rounded-[5px] border-[1.5px] opacity-0 [grid-area:1/1] group-hover/select:opacity-100 group-focus-visible/select:opacity-100"
          />
        </>
      )}
    </span>
  )
}
