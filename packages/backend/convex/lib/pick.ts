import type { Follow } from '@linkly/shared'

/** Pages people come back to for what they say now, not for what is published next to them. */
const STEADY =
  /^(pricing|plans|docs?|documentation|reference|api|guides?|learn|help|support|faq|changelog|release-?notes|releases|roadmap|status|careers?|jobs?|vacancies|openings|positions|terms|privacy|legal|polic(y|ies))$/i
const STEADY_HOST = /^(docs?|developers?|api|help|support|careers?|jobs?)\./i
const LISTS =
  /^(blog|posts?|articles?|news|journal|writing|notes|essays|stories|press|insights|updates)$/i
const ARTICLE =
  /property=["']article:published_time["']|property=["']og:type["'][^>]*content=["']article["']|content=["']article["'][^>]*property=["']og:type["']|"@type"\s*:\s*\[?\s*"(?:\w*Article|BlogPosting)"/i

export type Pasted = {
  url: string
  body: string
  /** The address itself is a feed. */
  isFeed?: boolean
  /** The feed the page points to, and the one its site's front page does. */
  feedUrl?: string
  siteFeedUrl?: string
  /** What is in that feed. */
  entries: string[]
}

const steps = (url: string) => new URL(url).pathname.split('/').filter(Boolean)
const under = (url: string, page: string) => {
  if (!URL.canParse(url)) return false
  const [a, b] = [new URL(url), new URL(page)]
  return a.hostname.replace(/^www\./, '') === b.hostname && a.pathname.startsWith(`${b.pathname}/`)
}

/** A place where posts are listed, like a blog. */
const isList = ({ url, entries }: Pasted) =>
  LISTS.test(steps(url).at(-1) ?? '') || entries.some((entry) => under(entry, url))

const hasOwnFeed = ({ isFeed, feedUrl, siteFeedUrl }: Pasted) =>
  !!isFeed || (feedUrl !== undefined && feedUrl !== siteFeedUrl)

/** Whether new posts from here means from the whole site, and not from this part of it. */
export const speaksForSite = (page: Pasted) => !hasOwnFeed(page) && !isList(page)

/** One post. */
const isArticle = ({ url, body }: Pasted) =>
  ARTICLE.test(body) ||
  steps(url)
    .slice(0, -1)
    .some((step) => LISTS.test(step) || /^20\d\d$/.test(step))

/** What someone who pastes this address most likely wants, given that the site's new posts can be followed. */
export function pickFollow(page: Pasted): Follow {
  const { url, feedUrl, entries } = page
  const path = steps(url)
  if (page.isFeed || path.length === 0 || entries.includes(url)) return 'posts'
  // Its own posts, as a changelog can have, or its own feed, as GitHub's releases do.
  if (entries.some((entry) => under(entry, url))) return 'posts'
  if (feedUrl && new URL(feedUrl).pathname.startsWith(new URL(url).pathname)) return 'posts'
  if (path.some((step) => STEADY.test(step)) || STEADY_HOST.test(new URL(url).hostname))
    return 'changes'
  return hasOwnFeed(page) || isList(page) || isArticle(page) ? 'posts' : 'changes'
}
