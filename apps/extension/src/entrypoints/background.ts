import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { createClerkClient } from '@clerk/chrome-extension/client'
import { ConvexHttpClient } from 'convex/browser'
import { browser } from 'wxt/browser'
import { defineBackground } from 'wxt/utils/define-background'
import { describeError } from '@/lib/convex-errors'
import { clerkPublishableKey, clerkSyncHost, convexUrl, webUrl } from '@/lib/env'
import type { ExtensionMessage, OverlayPush, OverlayState, SaveResult } from '@/lib/messages'
import { closableTabs, isSavable } from '@/lib/tabs'

const CACHE_KEY = 'linkly:overlay-state'
const OVERLAY_SCRIPT = '/content-scripts/overlay.js'

const convex = new ConvexHttpClient(convexUrl)
let clerk: ReturnType<typeof createClerkClient> | null = null
let synced = false

/** One Clerk client per worker: creating it is the slow part, tokens are cached inside it. */
async function convexToken() {
  clerk ??= createClerkClient({
    publishableKey: clerkPublishableKey,
    syncHost: clerkSyncHost,
    background: true,
  })
  const client = await clerk
  return (await client.session?.getToken({ template: 'convex' })) ?? null
}

async function authorize() {
  const token = await convexToken()
  if (!token) throw new Error('signed-out')
  convex.setAuth(token)
  if (!synced) {
    await convex.mutation(api.users.sync, {})
    synced = true
  }
}

async function readCache(): Promise<OverlayState> {
  const stored = (await browser.storage.local.get(CACHE_KEY))[CACHE_KEY] as OverlayState | undefined
  return (
    stored ?? { signedIn: null, collections: [], collectionId: null, shortcut: '', closableCount: 0 }
  )
}

async function writeCache(state: OverlayState) {
  await browser.storage.local.set({ [CACHE_KEY]: state })
}

async function liveExtras(windowId: number | undefined) {
  const [commands, tabs] = await Promise.all([
    browser.commands.getAll(),
    windowId === undefined ? Promise.resolve([]) : browser.tabs.query({ windowId }),
  ])
  return {
    shortcut: commands.find((c) => c.name === 'open-linkly')?.shortcut ?? '',
    closableCount: closableTabs(tabs).length,
  }
}

/** Fetch fresh collections and sign-in state, store them, and push them to the overlay. */
async function refresh(tabId: number | undefined, windowId: number | undefined) {
  const cached = await readCache()
  let next: OverlayState
  try {
    await authorize()
    const collections = await convex.query(api.collections.list, {})
    next = {
      ...cached,
      signedIn: true,
      collections: collections.map((c) => ({
        id: c._id,
        name: c.name,
        count: c.count,
        hosts: c.recent.map((r) => r.host),
      })),
    }
    if (next.collectionId && !next.collections.some((c) => c.id === next.collectionId)) {
      next.collectionId = null
    }
  } catch {
    next = { ...cached, signedIn: false }
  }
  next = { ...next, ...(await liveExtras(windowId)) }
  await writeCache(next)
  if (tabId !== undefined) {
    const push: OverlayPush = { type: 'overlay:update', state: next }
    await browser.tabs.sendMessage(tabId, push).catch(() => undefined)
  }
}

async function save(url: string, title: string, collectionId: string | null): Promise<SaveResult> {
  try {
    await authorize()
    await convex.mutation(api.saves.save, {
      url,
      title,
      collectionId: (collectionId ?? undefined) as Id<'collections'> | undefined,
    })
    return { ok: true, message: await savedLabel(collectionId) }
  } catch (error) {
    return { ok: false, message: describeError(error) }
  }
}

async function savedLabel(collectionId: string | null) {
  const { collections } = await readCache()
  const name = collections.find((c) => c.id === collectionId)?.name
  return `Saved to ${name ?? 'Read later'}`
}

async function saveWindow(windowId: number, collectionId: string | null): Promise<SaveResult> {
  const tabs = closableTabs(await browser.tabs.query({ windowId }))
  if (tabs.length === 0) return { ok: false, message: 'No tabs to save' }
  try {
    await authorize()
    await convex.mutation(api.saves.saveMany, {
      tabs: tabs.map(({ url, title }) => ({ url, title })),
      collectionId: (collectionId ?? undefined) as Id<'collections'> | undefined,
    })
    const fresh = await browser.tabs.create({ windowId, active: false })
    await browser.tabs.remove(tabs.map((t) => t.id))
    if (fresh.id !== undefined) await browser.tabs.update(fresh.id, { active: true })
    return { ok: true, message: `Saved ${tabs.length} tabs` }
  } catch (error) {
    return { ok: false, message: describeError(error) }
  }
}

async function flashBadge(tabId: number | undefined, text: string) {
  await browser.action.setBadgeBackgroundColor({ color: '#111111' })
  await browser.action.setBadgeTextColor?.({ color: '#ffffff' })
  await browser.action.setBadgeText({ text, tabId })
  setTimeout(() => void browser.action.setBadgeText({ text: '', tabId }), 1600)
}

/** Open the overlay, or, when it is already open, tell it to save (press the shortcut twice). */
async function toggleOverlay(tab: { id?: number; url?: string } | undefined) {
  const target = tab ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0]
  if (target?.id === undefined) return
  if (!isSavable(target.url)) return flashBadge(target.id, '–')
  const push: OverlayPush = { type: 'overlay:toggle' }
  const alive = await browser.tabs
    .sendMessage(target.id, push)
    .then(() => true)
    .catch(() => false)
  if (alive) return
  try {
    await browser.scripting.executeScript({ target: { tabId: target.id }, files: [OVERLAY_SCRIPT] })
  } catch (error) {
    console.error(error)
    await flashBadge(target.id, '–')
  }
}

export default defineBackground(() => {
  browser.commands.onCommand.addListener((command, tab) => {
    if (command === 'open-linkly') void toggleOverlay(tab)
  })
  browser.action.onClicked.addListener((tab) => void toggleOverlay(tab))
  // Warm the cache so the first open of the day is instant too.
  browser.runtime.onStartup.addListener(() => void refresh(undefined, undefined))
  browser.runtime.onInstalled.addListener(() => void refresh(undefined, undefined))

  browser.runtime.onMessage.addListener((raw, sender) => {
    const message = raw as ExtensionMessage
    const tabId = sender.tab?.id
    const windowId = sender.tab?.windowId
    switch (message.type) {
      case 'overlay:state':
        return readCache().then(async (cached) => {
          void refresh(tabId, windowId)
          return { ...cached, ...(await liveExtras(windowId)) }
        })
      case 'overlay:choose':
        return readCache().then((cached) =>
          writeCache({ ...cached, collectionId: message.collectionId }),
        )
      case 'overlay:save':
        return save(message.url, message.title, message.collectionId)
      case 'overlay:save-window':
        return windowId === undefined
          ? Promise.resolve({ ok: false, message: 'No window' })
          : saveWindow(windowId, message.collectionId)
      case 'overlay:open-app':
        return browser.tabs.create({ url: webUrl }).then(() => undefined)
      default:
        return undefined
    }
  })
})
