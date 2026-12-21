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
  for (const match of block.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))) {
    if (where && !where.test(match[0])) continue
    const value = match[0].match(new RegExp(`${attribute}\\s*=\\s*["']([^"']+)["']`, 'i'))?.[1]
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
    const lastmod = tag(block, 'lastmod')
    return [{ url, guid: `${url}#${lastmod ?? ''}`, title: url, publishedAt: date(lastmod) }]
  })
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

export function visibleText(html: string): string {
  return decode(
    html
      .replace(/<(script|style|noscript|svg|nav|footer|header)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' '),
  )
}

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
