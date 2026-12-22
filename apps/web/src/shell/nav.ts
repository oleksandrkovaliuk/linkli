import {
  Bookmark02Icon,
  Folder01Icon,
  Notification02Icon,
  RssIcon,
} from '@hugeicons/core-free-icons'

export const NAV = [
  { to: '/', label: 'Updates', short: 'Updates', keys: 'G U', icon: Notification02Icon },
  { to: '/later', label: 'Read later', short: 'Later', keys: 'G L', icon: Bookmark02Icon },
  {
    to: '/collections',
    label: 'Collections',
    short: 'Collections',
    keys: 'G C',
    icon: Folder01Icon,
  },
  { to: '/sources', label: 'Sources', short: 'Sources', keys: 'G S', icon: RssIcon },
] as const

export const navItemClass =
  'flex h-8 items-center gap-2.5 rounded-[10px] px-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-card/50 data-[status=active]:raised data-[status=active]:font-medium data-[status=active]:text-foreground'

export const tabItemClass =
  'text-muted-foreground data-[status=active]:raised data-[status=active]:text-foreground relative grid size-10 place-items-center rounded-full transition-transform duration-150 active:scale-95 before:absolute before:-inset-y-1 before:inset-x-0 [-webkit-tap-highlight-color:transparent]'

/** Its feet on the first letters of the page's title. */
export const mobileMarkClass = 'absolute top-[19px] left-4 z-10 md:hidden'
