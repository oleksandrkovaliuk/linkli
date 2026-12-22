export type FeedEntry = { guid: string; url: string; title: string; publishedAt?: number }

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

function decode(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
      if (code[0] === '#') {
        const n =
          code[1]?.toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
        return Number.isNaN(n) ? match : String.fromCodePoint(n)
      }
      return ENTITIES[code.toLowerCase()] ?? match
    })
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function tag(block: string, name: string): string | undefined {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))
  return match?.[1] === undefined ? undefined : decode(match[1])
}

function attr(block: string, name: string, attribute: string, where?: RegExp): string | undefined {
  for (const match of block.matchAll(new RegExp(`<${name}\\b(?:"[^"]*"|'[^']*'|[^>"'])*>`, 'gi'))) {
    if (where && !where.test(match[0])) continue
    // A value may hold the other kind of quote: content="Let's go".
    const value = match[0].match(
      new RegExp(`\\s${attribute}\\s*=\\s*(["'])([\\s\\S]+?)\\1`, 'i'),
    )?.[2]
    if (value) return decode(value)
  }
  return undefined
}

function date(value: string | undefined): number | undefined {
  if (!value) return undefined
  const time = Date.parse(value)
  return Number.isNaN(time) ? undefined : time
}

export function isFeed(body: string): boolean {
  return /<(rss|feed|rdf:RDF)\b/i.test(body.slice(0, 2000))
}

export function parseFeed(xml: string, base: string): FeedEntry[] {
  const blocks = [...xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)].map((m) => m[0])
  return blocks.flatMap((block) => {
    const link =
      tag(block, 'link') ||
      attr(block, 'link', 'href', /rel=["']alternate["']/) ||
      attr(block, 'link', 'href')
    if (!link) return []
    const url = new URL(link, base).toString()
    return [
      {
        url,
        guid: tag(block, 'guid') || tag(block, 'id') || url,
        title: tag(block, 'title') || url,
        publishedAt: date(
          tag(block, 'pubDate') ||
            tag(block, 'published') ||
            tag(block, 'updated') ||
            tag(block, 'dc:date'),
        ),
      },
    ]
  })
}

export function parseSitemap(xml: string): FeedEntry[] {
  return [...xml.matchAll(/<url\b[\s\S]*?<\/url>/gi)].flatMap(([block]) => {
    const url = tag(block, 'loc')
    if (!url) return []
    return [{ url, guid: url, title: url, publishedAt: date(tag(block, 'lastmod')) }]
  })
}

const MAX_CHILD_SITEMAPS = 8

/** The sitemaps an index points to, those that look like articles first, then the latest. */
export function parseSitemapIndex(xml: string): string[] {
  const articles = /post|article|blog|news|stor(?:y|ies)|changelog/i
  return [...xml.matchAll(/<sitemap\b[\s\S]*?<\/sitemap>/gi)]
    .flatMap(([block]) => {
      const url = tag(block, 'loc')
      if (!url || /\.gz$/i.test(url)) return []
      return [{ url, likely: articles.test(url), at: date(tag(block, 'lastmod')) ?? 0 }]
    })
    .sort((a, b) => Number(b.likely) - Number(a.likely) || b.at - a.at)
    .slice(0, MAX_CHILD_SITEMAPS)
    .map((child) => child.url)
}

/** Of a whole site's pages, those under the followed address: /blog/a for /blog. All, when none are. */
export function underAddress(entries: FeedEntry[], followed: string): FeedEntry[] {
  const { pathname } = new URL(followed)
  if (pathname === '/') return entries
  const section = `${pathname.replace(/\/$/, '')}/`
  const under = entries.filter(
    ({ url }) => URL.canParse(url) && new URL(url).pathname.startsWith(section),
  )
  return under.length > 0 ? under : entries
}

/** A short stand-in for an address, so that tens of thousands fit in one document. */
export function shortHash(text: string): string {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    a = Math.imul(a ^ code, 2654435761)
    b = Math.imul(b ^ code, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

export function discoverFeed(html: string, base: string): string | undefined {
  const href = attr(html, 'link', 'href', /type=["']application\/(rss|atom)\+xml["']/i)
  return href ? new URL(href, base).toString() : undefined
}

export function pageTitle(html: string): string | undefined {
  return attr(html, 'meta', 'content', /property=["']og:site_name["']/i) || tag(html, 'title')
}

export function articleTitle(html: string): string | undefined {
  return attr(html, 'meta', 'content', /property=["']og:title["']/i) || tag(html, 'title')
}

export type PagePreview = { description?: string; image?: string; video?: string }

/** What a page says about itself for link previews. */
export function pagePreview(html: string, base: string): PagePreview {
  const meta = (name: string) =>
    attr(html, 'meta', 'content', new RegExp(`(?:property|name)=["']${name}["']`, 'i'))
  const video = videoObject(html)
  return {
    description: (meta('og:description') || meta('description'))?.slice(0, 300),
    // Galleries often share one og:image across the site, while the video's still is the page's own.
    image: webUrl(
      video?.image || meta('og:image') || meta('og:image:url') || meta('twitter:image'),
      base,
    ),
    video: webUrl(video?.file, base),
  }
}

function webUrl(value: string | undefined, base: string): string | undefined {
  if (!value || !URL.canParse(value, base)) return undefined
  const url = new URL(value, base)
  return /^https?:$/.test(url.protocol) ? url.toString() : undefined
}

/** The page's main video, from its schema.org data. */
function videoObject(html: string): { image?: string; file?: string } | undefined {
  const scripts = html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )
  for (const [, json] of scripts) {
    let queue: unknown[]
    try {
      queue = [JSON.parse(json!)]
    } catch {
      continue
    }
    while (queue.length > 0) {
      const node = queue.shift()
      if (typeof node !== 'object' || node === null) continue
      if ('@type' in node && [node['@type']].flat().includes('VideoObject')) {
        const { thumbnailUrl, contentUrl } = node as Record<string, unknown>
        const [image, file] = [[thumbnailUrl].flat()[0], [contentUrl].flat()[0]]
        return {
          image: typeof image === 'string' ? image : undefined,
          file: typeof file === 'string' && /\.(mp4|webm)(\?|$)/i.test(file) ? file : undefined,
        }
      }
      queue.push(...Object.values(node))
    }
  }
  return undefined
}

const HIDDEN =
  /<(script|style|noscript|svg|template|iframe|nav|footer|aside|button|select)\b[\s\S]*?<\/\1>/gi
const BLOCK =
  /<\/?(?:address|article|blockquote|br|dd|details|div|dl|dt|fieldset|figcaption|figure|form|h[1-6]|header|hr|li|main|ol|p|pre|section|summary|table|tr|ul)\b[^>]*>/gi

/** The text a reader sees, a line for each block. Only the main part, when the page marks one. */
export function visibleLines(html: string): string[] {
  const page = html.replace(/<!--[\s\S]*?-->/g, '').replace(HIDDEN, ' ')
  const main = page.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1]
  const body = main ?? page.replace(/<(head|header)\b[\s\S]*?<\/\1>/gi, ' ')
  return (
    body
      .replace(/\s+/g, ' ')
      .replace(BLOCK, '\n')
      // Side by side on the page, but with nothing between them in the text.
      .replace(/<\/a>\s*(?=<a\b)/gi, '\n')
      .replace(/<\/[a-z]+>(?=<[a-z])|<\/t[dh]>/gi, ' ')
      .split('\n')
      .map(decode)
      .filter((line) => /[\p{L}\p{N}]/u.test(line))
  )
}

/** A page put up instead of the real one, to keep robots out. */
export function isChallenge(html: string): boolean {
  return /<title>\s*(?:just a moment|attention required|access denied|are you a robot|vercel security checkpoint)/i.test(
    html,
  )
}

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
