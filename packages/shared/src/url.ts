const TRACKING = /^(utm_|fbclid$|gclid$|ref$|mc_)/

export function normalizeUrl(input: string): string {
  const raw = /^[a-z][a-z0-9+.-]*:\/\//i.test(input.trim())
    ? input.trim()
    : `https://${input.trim()}`
  const url = new URL(raw)
  url.hash = ''
  url.hostname = url.hostname.toLowerCase().replace(/^www\./, '')
  for (const key of Array.from(url.searchParams.keys())) {
    if (TRACKING.test(key)) url.searchParams.delete(key)
  }
  if (url.pathname !== '/' && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1)
  return url.toString().replace(/\/$/, '')
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** An address as people say it: github.com/vercel/next.js */
export const placeOf = (url: string) =>
  URL.canParse(url) ? `${hostOf(url)}${new URL(url).pathname.replace(/\/$/, '')}` : url

export function faviconOf(url: string, size = 32): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostOf(url))}&sz=${size}`
}

const LINK = /\bhttps?:\/\/[^\s<>"']+|\bwww\.[^\s<>"']+/gi
const BARE_DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i

/** Links in pasted text, normalized and de-duplicated. A lone bare domain counts too. */
export function extractUrls(text: string): string[] {
  const trimmed = text.trim()
  const found = trimmed.match(LINK) ?? (BARE_DOMAIN.test(trimmed) ? [trimmed] : [])
  const urls = new Set<string>()
  for (const match of found) {
    try {
      urls.add(normalizeUrl(match.replace(/[.,;:!?)\]]+$/, '')))
    } catch {}
  }
  return [...urls]
}

/** Reads a title off an address: /shots/comet-splash-logo → "Comet splash logo". */
export function titleOfUrl(url: string): string {
  const { hostname, pathname } = new URL(url)
  const slug = pathname.split('/').filter(Boolean).at(-1)
  if (!slug) return hostname.replace(/^www\./, '')
  let words = slug
  try {
    words = decodeURIComponent(slug)
  } catch {
    // Not percent-encoded after all: take it as it is.
  }
  words = words
    .replace(/\.(html?|php|aspx?)$/i, '')
    .replace(/[-_+]+/g, ' ')
    .trim()
  return words ? words[0]!.toUpperCase() + words.slice(1) : slug
}
