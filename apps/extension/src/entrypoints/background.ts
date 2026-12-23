import { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { createClerkClient } from '@clerk/chrome-extension/client'
import { ConvexHttpClient } from 'convex/browser'
import { browser } from 'wxt/browser'
import { defineBackground } from 'wxt/utils/define-background'
import { describeError } from '@/lib/convex-errors'
import { clerkPublishableKey, clerkSyncHost, convexUrl, webUrl } from '@/lib/env'
import {
  CACHE_KEY,
  type CreateResult,
  type ExtensionMessage,
  type OverlayPush,
  type OverlayState,
  type SaveResult,
  type ToggleReply,
} from '@/lib/messages'
import { closableTabs, isSavable } from '@/lib/tabs'

const OVERLAY_SCRIPT = '/content-scripts/overlay.js'

const convex = new ConvexHttpClient(convexUrl)
/** Clerk reads the web app's session cookie before every request, so nothing keeps a copy of it. */
const keepNothing = {
  createKey: (...keys: string[]) => keys.join('|'),
  get: () => Promise.resolve(undefined),
  set: () => Promise.resolve(),
  remove: () => Promise.resolve(),
}
const makeClerk = () =>
  createClerkClient({
    publishableKey: clerkPublishableKey,
    syncHost: clerkSyncHost,
    storageCache: keepNothing,
    background: true,
  })
let clerk: ReturnType<typeof makeClerk> | null = null
let synced = false
/** Collections made here so far, so a list fetched before one was made is never shown after it. */
let created = 0

/**
 * One Clerk client per worker while signed in: creating it is the slow part and it caches tokens.
 * Signed out (or failed), it's dropped so the next call reads the web app's session again.
 */
async function convexToken() {
  clerk ??= makeClerk()
  try {
    const client = await clerk
    const token = (await client?.session?.getToken({ template: 'convex' })) ?? null
    if (!token) clerk = null
    return token
  } catch (error) {
    clerk = null
    throw error
  }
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
    stored ?? {
      signedIn: null,
      collections: [],
      collectionId: null,
      shortcut: '',
      closableCount: 0,
    }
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
  let next: OverlayState
  try {
    await authorize()
    let before = created
    let collections = await convex.query(api.collections.list, {})
    while (before !== created) {
      before = created
      collections = await convex.query(api.collections.list, {})
    }
    // Read only now: a box may have been picked while the list was on its way.
    const cached = await readCache()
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
  } catch (error) {
    // No dev-browser cookie means the web app was never signed in on this browser.
    const signedOut =
      error instanceof Error &&
      (error.message === 'signed-out' || error.message.includes('authenticate this browser'))
    console.warn('[linkly] refresh:', signedOut ? 'no Clerk session found on the web app' : error)
    // Only a missing session means signed out; a network or Clerk hiccup keeps what we knew.
    const cached = await readCache()
    // Whoever uses this browser next should not see what the last person kept.
    next = signedOut ? { ...cached, signedIn: false, collections: [], collectionId: null } : cached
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
    const saveId = await convex.mutation(api.saves.save, {
      url,
      title,
      collectionId: (collectionId ?? undefined) as Id<'collections'> | undefined,
    })
    return { ok: true, message: `Saved to ${await collectionName(collectionId)}`, saveId }
  } catch (error) {
    if (error instanceof Error && error.message === 'signed-out')
      return { ok: false, message: 'Sign in to Linkli to save' }
    return { ok: false, message: describeError(error) }
  }
}

/** Makes a collection and picks it. */
async function createCollection(name: string): Promise<CreateResult> {
  try {
    await authorize()
    const id = await convex.mutation(api.collections.create, { name })
    created++
    const collection = { id, name: name.trim(), count: 0, hosts: [] }
    const cached = await readCache()
    await writeCache({
      ...cached,
      collections: [...cached.collections.filter((c) => c.id !== id), collection],
      collectionId: id,
    })
    return { ok: true, collection }
  } catch (error) {
    if (error instanceof Error && error.message === 'signed-out')
      return { ok: false, message: 'Sign in to Linkli first' }
    return { ok: false, message: describeError(error) }
  }
}

async function undoSave(saveId: string): Promise<string> {
  try {
    await authorize()
    const done = await convex.mutation(api.undo.last, { about: saveId })
    return done?.undone ? 'Undone' : 'Nothing to undo'
  } catch (error) {
    return describeError(error)
  }
}

async function collectionName(collectionId: string | null) {
  const { collections } = await readCache()
  return collections.find((c) => c.id === collectionId)?.name ?? 'Read later'
}

async function saveWindow(windowId: number, collectionId: string | null): Promise<SaveResult> {
  const tabs = closableTabs(await browser.tabs.query({ windowId }))
  if (tabs.length === 0) return { ok: false, message: 'No tabs to save' }
  try {
    await authorize()
    await convex.mutation(api.saves.saveMany, {
      tabs: tabs.map(({ url, title }) => ({ url, title })),
      collectionId: (collectionId ?? undefined) as Id<'collections'> | undefined,
      closed: true,
    })
    const fresh = await browser.tabs.create({ windowId, active: false })
    await browser.tabs.remove(tabs.map((t) => t.id))
    if (fresh.id !== undefined) await browser.tabs.update(fresh.id, { active: true })
    return { ok: true, message: `Saved ${tabs.length} tabs` }
  } catch (error) {
    return { ok: false, message: describeError(error) }
  }
}

const DEFAULT_TITLE = 'Save to Linkli'

/** A short badge, with the reason in the icon's tooltip while it shows. */
async function flashBadge(tabId: number | undefined, text: string, title = DEFAULT_TITLE) {
  await browser.action.setBadgeBackgroundColor({ color: '#111111' })
  await browser.action.setBadgeTextColor?.({ color: '#ffffff' })
  await browser.action.setBadgeText({ text, tabId })
  await browser.action.setTitle({ title, tabId })
  setTimeout(() => {
    void browser.action.setBadgeText({ text: '', tabId })
    void browser.action.setTitle({ title: DEFAULT_TITLE, tabId })
  }, 2400)
}

/**
 * The shortcut and the icon open the card. With it open, the shortcut saves (or swaps the saved
 * pill for a fresh card) and the icon closes it.
 */
async function toggleOverlay(
  tab: { id?: number; url?: string; title?: string } | undefined,
  via: 'shortcut' | 'icon',
) {
  const target = tab ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0]
  if (target?.id === undefined) return
  // Browser pages (new tab, settings, extensions) can't be saved or drawn on.
  if (!isSavable(target.url))
    return flashBadge(target.id, '–', 'Linkli works on web pages, not browser pages like this one')
  const push: OverlayPush = { type: 'overlay:toggle', via }
  const reply = (await browser.tabs.sendMessage(target.id, push).catch(() => undefined)) as
    | ToggleReply
    | undefined
  if (reply === 'handled') return
  // Closed or not injected yet: either way this press opens the card.
  if (reply === 'closed') {
    await browser.tabs.sendMessage(target.id, { type: 'overlay:mount' } satisfies OverlayPush)
    return
  }
  try {
    await browser.scripting.executeScript({ target: { tabId: target.id }, files: [OVERLAY_SCRIPT] })
  } catch (error) {
    console.error(error)
    await flashBadge(target.id, '–', 'This page blocks extensions, so Linkli can’t open here')
  }
}

export default defineBackground(() => {
  // Scripts in web pages, the card's own included, have to ask for what is stored.
  void browser.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })
  // Someone signed in or out on the web app: forget who it was.
  browser.cookies.onChanged.addListener(({ cookie }) => {
    if (!/^__(client|clerk_db_jwt)/.test(cookie.name)) return
    clerk = null
    synced = false
  })
  browser.commands.onCommand.addListener((command, tab) => {
    if (command === 'open-linkly') void toggleOverlay(tab, 'shortcut')
  })
  browser.action.onClicked.addListener((tab) => void toggleOverlay(tab, 'icon'))
  // Warm the cache so the first open of the day is instant too.
  browser.runtime.onStartup.addListener(() => void refresh(undefined, undefined))
  browser.runtime.onInstalled.addListener(() => void refresh(undefined, undefined))

  browser.runtime.onMessage.addListener((raw, sender) => {
    const message = raw as ExtensionMessage
    const tabId = sender.tab?.id
    const windowId = sender.tab?.windowId
    switch (message.type) {
      case 'overlay:cached':
        return readCache()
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
      case 'overlay:undo':
        return undoSave(message.saveId)
      case 'overlay:create-collection':
        return createCollection(message.name)
      case 'overlay:save-window':
        return windowId === undefined
          ? Promise.resolve({ ok: false, message: 'No window' })
          : saveWindow(windowId, message.collectionId)
      case 'overlay:shortcuts':
        // Chrome only lets the user change a shortcut, so take them to the page for it.
        return browser.tabs.create({ url: 'chrome://extensions/shortcuts' }).then(() => undefined)
      case 'overlay:open-app':
        return browser.tabs.create({ url: webUrl }).then(() => undefined)
      default:
        return undefined
    }
  })
})
