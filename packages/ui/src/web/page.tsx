import type * as React from 'react'
import { cn } from '../cn'
import { Text } from './text'
import { SearchInput } from './search-input'
import { PageBreadcrumbs, type Crumb } from '../page/page-breadcrumbs'

type Page = React.ComponentProps<'div'> & {
  variant?: 'default' | 'grow'
}

export function Page({ variant = 'default', className, ...props }: Page) {
  return (
    <div
      data-slot="page"
      data-grow={variant === 'grow' ? '' : undefined}
      className={cn(
        'flex w-full min-w-0 flex-col gap-6',
        variant === 'grow' && 'min-h-0 flex-1',
        'has-page-empty:flex-1',
        className,
      )}
      {...props}
    />
  )
}

export function SectionLabel({ className, ...props }: React.ComponentProps<'h2'>) {
  return (
    <h2
      data-slot="section-label"
      className={cn(
        'text-copy-14 text-muted-foreground px-1 pb-3 font-sans font-normal tracking-normal',
        className,
      )}
      {...props}
    />
  )
}

type HeaderSearch = {
  value: string
  onValueChange: (value: string) => void
  label: string
  placeholder?: string
}

type PageHeader = Omit<React.ComponentProps<'header'>, 'title' | 'children'> & {
  title: React.ReactNode
  pill?: React.ReactNode
  description?: React.ReactNode
  breadcrumbs?: Crumb[]
  search?: HeaderSearch
  actions?: React.ReactNode
}

export function PageHeader({
  title,
  pill,
  description,
  breadcrumbs,
  search,
  actions,
  className,
  ...props
}: PageHeader) {
  return (
    <header
      data-slot="page-header"
      className={cn(
        '@container/page-header flex flex-wrap items-end justify-between gap-x-6 gap-y-4',
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        {breadcrumbs ? <PageBreadcrumbs items={breadcrumbs} /> : null}
        <div className="flex min-w-0 items-center gap-3">
          <Text
            variant="heading-28"
            className={cn(
              'min-w-0 text-[26px] leading-8.5 font-medium tracking-normal',
              typeof title === 'string' && 'truncate-x',
            )}
          >
            {title}
          </Text>
          {pill}
        </div>
        {description ? <Text className="text-muted-foreground">{description}</Text> : null}
      </div>
      {search || actions ? (
        <div
          data-slot="page-actions"
          className="flex w-full flex-wrap items-center gap-2 @xl/page-header:w-auto @xl/page-header:justify-end"
        >
          {search ? (
            <SearchInput
              {...search}
              className="h-11 w-full rounded-lg bg-transparent sm:h-8.5 sm:w-85 dark:bg-transparent"
            />
          ) : null}
          {actions}
        </div>
      ) : null}
    </header>
  )
}

export function PageToolbar({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="page-toolbar"
      className={cn('flex flex-wrap items-center gap-2', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export function PageSection({
  title,
  actions,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'section'>, 'title'> & {
  title?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <section data-slot="page-section" className={cn('flex flex-col gap-3', className)} {...props}>
      {title || actions ? (
        <div className="flex items-center justify-between gap-4">
          {title ? <Text variant="heading-15">{title}</Text> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  )
}
