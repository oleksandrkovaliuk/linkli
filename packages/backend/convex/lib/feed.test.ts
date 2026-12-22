import { describe, expect, it } from 'vite-plus/test'
import {
  discoverFeed,
  parseFeed,
  parseSitemap,
  parseSitemapIndex,
  shortHash,
  underAddress,
  visibleLines,
  pagePreview,
} from './feed'

describe('parseFeed', () => {
  it('reads RSS items', () => {
    const xml = `<rss><channel><item><title><![CDATA[The two Reacts]]></title><link>https://overreacted.io/the-two-reacts/</link><guid>abc</guid><pubDate>Mon, 01 Dec 2025 10:00:00 GMT</pubDate></item></channel></rss>`
    expect(parseFeed(xml, 'https://overreacted.io')).toEqual([
      {
        guid: 'abc',
        url: 'https://overreacted.io/the-two-reacts/',
        title: 'The two Reacts',
        publishedAt: Date.parse('2025-12-01T10:00:00Z'),
      },
    ])
  })

  it('reads Atom entries with relative alternate links', () => {
    const xml = `<feed><entry><id>tag:1</id><title>Drawer &amp; sheet</title><link rel="alternate" href="/posts/drawer"/><updated>2025-12-02T00:00:00Z</updated></entry></feed>`
    expect(parseFeed(xml, 'https://emilkowal.ski')[0]).toMatchObject({
      url: 'https://emilkowal.ski/posts/drawer',
      title: 'Drawer & sheet',
      guid: 'tag:1',
    })
  })
})

describe('parseSitemap', () => {
  it('knows a page by its address, so a new lastmod is not a new page', () => {
    const at = (day: string) =>
      parseSitemap(
        `<urlset><url><loc>https://a.dev/x</loc><lastmod>${day}</lastmod></url></urlset>`,
      )[0]
    expect(at('2025-01-01')?.guid).toBe(at('2025-02-01')?.guid)
    expect(at('2025-01-01')?.publishedAt).toBe(Date.parse('2025-01-01'))
  })
})

describe('parseSitemapIndex', () => {
  it('puts article sitemaps first and skips compressed ones', () => {
    const child = (name: string, day: string) =>
      `<sitemap><loc>https://a.dev/${name}</loc><lastmod>${day}</lastmod></sitemap>`
    const xml = `<sitemapindex>${child('pages.xml', '2026-03-01')}${child('post-1.xml', '2025-01-01')}${child('post-2.xml', '2026-01-01')}${child('old.xml.gz', '2026-01-01')}</sitemapindex>`
    expect(parseSitemapIndex(xml)).toEqual([
      'https://a.dev/post-2.xml',
      'https://a.dev/post-1.xml',
      'https://a.dev/pages.xml',
    ])
  })
})

describe('underAddress', () => {
  const entry = (url: string) => ({ url, guid: url, title: url })
  const site = ['https://a.dev/blog/one', 'https://a.dev/blogroll', 'https://a.dev/about'].map(
    entry,
  )

  it('keeps the followed section', () => {
    expect(underAddress(site, 'https://a.dev/blog').map((e) => e.url)).toEqual([
      'https://a.dev/blog/one',
    ])
  })

  it('keeps everything for the front page or a section the sitemap does not know', () => {
    expect(underAddress(site, 'https://a.dev')).toHaveLength(3)
    expect(underAddress(site, 'https://a.dev/journal')).toHaveLength(3)
  })
})

describe('shortHash', () => {
  it('tells 50,000 addresses apart', () => {
    const hashes = Array.from({ length: 50_000 }, (_, i) => shortHash(`https://a.dev/posts/${i}`))
    expect(new Set(hashes).size).toBe(50_000)
  })
})

describe('discoverFeed', () => {
  it('finds the alternate feed link', () => {
    const html = `<head><link rel="alternate" type="application/rss+xml" href="/rss.xml"></head>`
    expect(discoverFeed(html, 'https://tkdodo.eu/blog')).toBe('https://tkdodo.eu/rss.xml')
  })
})

describe('visibleLines', () => {
  it('gives each block a line, without scripts, menus and markup', () => {
    const html = `<head><title>T</title></head><nav>menu</nav><h1>Hello <b>world</b></h1>
      <ul><li>One</li><li>Two</li></ul><script>x()</script><p>*</p>`
    expect(visibleLines(html)).toEqual(['Hello world', 'One', 'Two'])
  })

  it('reads only the main part, with its own header', () => {
    const html = `<header>Site</header><main><header><h1>Title</h1></header><p>Text</p></main><p>Ad</p>`
    expect(visibleLines(html)).toEqual(['Title', 'Text'])
  })
})

const BASE = 'https://a.com/blog/post'

describe('pagePreview', () => {
  it('reads the description and image, keeping quotes and resolving the address', () => {
    const html = `<meta name="description" content="Plain">
      <meta content="Let's go > there" property="og:description"/>
      <meta property='og:image' content='/og.png?a=1&amp;b=2'>`
    expect(pagePreview(html, BASE)).toEqual({
      description: "Let's go > there",
      image: 'https://a.com/og.png?a=1&b=2',
    })
  })

  it("prefers the page's own video to an image shared by the whole site", () => {
    const html = `<meta property="og:image" content="https://a.com/site.gif">
      <script type="application/ld+json">{broken</script>
      <script type="application/ld+json">{"@graph":[{"@type":"WebPage"},{"@type":"VideoObject",
        "thumbnailUrl":["https://v.com/1.png"],"contentUrl":"https://v.com/1.mp4"}]}</script>`
    expect(pagePreview(html, BASE)).toEqual({
      image: 'https://v.com/1.png',
      video: 'https://v.com/1.mp4',
    })
  })

  it('leaves out what is missing and images that are not web addresses', () => {
    expect(pagePreview('<meta property="og:image" content="javascript:alert(1)">', BASE)).toEqual(
      {},
    )
  })
})
