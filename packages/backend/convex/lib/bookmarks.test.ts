import { expect, it } from 'vite-plus/test'
import { bookmarksFile } from './bookmarks'

const link = { url: 'https://a.dev/?a=1&b=2', title: 'One', addedAt: 1_700_000_000_000 }

it('keeps folders, links, dates and notes', () => {
  const file = bookmarksFile([{ name: 'Design', links: [{ ...link, note: 'for later' }] }])
  expect(file).toMatch(/^<!DOCTYPE NETSCAPE-Bookmark-file-1>/)
  expect(file).toContain('<H3>Design</H3>')
  expect(file).toContain(
    '<A HREF="https://a.dev/?a=1&amp;b=2" ADD_DATE="1700000000">One</A>\n        <DD>for later',
  )
})

it('leaves out empty folders', () => {
  expect(bookmarksFile([{ name: 'Empty', links: [] }])).not.toContain('Empty')
})

it("keeps a page's markup out of the file", () => {
  const file = bookmarksFile([{ name: '</DL>', links: [{ ...link, title: '<script>' }] }])
  expect(file).not.toContain('<script>')
  expect(file).not.toContain('<H3></DL>')
})
