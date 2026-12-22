import { Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@linkly/ui/cn'
import { StiltsStill } from '@/stilts/still'
import { mobileMarkClass, NAV, navItemClass, tabItemClass } from './nav'
import { ShellWindow } from './shell-window'

const ROWS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-2/3', 'w-2/5', 'w-1/2']

/**
 * The app before it has anything to show. index.html paints it before JavaScript, so it uses no
 * router, session or data. There `path` is unknown and the script in index.html fills in what
 * depends on it: `data-nav`, `data-title` and `data-rows`.
 */
export function AppFrame({ path }: { path?: string }) {
  const section = path === undefined ? undefined : `/${path.split('/')[1]}`
  const status = (to: string) => (to === section ? 'active' : undefined)
  const title = NAV.find((item) => item.to === path)?.label

  return (
    <div aria-hidden="true" inert className="h-dvh overflow-hidden">
      <div className={mobileMarkClass}>
        <StiltsStill className="size-9 [--stilts-eye:var(--card)]" />
      </div>
      <ShellWindow
        sidebar={
          <aside className="hidden h-[calc(100dvh-16px)] w-60 shrink-0 flex-col gap-7 p-3 pt-4 md:flex">
            <div className="flex items-center justify-between px-1.5 pt-1">
              <StiltsStill className="size-9" />
              <span className="text-muted-foreground grid size-8 place-items-center">
                <HugeiconsIcon icon={Search01Icon} size={16} strokeWidth={1.7} />
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              {NAV.map((item) => (
                <span
                  key={item.to}
                  data-nav={item.to}
                  data-status={status(item.to)}
                  className={navItemClass}
                >
                  {item.label}
                </span>
              ))}
            </div>
            <div className="mt-auto px-1 pb-1">
              <div className="flex items-center gap-2.5 p-1">
                <Bar className="bg-foreground/8 size-7" />
                <Bar className="bg-foreground/8 h-3 w-24" />
              </div>
            </div>
          </aside>
        }
      >
        <div className="mb-8 flex min-h-10 items-center">
          <span
            data-title
            className="font-display empty:bg-secondary text-[32px] leading-10 font-semibold tracking-[-0.035em] empty:h-8 empty:w-48 empty:rounded-full md:text-[40px]"
          >
            {title}
          </span>
        </div>
        {section === '/collections' ? null : (
          <div data-rows className="flex flex-col">
            {ROWS.map((width, i) => (
              <div key={i} className="flex h-14 items-center gap-3 pl-0.5">
                <Bar className="size-9 rounded-[8px]" />
                <div className="flex flex-1 flex-col gap-2">
                  <Bar className={cn('h-3', width)} />
                  <Bar className="h-2.5 w-24" />
                </div>
              </div>
            ))}
          </div>
        )}
      </ShellWindow>
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+12px)] flex justify-center md:hidden">
        <div className="glass-pill flex items-center gap-0.5 rounded-full p-1">
          {NAV.map((item) => (
            <span
              key={item.to}
              data-nav={item.to}
              data-status={status(item.to)}
              className={tabItemClass}
            >
              <HugeiconsIcon icon={item.icon} size={19} strokeWidth={1.7} />
            </span>
          ))}
          <span className="bg-foreground/12 mx-1 h-5 w-px" />
          <span className={tabItemClass}>
            <HugeiconsIcon icon={Search01Icon} size={19} strokeWidth={1.7} />
          </span>
          <span className={tabItemClass}>
            <Bar className="bg-foreground/12 size-6" />
          </span>
        </div>
      </div>
    </div>
  )
}

function Bar({ className }: { className: string }) {
  return <div className={cn('bg-secondary rounded-full', className)} />
}
