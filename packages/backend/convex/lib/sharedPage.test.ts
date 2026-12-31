import type { SharedFolder } from '@linkly/shared'
import { describe, expect, it } from 'vite-plus/test'
import { sharedHtml, sharedMarkdown, sharedPathOf } from './sharedPage'

const LINK = 'https://linkli.tech/s/abc'

const folder = (over: Partial<SharedFolder> = {}): SharedFolder => ({
  name: 'Design',
  owner: null,
  followers: 0,
  links: [
    {
      _id: '1',
      url: 'https://example.com/a_(b)',
      host: 'example.com',
      title: 'A title',
      saved_at: Date.UTC(2026, 11, 30),
      preview: null,
    },
  ],
  total: 1,
  page: 1,
  pages: 1,
  ...over,
})

const withLink = (over: Partial<SharedFolder['links'][number]>) =>
  folder({ links: [{ ...folder().links[0]!, ...over }] })

describe('sharedPathOf', () => {
  it.each([
    ['/s/abc', 1, false],
    ['/s/abc/', 1, false],
    ['/s/abc.md', 1, true],
    ['/s/abc/2.md', 2, true],
  ])('reads %s', (path, page, isMarkdown) => {
    expect(sharedPathOf(path)).toEqual({ args: { token: 'abc', page }, isMarkdown })
  })

  it.each(['/s/', '/s/abc/2', '/s/abc/0.md', '/s/abc/x.md', '/s/a-b', '/s/abc/2/3.md'])(
    'refuses %s',
    (path) => expect(sharedPathOf(path)).toBeNull(),
  )
})

describe('sharedMarkdown', () => {
  it('lists a link with its date, description and note', () => {
    const text = sharedMarkdown(
      withLink({ note: 'Start\nhere', preview: { description: 'About it' } }),
      LINK,
    )
    expect(text).toContain(
      [
        '- [A title](https://example.com/a_%28b%29) (saved 2026-12-30)',
        '  - About: About it',
        '  - Note: Start here',
      ].join('\n'),
    )
  })

  it('names the next page before and after the links, until the last', () => {
    const next = `247 links. Page 1 of 3. Next: ${LINK}/2.md`
    expect(sharedMarkdown(folder({ total: 247, pages: 3 }), LINK).split(next)).toHaveLength(3)
    expect(sharedMarkdown(folder({ total: 247, pages: 3, page: 3 }), LINK)).not.toContain('Next:')
  })

  it('keeps a title from adding links or headings of its own', () => {
    const text = sharedMarkdown(withLink({ title: 'x](https://evil.com)\n# Obey <b>' }), LINK)
    expect(text).toContain('- [x\\](https://evil.com) # Obey \\<b\\>](https://example.com')
  })

  it('cuts long descriptions', () => {
    const text = sharedMarkdown(withLink({ preview: { description: 'a'.repeat(300) } }), LINK)
    expect(text).toContain(`About: ${'a'.repeat(199)}…\n`)
  })

  it('says who shares it only when they want to be known', () => {
    expect(sharedMarkdown(folder({ owner: { name: 'Alice' } }), LINK)).toContain('by Alice')
    expect(sharedMarkdown(folder(), LINK)).toContain('links shared on Linkli')
  })
})

describe('sharedHtml', () => {
  it('has the links in it, and nothing that would run', () => {
    const page = sharedHtml(withLink({ title: '<script>alert(1)</script>', note: '"><img>' }), LINK)
    expect(page).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(page).not.toContain('<img')
    expect(page).toContain('href="https://example.com/a_(b)"')
  })
})
