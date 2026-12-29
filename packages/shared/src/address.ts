const LOCAL_NAME = /(^|\.)(localhost|local|internal|intranet|lan|home\.arpa)$/

/** Addresses inside a network, which nobody outside it should be able to have us open. */
export function isPrivateAddress(url: string): boolean {
  if (!URL.canParse(url)) return true
  const { protocol, hostname, username, password } = new URL(url)
  if (!/^https?:$/.test(protocol) || username || password) return true
  const host = hostname.replace(/\.$/, '')
  // URL writes every form of an IPv4 address, such as 0x7f.1, as four numbers.
  const ip = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(host)
  if (ip) {
    const [a, b] = [Number(ip[1]), Number(ip[2])]
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 100 && b >= 64 && b < 128) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b < 32) ||
      (a === 192 && (b === 168 || b === 0)) ||
      (a === 198 && (b === 18 || b === 19))
    )
  }
  // No site worth following is known only by an IPv6 address.
  return host.startsWith('[') || !host.includes('.') || LOCAL_NAME.test(host)
}

const SECRET_STEP =
  /^(reset|forgot|new|change|set)[-_]?password$|^password[-_]?reset$|^(unsubscribe|opt[-_]?out|log[-_]?out|sign[-_]?out|magic[-_]?link|accept[-_]?invite)$|^(verify|confirm|activate)[-_]?(email|account)?$/i
const SECRET_PARAM =
  /^(token|otp|ticket|signature|sig|x-amz-signature|oobcode|.+[-_]token|(access|auth|reset|invite|login)token)$/i

/** Links that do something once, or let in whoever has them. Opening one could use it up. */
export function isSecretLink(url: string): boolean {
  if (!URL.canParse(url)) return false
  const { pathname, searchParams } = new URL(url)
  return (
    pathname.split('/').some((step) => SECRET_STEP.test(step)) ||
    [...searchParams.keys()].some((name) => SECRET_PARAM.test(name))
  )
}

/** What a check of a site says when its owner asked us to stay away. */
export const ASKED_NOT_TO = 'This site asked not to be checked'
