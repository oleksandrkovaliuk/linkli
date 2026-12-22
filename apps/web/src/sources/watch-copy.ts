export type Kind = 'rss' | 'sitemap' | 'page'

export const WATCH_COPY: Record<Kind, { title: string; body: string; short: string }> = {
  rss: { title: 'New posts', body: 'Reads the feed every hour', short: 'Posts' },
  sitemap: {
    title: 'New pages',
    body: 'Reads the sitemap every 6 hours. Good for sites without a feed',
    short: 'Pages',
  },
  page: {
    title: 'Changes to this page',
    body: 'Compares the text once a day and shows what is different',
    short: 'Changes',
  },
}

export const WATCH_ORDER: Kind[] = ['rss', 'sitemap', 'page']
