import type { Doc } from '@linkly/backend/data-model'
import { WATCH_ORDER } from './watch-copy'

export type Site = { url: string; title: string; host: string; watches: Doc<'sources'>[] }

/** One row per site: a site can be watched through its feed, its sitemap and its page. */
export function groupBySite(sources: Doc<'sources'>[]): Site[] {
  const sites = new Map<string, Site>()
  for (const source of sources) {
    const site = sites.get(source.url) ?? {
      url: source.url,
      title: source.title,
      host: source.host,
      watches: [],
    }
    site.watches.push(source)
    sites.set(source.url, site)
  }
  for (const site of sites.values())
    site.watches.sort((a, b) => WATCH_ORDER.indexOf(a.kind) - WATCH_ORDER.indexOf(b.kind))
  return [...sites.values()]
}
