import { titleOfUrl } from '@linkly/shared'

/** The site's name without its tagline. */
export function shortTitle(title: string): string {
  return title.split(/\s[—–|·-]\s/)[0] ?? title
}

/** Sitemaps list addresses without titles; there the address says what the page is. */
export function pageTitle(page: { title: string; url: string }): string {
  return /^https?:\/\//.test(page.title) ? titleOfUrl(page.url) : page.title
}
