import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vite-plus/test'
import { Tabs, TabsList, TabsTab } from './tabs'

function render(variant: 'default' | 'line') {
  return renderToStaticMarkup(
    <Tabs defaultValue="playlist">
      <TabsList variant={variant} aria-label="What to send">
        <TabsTab value="content">Content</TabsTab>
        <TabsTab value="playlist">Playlist</TabsTab>
      </TabsList>
    </Tabs>,
  )
}

function tabList(markup: string) {
  const start = markup.indexOf('role="tablist"')
  return markup.slice(start, markup.indexOf('</div>', start))
}

describe('TabsList', () => {
  it.each(['default', 'line'] as const)(
    'renders one %s indicator inside the tab list',
    (variant) => {
      const markup = render(variant)
      expect(markup.match(/data-slot="tabs-indicator"/g)).toHaveLength(1)
      expect(tabList(markup)).toContain('data-slot="tabs-indicator"')
    },
  )

  it('keeps the tab roles and the selected tab', () => {
    const tabs = [...render('default').matchAll(/<button[^>]*>/g)].map(([tag]) => ({
      role: /role="([^"]+)"/.exec(tag)?.[1],
      selected: /aria-selected="([^"]+)"/.exec(tag)?.[1],
    }))
    expect(tabs).toEqual([
      { role: 'tab', selected: 'false' },
      { role: 'tab', selected: 'true' },
    ])
  })
})
