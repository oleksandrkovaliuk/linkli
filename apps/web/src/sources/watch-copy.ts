export type Kind = 'rss' | 'sitemap' | 'page'

export const WATCH_COPY: Record<Kind, { title: string; body: string; short: string }> = {
  rss: { title: 'New posts', body: 'Reads the feed every 6 hours', short: 'Posts' },
  sitemap: {
    title: 'New and edited pages',
    body: 'Reads the sitemap twice a day. Good for sites without a feed',
    short: 'Pages',
  },
  page: { title: 'Changes to this page', body: 'Compares the page once a day', short: 'Changes' },
}

export const WATCH_ORDER: Kind[] = ['rss', 'sitemap', 'page']
