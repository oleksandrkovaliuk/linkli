import { describe, expect, it } from 'vite-plus/test'
import { alertEmail, type Item, recapEmail } from './email'
import { sampleEmail } from './sample'

const links = { appUrl: 'https://app.test', offUrl: 'https://off.test/?token=1&source=2' }
const post = { url: 'https://a.dev/one', title: 'One' }
const price = {
  url: 'https://b.dev/pricing',
  title: 'Pricing',
  change: { added: ['$39'], removed: ['$29'], more: 0 },
}

describe('recapEmail', () => {
  const email = recapEmail({
    ...links,
    groups: [
      { site: 'A', host: 'a.dev', items: [post, post] },
      { site: 'B', host: 'b.dev', items: [price] },
    ],
    saved: [{ url: 'https://c.dev/x', title: 'Old link', host: 'c.dev' }],
  })

  it('says in the subject what came in', () => {
    expect(email.subject).toBe('2 new posts and 1 changed page from 2 sites')
  })

  it('counts the links of shared folders on their own', () => {
    const folder = { site: 'Design', host: 'shared folder', isFolder: true, items: [post, post] }
    const site = { site: 'A', host: 'a.dev', items: [post, price] }
    const subjectOf = (groups: Parameters<typeof recapEmail>[0]['groups']) =>
      recapEmail({ ...links, groups, saved: [] }).subject
    expect(subjectOf([folder])).toBe('2 new links from Design')
    expect(subjectOf([site, folder])).toBe(
      '1 new post, 2 new links and 1 changed page from 2 places',
    )
  })

  it("keeps a folder's name to one line of the subject", () => {
    const folder = { site: 'De\nsign', host: 'shared folder', isFolder: true, items: [post] }
    expect(recapEmail({ ...links, groups: [folder], saved: [] }).subject).toBe(
      '1 new link from De sign',
    )
  })

  it('shows what a page says about itself, and no picture beside what changed', () => {
    const image = 'https://a.dev/one.png'
    const told = { ...post, description: 'About one', image }
    const htmlOf = (item: Item) =>
      recapEmail({ ...links, groups: [{ site: 'A', host: 'a.dev', items: [item] }], saved: [] })
        .html
    expect(htmlOf(told)).toContain('About one')
    expect(htmlOf(told)).toContain(image)
    expect(htmlOf({ ...price, image })).not.toContain(image)
  })

  it('leaves out what a site says about every page', () => {
    const logo = 'https://a.dev/logo.png'
    const items = ['One', 'Two'].map((title) => ({
      ...post,
      title,
      description: 'A blog',
      image: logo,
    }))
    const group = { site: 'A', host: 'a.dev', items }
    const { html } = recapEmail({ ...links, groups: [group], saved: [] })
    expect(html).toContain('Two')
    expect(html).not.toContain(logo)
    expect(html).not.toContain('A blog')
  })

  it('shows what changed, the old links and the way out, also as plain text', () => {
    for (const body of [email.html, email.text])
      for (const part of ['$29', '$39', 'Old link', 'Stop the morning recap'])
        expect(body).toContain(part)
  })
})

describe('alertEmail', () => {
  const alert = (item: Item) =>
    alertEmail({ ...links, group: { site: 'A', host: 'a.dev', items: [item] } })

  it('leads with the title of a new post', () => {
    expect(alert(post).subject).toBe('A: One')
  })

  it("keeps a site's markup and script addresses out", () => {
    const { html } = alert({
      url: 'javascript:alert(1)',
      title: '<img src=x onerror=y>',
      description: '<img src=x onerror=y>',
      image: 'javascript:alert(2)',
    })
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('javascript:')
  })
})

it('says that a sample is one, and only leads to Linkli', () => {
  const { subject, html } = sampleEmail({ ...links, offUrl: 'https://app.test/off' })
  expect(subject).toContain('sample')
  expect(html).toContain('just a sample')
  const hosts = [...html.matchAll(/href="([^"]+)"/g)].map(([, url]) => new URL(url!).host)
  expect(new Set(hosts)).toEqual(new Set(['app.test']))
})
