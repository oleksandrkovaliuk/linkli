import type { api } from '@linkly/backend/api'
import type { FunctionReturnType } from 'convex/server'

const ORDER = ['rss', 'sitemap', 'page']

type Source = FunctionReturnType<typeof api.sources.list>[number]
export type Site = { url: string; title: string; host: string; sources: Source[] }

/** One row per site: a site can be followed through its feed, its sitemap and its page. */
export function groupBySite(all: Source[]): Site[] {
  const sites = new Map<string, Site>()
  for (const source of all) {
    const site = sites.get(source.url) ?? {
      url: source.url,
      title: source.title,
      host: source.host,
      sources: [],
    }
    site.sources.push(source)
    sites.set(source.url, site)
  }
  for (const site of sites.values())
    site.sources.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
  return [...sites.values()]
}
