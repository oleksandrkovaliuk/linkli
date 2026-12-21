import type * as React from 'react'
import { LinklyMark } from '@/shell/linkly-mark'

const TABS = [
  { host: 'overreacted.io', w: '72%' },
  { host: 'emilkowal.ski', w: '58%' },
  { host: 'tkdodo.eu', w: '66%' },
]

export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="bg-canvas grid min-h-dvh p-2 md:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden p-10 md:flex">
        <div className="flex items-center gap-2.5">
          <LinklyMark className="size-7" />
          <span className="font-display text-lg font-semibold tracking-tight">Linkly</span>
        </div>
        <div aria-hidden="true" className="relative mx-auto h-64 w-full max-w-sm">
          {TABS.map((tab, i) => (
            <div
              key={tab.host}
              className="bg-card ring-border absolute inset-x-0 flex items-center gap-3 rounded-[18px] p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(0_0_0/0.12)] ring-1"
              style={{
                top: `${i * 30}%`,
                transform: `translateX(${i * 6}%) rotate(${(i - 1) * -2.5}deg)`,
                zIndex: 3 - i,
              }}
            >
              <span className="bg-secondary grid size-9 place-items-center rounded-full text-[13px] font-semibold">
                {tab.host[0]!.toUpperCase()}
              </span>
              <span className="flex flex-1 flex-col gap-1.5">
                <span className="bg-secondary block h-2 rounded-full" style={{ width: tab.w }} />
                <span className="text-faint text-xs">{tab.host}</span>
              </span>
              {i === 0 ? <span className="bg-foreground h-6 w-[3px] rounded-full" /> : null}
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="font-display max-w-[12ch] text-5xl leading-[1.02] font-semibold tracking-[-0.035em]">
            Fewer tabs. Nothing missed.
          </h1>
          <p className="text-muted-foreground max-w-sm">
            Save what you'd keep open. Follow the people you read. Linkly checks them and tells you
            what's new.
          </p>
        </div>
      </section>
      <section className="bg-card ring-border grid place-items-center rounded-[28px] p-6 ring-1 md:p-12">
        <div className="w-full max-w-[360px]">{children}</div>
      </section>
    </main>
  )
}
