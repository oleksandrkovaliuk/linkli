import { expect, test } from 'vite-plus/test'
import { readText } from './follow'

const latin = new Uint8Array([0x49, 0x6d, 0xe1, 0x67])

test('reads pages in the alphabet they say they use', async () => {
  const typed = new Response(latin, {
    headers: { 'content-type': 'text/html; charset=ISO-8859-1' },
  })
  expect(await readText(typed)).toBe('Imág')
  const meta = new TextEncoder().encode('<meta charset="windows-1251">')
  expect(await readText(new Response(new Uint8Array([...meta, 0xcf])))).toContain('П')
  expect(await readText(new Response('Привіт'))).toBe('Привіт')
})
