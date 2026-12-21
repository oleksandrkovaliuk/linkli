import { api } from '@linkly/backend/api'
import { convexQuery } from '@convex-dev/react-query'
import {
  Bookmark02Icon,
  Folder01Icon,
  Notification02Icon,
  RssIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AccountMenu } from './account-menu'
import { LinklyMark } from './linkly-mark'
import { useShell } from './shell-context'

/** Phone header: mark, search and account. Hidden from md up, where the sidebar takes over. */
export function MobileTopBar() {
  const shell = useShell()
  return (
    <div className="bg-card/80 sticky top-0 z-30 flex h-14 items-center justify-between px-4 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden">
      <Link to="/" className="flex items-center gap-2 rounded-lg" aria-label="Linkly home">
        <LinklyMark />
        <span className="font-display text-[15px] font-semibold tracking-tight">Linkly</span>
      </Link>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => shell.open('command')}
          aria-label="Search and jump"
          className="text-muted-foreground active:bg-card grid size-10 place-items-center rounded-full"
        >
          <HugeiconsIcon icon={Search01Icon} size={19} strokeWidth={1.7} />
        </button>
        <AccountMenu compact />
      </div>
    </div>
  )
}

const TABS = [
  { to: '/', label: 'Updates', icon: Notification02Icon },
  { to: '/later', label: 'Later', icon: Bookmark02Icon },
  { to: '/collections', label: 'Collections', icon: Folder01Icon },
  { to: '/sources', label: 'Sources', icon: RssIcon },
] as const

/** Phone tab bar: a floating glass pill, icons only, the current tab raised inside it. */
export function MobileTabBar() {
  const unread = useQuery(convexQuery(api.posts.unreadCount, {}))
  const unreadSaves = useQuery(convexQuery(api.saves.unreadCount, {}))
  const badge: Partial<Record<string, number | undefined>> = {
    '/': unread.data,
    '/later': unreadSaves.data,
  }
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-30 flex justify-center md:hidden"
    >
      <div className="glass-pill flex items-center gap-1 rounded-full p-1.5">
        {TABS.map((tab) => {
          const count = badge[tab.to]
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-label={count ? `${tab.label}, ${count} unread` : tab.label}
              activeOptions={{ exact: tab.to === '/' }}
              className="text-muted-foreground data-[status=active]:raised data-[status=active]:text-foreground relative grid size-12 place-items-center rounded-full transition-transform duration-150 active:scale-95 [-webkit-tap-highlight-color:transparent]"
            >
              <HugeiconsIcon icon={tab.icon} size={22} strokeWidth={1.7} />
              {count ? (
                <span className="bg-foreground text-background absolute top-1.5 right-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] leading-none font-semibold tabular-nums">
                  {count > 99 ? '99+' : count}
                </span>
              ) : null}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
