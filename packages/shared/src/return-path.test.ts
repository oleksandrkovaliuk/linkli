import { expect, it } from 'vite-plus/test'
import { returnPathOf } from './return-path'

const ORIGIN = 'https://linkli.tech'

it('keeps a path of this site whole', () => {
  expect(returnPathOf('/folders/abc?filter=new#top', ORIGIN)).toBe('/folders/abc?filter=new#top')
})

it.each([
  'https://evil.com',
  '//evil.com',
  '/\\evil.com',
  '/.//evil.com',
  '/x/..//evil.com',
  '/\t/evil.com',
  'javascript:alert(1)',
  'evil.com',
  '',
  undefined,
])('refuses %j', (value) => {
  expect(returnPathOf(value, ORIGIN)).toBeUndefined()
})

it.each(['/sign-in', '/sign-in/?return_to=/later', '/sso-callback'])(
  'does not come back to %s',
  (path) => {
    expect(returnPathOf(path, ORIGIN)).toBeUndefined()
  },
)
