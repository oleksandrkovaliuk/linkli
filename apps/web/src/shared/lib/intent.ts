const KEY = 'linkly-intent'

/**
 * What a visitor pressed before being asked to sign in, to be done once they are back. Kept in the
 * tab and not in the address, or a link could make someone follow a folder.
 */
export type Intent = { token: string } & (
  | { do: 'follow' }
  | { do: 'save'; link: { url: string; title: string } }
)

export function keepIntent(intent: Intent) {
  sessionStorage.setItem(KEY, JSON.stringify(intent))
}

/** Gives it once. One left behind for another folder is dropped. */
export function takeIntent(token: string): Intent | null {
  const kept = sessionStorage.getItem(KEY)
  if (!kept) return null
  sessionStorage.removeItem(KEY)
  const intent = JSON.parse(kept) as Intent
  return intent.token === token ? intent : null
}
