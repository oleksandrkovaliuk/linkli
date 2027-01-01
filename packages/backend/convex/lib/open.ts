import { ASKED_NOT_TO, hostOf, isPrivateAddress } from '@linkly/shared'

export const USER_AGENT = 'LinkliBot/1.0 (+https://linkli.tech)'

const MAX_REDIRECTS = 10
/** For a whole page, redirects included. One that never ends would hold up everyone's checks. */
const TIMEOUT_MS = 20 * 1000

function deadline(): AbortSignal {
  const abort = new AbortController()
  setTimeout(() => abort.abort(new Error('Took too long to answer')), TIMEOUT_MS)
  return abort.signal
}

/** Sites whose owners asked us to stay away, as our terms promise: BLOCKED_SITES="a.com, b.org". */
export function isBlocked(url: string, list = process.env.BLOCKED_SITES ?? ''): boolean {
  const host = hostOf(url)
  return list
    .toLowerCase()
    .split(/[\s,]+/)
    .some((site) => site !== '' && (host === site || host.endsWith(`.${site}`)))
}

/** Why Linkli won't open an address, or nothing when it may. */
export function refusal(url: string): string | undefined {
  if (isPrivateAddress(url)) return 'Not an address on the open web'
  if (isBlocked(url)) return ASKED_NOT_TO
}

/** Every page we read is opened here. Follows redirects itself: a public page can point to a private one. */
export async function openUrl(
  input: string,
  init: { headers?: Record<string, string>; signal?: AbortSignal } = {},
): Promise<{ url: string; response: Response }> {
  const signal = init.signal ?? deadline()
  let url = input
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const refused = refusal(url)
    if (refused) throw new Error(refused)
    const response = await fetch(url, {
      signal,
      headers: { 'user-agent': USER_AGENT, ...init.headers },
      redirect: 'manual',
    })
    const next = [301, 302, 303, 307, 308].includes(response.status)
      ? response.headers.get('location')
      : null
    if (!next) return { url, response }
    url = new URL(next, url).toString()
  }
  throw new Error('Too many redirects')
}
