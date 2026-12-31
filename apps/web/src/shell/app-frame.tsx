import { Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Placeholder, SampleRows } from '@/components/loading'
import { StickStill } from '@/stick/still'
import { mobileMarkClass, NAV, navItemClass, tabItemClass } from './nav'
import { ShellWindow } from './shell-window'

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
        <StickStill className="size-9 [--stick-eye:var(--card)]" />
      </div>
      <ShellWindow
        sidebar={
          <aside className="hidden h-[calc(100dvh-16px)] w-60 shrink-0 flex-col gap-7 p-3 pt-4 md:flex">
            <div className="flex items-center justify-between px-1.5 pt-1">
              <StickStill className="size-9" />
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
              <div className="[--skullet-base:color-mix(in_srgb,var(--foreground)_8%,transparent)]">
                <Placeholder>
                  <div className="flex items-center gap-2.5 p-1">
                    <span skullet-block="" className="size-7 rounded-full" />
                    <span className="text-sm">Somebody’s name</span>
                  </div>
                </Placeholder>
              </div>
            </div>
          </aside>
        }
      >
        <div className="mb-8 flex min-h-10 items-center">
          <div
            data-title
            className="font-display text-[32px] leading-10 font-semibold tracking-[-0.035em] md:text-[40px]"
          >
            {title ?? <Placeholder>A folder’s name</Placeholder>}
          </div>
        </div>
        {path === '/folders' ? null : (
          <div data-rows>
            <Placeholder>
              <SampleRows />
            </Placeholder>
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
            <span className="[--skullet-base:color-mix(in_srgb,var(--foreground)_12%,transparent)]">
              <Placeholder>
                <span skullet-block="" className="block size-6 rounded-full" />
              </Placeholder>
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}
