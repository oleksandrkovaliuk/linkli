import type { api } from '@linkly/backend/api'
import type { FunctionReturnType } from 'convex/server'
import { WATCH_ORDER } from './watch-copy'

type Source = FunctionReturnType<typeof api.sources.list>[number]
export type Site = { url: string; title: string; host: string; watches: Source[] }

/** One row per site: a site can be watched through its feed, its sitemap and its page. */
export function groupBySite(sources: Source[]): Site[] {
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
