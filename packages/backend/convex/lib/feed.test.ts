import { describe, expect, it } from 'vite-plus/test'
import { discoverFeed, parseFeed, parseSitemap, visibleText, pagePreview } from './feed'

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
  it('keys entries by url and lastmod so an edit is a new guid', () => {
    const xml = `<urlset><url><loc>https://a.dev/x</loc><lastmod>2025-01-01</lastmod></url></urlset>`
    expect(parseSitemap(xml)[0]?.guid).toBe('https://a.dev/x#2025-01-01')
  })
})

describe('discoverFeed', () => {
  it('finds the alternate feed link', () => {
    const html = `<head><link rel="alternate" type="application/rss+xml" href="/rss.xml"></head>`
    expect(discoverFeed(html, 'https://tkdodo.eu/blog')).toBe('https://tkdodo.eu/rss.xml')
  })
})

describe('visibleText', () => {
  it('drops scripts, nav and markup', () => {
    expect(visibleText('<nav>menu</nav><p>Hello <b>world</b></p><script>x()</script>')).toBe(
      'Hello world',
    )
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
