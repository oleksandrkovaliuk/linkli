import { faviconOf, titleOfUrl } from '@linkly/shared'
import { countOf, cut, escapeHtml, oneLine } from './text'

/* Emails are tables with inline styles because that is what mail apps can draw. The colours are the
 * website's. Mail apps that know dark mode get its dark ones from the classes in DARK. */

export type Item = {
  url: string
  title: string
  change?: { added: string[]; removed: string[]; more: number }
  description?: string
  image?: string
}
export type Group = {
  site: string
  host: string
  items: Item[]
  /** Someone's shared folder, with links in it instead of posts. */
  isFolder?: boolean
}
type Saved = { url: string; title: string; host: string }

const INK = '#111111'
const MUTED = '#525252'
const FAINT = '#666666'
const CANVAS = '#efefef'
const TILE = '#f2f2f2'
const LINE = '#ededed'
const FONT = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"
const SHOWN_LINES = 3
export const SHOWN_ITEMS = 6
const SUBJECT_LENGTH = 200
const DESCRIPTION_LENGTH = 110
/** More than that overnight is a lot to carry. */
const MANY = 12
/** Stick's picture in px. It is cut where the card's edge goes: the head above it, the legs on it. */
const STICK = { width: 72, head: 42, legs: 30 }

const DARK = `@media (prefers-color-scheme:dark){
.canvas{background:#0a0a0a!important}.card{background:#171717!important}.tile{background:#1e1e1e!important}
.ink{color:#f2f2f2!important}.muted{color:#a1a1a1!important}.faint{color:#8a8a8a!important}
.line{border-color:#2b2b2b!important}.button{background:#f2f2f2!important;color:#111111!important}
.added{background:#14532d73!important;color:#4ade80!important}
.by-day{display:none!important}.by-night{display:block!important}}`

/** Addresses come from other people's sites. */
const href = (url: string) => (/^https?:\/\//i.test(url) ? escapeHtml(url) : '#')

/** Sitemaps list addresses without titles. */
const titleOf = ({ title, url }: { title: string; url: string }) =>
  /^https?:\/\//.test(title) ? titleOfUrl(url) : title

const link = (url: string, title: string, size = 16) =>
  `<a href="${href(url)}" class="ink" style="color:${INK};text-decoration:none;font-size:${size}px;line-height:1.35;font-weight:600;letter-spacing:-0.01em">${escapeHtml(title)}</a>`

const table = (rows: string, style = '') =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${style}">${rows}</table>`

function changeHtml({ added, removed, more }: NonNullable<Item['change']>): string {
  const line = (text: string, sign: string, kind: string, style: string) =>
    `<div class="${kind}" style="font-size:14px;line-height:1.5;padding:5px 10px;margin-top:4px;border-radius:8px;text-transform:none;${style}">${sign} ${escapeHtml(text)}</div>`
  const left =
    more + Math.max(0, added.length - SHOWN_LINES) + Math.max(0, removed.length - SHOWN_LINES)
  return [
    ...removed
      .slice(0, SHOWN_LINES)
      .map((t) => line(t, '−', 'tile muted', `background:${TILE};color:${MUTED}`)),
    ...added
      .slice(0, SHOWN_LINES)
      .map((t) => line(t, '+', 'added', `background:#ecfdf3;color:#14532d`)),
    left > 0
      ? `<div class="faint" style="font-size:13px;color:${FAINT};padding:4px 10px 0">and ${left} more ${left === 1 ? 'line' : 'lines'}</div>`
      : '',
  ].join('')
}

const picture = (item: Item, width: string, height: number) =>
  `<a href="${href(item.url)}"><img src="${href(item.image!)}" alt="" width="${width}" height="${height}" style="display:block;width:${width === '100%' ? width : `${width}px`};height:${height}px;object-fit:cover;border:0;border-radius:12px"></a>`

const describe = ({ description }: Item) =>
  description
    ? `<div class="muted" style="font-size:14px;line-height:1.45;color:${MUTED};margin-top:4px;text-transform:none">${escapeHtml(cut(oneLine(description), DESCRIPTION_LENGTH))}</div>`
    : ''

/** `isLead` gives the picture the whole width. */
function itemHtml(item: Item, isLead: boolean): string {
  const words = link(item.url, titleOf(item), isLead ? 18 : 16)
  if (item.change) return `${words}${changeHtml(item.change)}`
  if (!item.image) return `${words}${describe(item)}`
  if (isLead)
    return `${picture(item, '100%', 220)}<div style="margin-top:12px">${words}${describe(item)}</div>`
  return table(
    `<tr><td valign="top" style="padding-right:16px">${words}${describe(item)}</td><td valign="top" width="96">${picture(item, '96', 68)}</td></tr>`,
  )
}

function siteHtml({ site, host, isFolder }: Group): string {
  const name = `<span class="ink" style="font-size:14px;font-weight:600;color:${INK}">${escapeHtml(site)}</span>`
  if (isFolder)
    return `${name} <span class="faint" style="font-size:13px;color:${FAINT}">${escapeHtml(host)}</span>`
  const url = `https://${host}`
  // As a link of ours, or mail apps make a blue one of it.
  const address =
    site === host
      ? ''
      : ` <a href="${href(url)}" class="faint" style="font-size:13px;color:${FAINT};text-decoration:none">${escapeHtml(host)}</a>`
  return table(
    `<tr><td width="40"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td class="tile" width="28" height="28" align="center" valign="middle" style="background:${TILE};border-radius:9px"><img src="${escapeHtml(faviconOf(url, 64))}" alt="" width="16" height="16" style="display:block;border:0;border-radius:4px;filter:grayscale(1)"></td></tr></table></td><td valign="middle">${name}${address}</td></tr>`,
  )
}

const section = (inside: string) =>
  `<tr><td class="line" style="padding:24px 0;border-top:1px solid ${LINE}">${inside}</td></tr>`

function groupHtml(group: Group, lead?: Item): string {
  const rows = group.items
    .slice(0, SHOWN_ITEMS)
    .map((item) => `<div style="margin-top:20px">${itemHtml(item, item === lead)}</div>`)
    .join('')
  const left = group.items.length - SHOWN_ITEMS
  const more =
    left > 0
      ? `<div class="faint" style="font-size:13px;color:${FAINT};margin-top:16px">and ${left} more</div>`
      : ''
  return section(`${siteHtml(group)}${rows}${more}`)
}

/** Many sites give every page the same picture and words. Those say nothing about a post, so what
 * comes more than once is left out. */
function withoutRepeats(groups: Group[]): Group[] {
  const items = groups.flatMap((group) => group.items)
  const onlyOne = (key: 'image' | 'description', value: string | undefined) =>
    items.filter((item) => item[key] === value).length === 1 ? value : undefined
  return groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({
      ...item,
      image: onlyOne('image', item.image),
      description: onlyOne('description', item.description),
    })),
  }))
}

/** One picture opens the email: the first there is. */
function leadOf(groups: Group[]): Item | undefined {
  return groups
    .flatMap((group) => group.items.slice(0, SHOWN_ITEMS))
    .find((item) => item.image && !item.change)
}

/** Half of Stick, for a light mail app and for a dark one. */
function stick(appUrl: string, part: 'head' | 'legs'): string {
  const img = (look: 'light' | 'dark', kind: string, display: string) =>
    `<img src="${href(`${appUrl}/email/stick-${look}-${part}.png`)}" alt="" width="${STICK.width}" height="${STICK[part]}" class="${kind}" style="display:${display};border:0">`
  return img('light', 'by-day', 'block') + img('dark', 'by-night', 'none')
}

function layout(input: {
  title: string
  /** What Stick has to say about it. */
  says: string
  body: string
  appUrl: string
  offUrl: string
  offLabel: string
}): string {
  const { appUrl } = input
  const head = table(
    `<tr><td valign="bottom" class="faint" style="padding:0 0 10px 28px;font-size:14px;color:${FAINT}">${escapeHtml(input.says)}</td><td width="${STICK.width}" valign="bottom" style="padding-right:36px;line-height:0;font-size:0">${stick(appUrl, 'head')}</td></tr>`,
    'max-width:560px',
  )
  const top = table(
    `<tr><td valign="bottom" class="faint" style="padding-left:28px;font-size:14px;font-weight:600;color:${FAINT}">Linkli</td><td width="${STICK.width}" valign="top" style="padding-right:36px;line-height:0;font-size:0">${stick(appUrl, 'legs')}</td></tr>`,
  )
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${escapeHtml(input.title)}</title><style>${DARK}</style></head>
<body class="canvas ink" style="margin:0;background:${CANVAS};font-family:${FONT};color:${INK};text-transform:lowercase">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="canvas" style="background:${CANVAS}"><tr><td align="center" style="padding:28px 12px">
${head}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="card" style="max-width:560px;background:#ffffff;border-radius:24px"><tr><td>${top}</td></tr><tr><td style="padding:10px 28px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="padding-bottom:24px"><h1 class="ink" style="margin:0;font-size:26px;line-height:1.2;letter-spacing:-0.03em;color:${INK}">${escapeHtml(input.title)}</h1></td></tr>
${input.body}
<tr><td class="line" style="padding-top:24px;border-top:1px solid ${LINE}"><a href="${href(appUrl)}" class="button" style="display:inline-block;background:${INK};color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:11px 20px;border-radius:999px">Open Linkli</a></td></tr>
</table></td></tr></table>
<p style="font-size:12px;margin:18px 0 0"><a href="${href(input.offUrl)}" class="faint" style="color:${FAINT}">${escapeHtml(input.offLabel)}</a></p>
</td></tr></table></body></html>`
}

function groupText({ site, items }: Group): string {
  const shown = items.slice(0, SHOWN_ITEMS).map((item) => {
    const { removed = [], added = [] } = item.change ?? {}
    return [
      `- ${titleOf(item)}`,
      ...removed.slice(0, SHOWN_LINES).map((t) => `    - ${t}`),
      ...added.slice(0, SHOWN_LINES).map((t) => `    + ${t}`),
      `  ${item.url}`,
    ].join('\n')
  })
  const left = items.length - SHOWN_ITEMS
  return [site, ...shown, ...(left > 0 ? [`and ${left} more`] : [])].join('\n')
}

/** "3 new posts, 2 new links and 1 changed page" */
function summary(groups: Group[]): string {
  const links = groups.filter((g) => g.isFolder).flatMap((g) => g.items).length
  const items = groups.filter((g) => !g.isFolder).flatMap((g) => g.items)
  const changed = items.filter((i) => i.change).length
  const fresh = items.length - changed
  const parts = [
    ...(fresh > 0 ? [countOf(fresh, 'new post')] : []),
    ...(links > 0 ? [countOf(links, 'new link')] : []),
    ...(changed > 0 ? [countOf(changed, 'changed page')] : []),
  ]
  return [parts.slice(0, -1).join(', '), parts.at(-1)].filter(Boolean).join(' and ')
}

function originOf(groups: Group[]): string {
  if (groups.length === 1) return groups[0]!.site
  return countOf(groups.length, groups.some((group) => group.isFolder) ? 'place' : 'site')
}

function saysOf(count: number): string {
  if (count === 1) return 'quiet night. just this one'
  return count > MANY ? 'busy night. i carried it all' : 'did my rounds. look what i found'
}

export type Email = { subject: string; html: string; text: string }
type Links = { appUrl: string; offUrl: string }

export function recapEmail({
  groups,
  saved,
  appUrl,
  offUrl,
  says = saysOf(groups.flatMap((group) => group.items).length),
}: Links & { groups: Group[]; saved: Saved[]; says?: string }): Email {
  const title = summary(groups)
  const later = saved
    .map(
      (s) =>
        `<div style="margin-top:12px">${link(s.url, titleOf(s), 15)}<div style="font-size:13px"><a href="${href(s.url)}" class="faint" style="color:${FAINT};text-decoration:none">${escapeHtml(s.host)}</a></div></div>`,
    )
    .join('')
  const shown = withoutRepeats(groups)
  const lead = leadOf(shown)
  const body =
    shown.map((group) => groupHtml(group, lead)).join('') +
    (later
      ? section(
          `<div class="faint" style="font-size:14px;color:${FAINT}">You saved these a while ago</div>${later}`,
        )
      : '')
  const offLabel = 'Stop the morning recap'
  return {
    subject: cut(oneLine(`${title} from ${originOf(groups)}`), SUBJECT_LENGTH),
    html: layout({ title, says, body, appUrl, offUrl, offLabel }),
    text: [
      title,
      ...groups.map(groupText),
      ...(saved.length > 0
        ? [
            [
              'You saved these a while ago',
              ...saved.map((s) => `- ${titleOf(s)}\n  ${s.url}`),
            ].join('\n'),
          ]
        : []),
      `Open Linkli: ${appUrl}`,
      `${offLabel}: ${offUrl}`,
    ].join('\n\n'),
  }
}

export function alertEmail({ group, appUrl, offUrl }: Links & { group: Group }): Email {
  const shown = withoutRepeats([group])
  const [first] = group.items
  const title =
    group.items.length > 1
      ? `${summary([group])} from ${group.site}`
      : first!.change
        ? `${group.site} changed`
        : titleOf(first!)
  const offLabel = `Stop emails about ${group.site}`
  return {
    subject: group.items.length === 1 && !first!.change ? `${group.site}: ${title}` : title,
    html: layout({
      title,
      says: 'psst, this just came in',
      body: shown.map((one) => groupHtml(one, leadOf(shown))).join(''),
      appUrl,
      offUrl,
      offLabel,
    }),
    text: [title, groupText(group), `${offLabel}: ${offUrl}`].join('\n\n'),
  }
}

/** The page behind "stop" links. It asks first: mail scanners open every link they see. */
export function offPageHtml(state: 'ask' | 'done' | 'unknown', what: string): string {
  const inside = {
    ask: `<h1>Stop ${escapeHtml(what)}?</h1><form method="post"><button>Stop these emails</button></form>`,
    done: `<h1>Done</h1><p>You won't get ${escapeHtml(what)} anymore. You can turn it back on in Linkli.</p>`,
    unknown: `<h1>This link doesn't work anymore</h1><p>You can turn emails off in Linkli.</p>`,
  }[state]
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Linkli emails</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#efefef;color:${INK};font-family:${FONT}}main{background:#fff;border-radius:20px;padding:32px;margin:12px;max-width:380px}h1{font-size:22px;margin:0 0 12px;letter-spacing:-.02em}p{color:${MUTED};margin:0;line-height:1.5}button{font:600 14px ${FONT};background:${INK};color:#fff;border:0;border-radius:999px;padding:10px 18px;cursor:pointer}</style></head><body><main>${inside}</main></body></html>`
}
