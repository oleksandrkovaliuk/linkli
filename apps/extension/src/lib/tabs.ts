import type { Browser } from 'wxt/browser'
import { webUrl } from './env'

export type Tab = Browser.tabs.Tab

export type SavableTab = { id: number; url: string; title?: string }

export function isSavable(url: string | undefined): url is string {
  return Boolean(url && /^https?:/i.test(url))
}

export function isLinkliTab(tab: Tab) {
  return Boolean(tab.url?.startsWith(`${webUrl}/`))
}

export function closableTabs(tabs: Tab[]): SavableTab[] {
  return tabs.flatMap((tab) =>
    !tab.pinned && !isLinkliTab(tab) && tab.id !== undefined && isSavable(tab.url)
      ? [{ id: tab.id, url: tab.url, title: tab.title }]
      : [],
  )
}

export function hostOf(url: string | undefined) {
  if (!url) return ''
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}
