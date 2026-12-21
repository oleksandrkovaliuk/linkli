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

export type SaveResult = { ok: true; message: string } | { ok: false; message: string }

export type ExtensionMessage =
  | { type: 'overlay:state' }
  | { type: 'overlay:save'; url: string; title: string; collectionId: string | null }
  | { type: 'overlay:save-window'; collectionId: string | null }
  | { type: 'overlay:choose'; collectionId: string | null }
  | { type: 'overlay:open-app' }

/** Background → overlay. */
export type OverlayPush = { type: 'overlay:update'; state: OverlayState } | { type: 'overlay:toggle' }
