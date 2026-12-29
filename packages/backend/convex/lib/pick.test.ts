import { expect, test } from 'vite-plus/test'
import { pickFollow, speaksForSite, type Pasted } from './pick'

const feed = 'https://a.com/rss.xml'
/** A page of a site whose every page points to the site's feed. */
const page = (url: string, more: Partial<Pasted> = {}): Pasted => ({
  url,
  body: '',
  feedUrl: feed,
  siteFeedUrl: feed,
  entries: ['https://a.com/one', 'https://a.com/blog/two'],
  ...more,
})
const article = '<meta property="og:type" content="article">'

test.each([
  ['a front page', page('https://a.com')],
  ['a feed', page(feed, { isFeed: true })],
  ['a post in the feed', page('https://a.com/one')],
  ['an older post', page('https://a.com/old', { body: article })],
  ['a post by its date', page('https://a.com/2019/05/old')],
  ['a blog', page('https://a.com/blog')],
  ['a page posts are under', page('https://a.com/x', { entries: ['https://www.a.com/x/1'] })],
  [
    'a changelog with posts',
    page('https://a.com/changelog', { entries: ['https://a.com/changelog/1'] }),
  ],
  ['an author', page('https://a.com/@ann', { feedUrl: 'https://a.com/feed/@ann' })],
  ['releases', page('https://a.com/r/releases', { feedUrl: 'https://a.com/r/releases.atom' })],
])('follows new posts for %s', (_, pasted) => expect(pickFollow(pasted)).toBe('posts'))

test.each([
  ['prices', page('https://a.com/pricing')],
  ['docs dressed as articles', page('https://a.com/docs/start', { body: article })],
  ['docs on their own host', page('https://docs.a.com/start', { body: article })],
  ['jobs', page('https://a.com/careers/design?place=remote')],
  ['a changelog', page('https://a.com/changelog')],
  ['anything else', page('https://a.com/about')],
])('follows the page for %s', (_, pasted) => expect(pickFollow(pasted)).toBe('changes'))

test('a post stands for its site, a blog or an author for themselves', () => {
  expect(speaksForSite(page('https://a.com/one'))).toBe(true)
  expect(speaksForSite(page('https://a.com/pricing'))).toBe(true)
  expect(speaksForSite(page('https://a.com/blog'))).toBe(false)
  expect(speaksForSite(page('https://a.com/@ann', { feedUrl: 'https://a.com/@ann.xml' }))).toBe(
    false,
  )
})
