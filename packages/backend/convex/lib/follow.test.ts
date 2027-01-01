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

test('stops reading a page that is far too big', async () => {
  const chunk = new Uint8Array(1024 * 1024)
  let sent = 0
  const endless = new ReadableStream<Uint8Array>({
    pull(controller) {
      sent += 1
      controller.enqueue(chunk)
    },
  })
  await expect(readText(new Response(endless))).rejects.toThrow('Too big to read')
  expect(sent).toBeLessThan(20)
})
