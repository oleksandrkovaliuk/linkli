/** Where the last known state is kept, so the card can open with it. */
export const CACHE_KEY = 'linkly:overlay-state'

export type OverlayCollection = { id: string; name: string; count: number; hosts: string[] }

export type OverlayState = {
  /** null until the first check finishes on a fresh install. */
  signedIn: boolean | null
  collections: OverlayCollection[]
  collectionId: string | null
  /** The shortcut Chrome actually assigned, like "⇧⌘S". Empty when unset. */
  shortcut: string
  closableCount: number
}

/** Before anything is known. */
export const EMPTY_STATE: OverlayState = {
  signedIn: null,
  collections: [],
  collectionId: null,
  shortcut: '',
  closableCount: 0,
}

/** saveId is there when the save can be undone. */
export type SaveResult =
  | { ok: true; message: string; saveId?: string }
  | { ok: false; message: string }

export type CreateResult =
  | { ok: true; collection: OverlayCollection }
  | { ok: false; message: string }

export type ExtensionMessage =
  | { type: 'overlay:cached' }
  | { type: 'overlay:state' }
  | { type: 'overlay:save'; url: string; title: string; collectionId: string | null }
  | { type: 'overlay:save-window'; collectionId: string | null }
  | { type: 'overlay:choose'; collectionId: string | null }
  | { type: 'overlay:create-collection'; name: string }
  | { type: 'overlay:undo'; saveId: string }
  | { type: 'overlay:open-app' }
  | { type: 'overlay:shortcuts' }

/** Background → overlay. */
export type OverlayPush =
  | { type: 'overlay:update'; state: OverlayState }
  | { type: 'overlay:toggle'; via: 'shortcut' | 'icon' }
  | { type: 'overlay:mount' }

/** The overlay's answer to a toggle: it acted on its open card, or it's closed and waits for a mount. */
export type ToggleReply = 'handled' | 'closed'
