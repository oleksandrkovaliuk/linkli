import { api } from '@linkly/backend/api'
import { convexQuery } from '@convex-dev/react-query'
import { Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@linkly/ui/cn'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { StiltsMark } from '@/stilts'
import { AccountMenu } from './account-menu'
import { mobileMarkClass, NAV, tabItemClass } from './nav'
import { useShell } from './shell-context'

/** On a phone the mark stands on the page's title and scrolls away with it. From md up it lives in the sidebar. */
export function MobileMark() {
  const unread = useQuery(convexQuery(api.posts.unreadCount, {}))
  return (
    <Link to="/" className={cn(mobileMarkClass, 'rounded-lg')} aria-label="Linkly home">
      <StiltsMark roams unread={unread.data} className="size-9 [--stilts-eye:var(--card)]" />
    </Link>
  )
}

/** Phone toolbar: a floating glass pill with the tabs, icons only, then search and account. */
export function MobileTabBar() {
  const shell = useShell()
  const unread = useQuery(convexQuery(api.posts.unreadCount, {}))
  const unreadSaves = useQuery(convexQuery(api.saves.unreadCount, {}))
  const badge: Partial<Record<string, number | undefined>> = {
    '/': unread.data,
    '/later': unreadSaves.data,
  }
  return (
    <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-30 flex justify-center md:hidden">
      <div className="glass-pill flex items-center gap-0.5 rounded-full p-1">
        <nav aria-label="Main" className="flex gap-0.5">
          {NAV.map((tab) => {
            const count = badge[tab.to]
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-label={count ? `${tab.short}, ${count} unread` : tab.short}
                activeOptions={{ exact: tab.to === '/', includeSearch: false }}
                data-unread={count || undefined}
                className={tabItemClass}
              >
                <HugeiconsIcon icon={tab.icon} size={19} strokeWidth={1.7} />
                {count ? (
                  <span className="bg-foreground text-background absolute top-1 right-0.5 grid h-3.5 min-w-3.5 place-items-center rounded-full px-[3px] text-[9px] leading-none font-semibold tabular-nums">
                    {count > 99 ? '99+' : count}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>
        <span aria-hidden="true" className="bg-foreground/12 mx-1 h-5 w-px" />
        <button
          type="button"
          onClick={() => shell.open('command')}
          aria-label="Search and jump"
          className={tabItemClass}
        >
          <HugeiconsIcon icon={Search01Icon} size={19} strokeWidth={1.7} />
        </button>
        <AccountMenu compact />
      </div>
    </div>
  )
}
