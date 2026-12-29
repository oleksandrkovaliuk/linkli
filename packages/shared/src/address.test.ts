import { expect, test } from 'vite-plus/test'
import { isPrivateAddress, isSecretLink } from './address'

test.each([
  'http://localhost:3000',
  'http://printer',
  'http://nas.local/admin',
  'http://metadata.google.internal/',
  'http://127.0.0.1',
  'http://0x7f.1/',
  'http://2130706433/',
  'http://10.0.0.8/a',
  'http://172.20.1.1',
  'http://192.168.1.1',
  'http://169.254.169.254/latest/meta-data',
  'http://[::1]/',
  'http://localhost./',
  'https://me:secret@a.com',
  'file:///etc/passwd',
  'nonsense',
])('keeps away from %s', (url) => expect(isPrivateAddress(url)).toBe(true))

test.each(['https://a.com', 'http://8.8.8.8/x', 'http://172.40.1.1', 'https://localhost.dev'])(
  'opens %s',
  (url) => expect(isPrivateAddress(url)).toBe(false),
)

test.each([
  'https://a.com/reset-password?x=1',
  'https://a.com/newsletter/unsubscribe/abc',
  'https://a.com/verify-email/9f',
  'https://a.com/login?token=abc',
  'https://a.com/file.pdf?X-Amz-Signature=1',
  'https://a.com/in?access_token=1',
])('sees a secret in %s', (url) => expect(isSecretLink(url)).toBe(true))

test.each([
  'https://a.com/blog/how-to-reset-password-safely',
  'https://a.com/blog/verify-your-backups',
  'https://a.com/jobs?team=design',
  'https://a.com/design-tokens?page=2',
])('sees none in %s', (url) => expect(isSecretLink(url)).toBe(false))
