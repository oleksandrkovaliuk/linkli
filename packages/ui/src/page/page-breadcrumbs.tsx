import { Link, type LinkOptions } from '@tanstack/react-router'

export type Crumb = { label: string; link?: LinkOptions }

type PageBreadcrumbs = { items: Crumb[] }

export function PageBreadcrumbs({ items }: PageBreadcrumbs) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="text-copy-13 text-muted-foreground flex flex-wrap items-center"
    >
      {items.map((item, index) => (
        <span key={item.label} className="flex items-center">
          {index > 0 ? (
            <span aria-hidden="true" className="mx-2 opacity-60">
              /
            </span>
          ) : null}
          {item.link ? (
            <Link
              {...item.link}
              activeOptions={{ exact: true }}
              className="hover:text-foreground transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span aria-current="page">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}
