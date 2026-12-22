import type * as React from 'react'

type AuthLayoutProps = {
  ref?: React.Ref<HTMLElement>
  mark: React.ReactNode
  children: React.ReactNode
}

/** The still part of the sign-in page. Also painted before JavaScript, so it must render on its own. */
export function AuthLayout({ ref, mark, children }: AuthLayoutProps) {
  return (
    <main
      ref={ref}
      className="bg-canvas relative grid min-h-dvh overflow-x-clip p-2 md:grid-cols-[1.1fr_1fr]"
    >
      <section
        data-stage="pane"
        className="relative hidden flex-col justify-between overflow-hidden p-10 md:flex"
      >
        <div className="self-start">{mark}</div>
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
      {children}
    </main>
  )
}

export function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <section
      data-stage="card"
      className="bg-card ring-border grid place-items-center rounded-[28px] p-6 ring-1 md:p-12"
    >
      <div className="w-full max-w-[360px]">{children}</div>
    </section>
  )
}

export function SignInHeader() {
  return (
    <header className="flex flex-col gap-2">
      <h2 className="font-display text-3xl font-semibold tracking-[-0.03em]">Sign in</h2>
      <p className="text-muted-foreground">New here? The same steps create your account.</p>
    </header>
  )
}

export function OrDivider() {
  return (
    <div className="text-faint flex items-center gap-3 text-xs">
      <span className="bg-border h-px flex-1" /> or <span className="bg-border h-px flex-1" />
    </div>
  )
}

export function LegalNote() {
  const link = 'hover:text-foreground underline underline-offset-2'
  return (
    <p className="text-faint text-xs text-pretty">
      By continuing, you accept the{' '}
      <a href="/terms" className={link}>
        terms
      </a>{' '}
      and{' '}
      <a href="/privacy" className={link}>
        privacy policy
      </a>
      .
    </p>
  )
}
