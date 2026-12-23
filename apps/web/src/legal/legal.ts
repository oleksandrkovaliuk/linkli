import { sit } from '@linkly/ui/stick/sit'

const svg = document.querySelector<SVGSVGElement>('#stick')
if (svg) sit(svg)

/* Going between the two pages swaps the text, so nothing reloads and Stick stays where he is. Browsers without the
   Navigation API follow the link as usual. */
const PAGES = ['/privacy', '/terms']

/** The part of the Navigation API used here, which TypeScript doesn't know yet. */
interface NavigateEvent extends Event {
  canIntercept: boolean
  navigationType: 'push' | 'replace' | 'reload' | 'traverse'
  hashChange: boolean
  destination: { url: string }
  intercept(options: { handler: () => Promise<void> }): void
}
const { navigation } = window as Window & { navigation?: EventTarget }

if (navigation) {
  const pages = new Map(PAGES.map((path) => [path, load(path)]))
  navigation.addEventListener('navigate', (e) => {
    const event = e as NavigateEvent
    const url = new URL(event.destination.url)
    const page = pages.get(url.pathname)
    if (!page || !event.canIntercept || event.hashChange || event.navigationType === 'reload')
      return
    event.intercept({ handler: async () => show(await page) })
  })
}

function show(page: Document | null) {
  if (!page) return location.reload()
  document.title = page.title
  for (const part of ['nav', 'article'])
    document.querySelector(part)!.replaceWith(page.querySelector(part)!.cloneNode(true))
}

async function load(path: string) {
  const response = await fetch(path).catch(() => null)
  return response?.ok ? new DOMParser().parseFromString(await response.text(), 'text/html') : null
}
