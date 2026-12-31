const KEY = 'linkly-intent'
/** ms. After that they have moved on, and it would surprise them. */
const LASTS = 15 * 60_000

/**
 * What a visitor pressed before being asked to sign in, to be done once they are back. Kept in the
 * tab and not in the address, or a link could make someone follow a folder.
 */
export type Intent = { token: string } & (
  | { do: 'follow' }
  | { do: 'save'; link: { url: string; title: string } }
)

export function keepIntent(intent: Intent) {
  sessionStorage.setItem(KEY, JSON.stringify({ intent, at: Date.now() }))
}

/** Gives it once. One left behind, or for another folder, is dropped. */
export function takeIntent(token: string): Intent | null {
  const kept = sessionStorage.getItem(KEY)
  if (!kept) return null
  sessionStorage.removeItem(KEY)
  const { intent, at } = JSON.parse(kept) as { intent: Intent; at: number }
  return intent.token === token && Date.now() - at < LASTS ? intent : null
}
