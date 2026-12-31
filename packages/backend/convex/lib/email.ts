import { titleOfUrl } from '@linkly/shared'
import { countOf, cut, escapeHtml, oneLine } from './text'

/* Emails are tables with inline styles because that is what mail apps can draw. */

export type Item = {
  url: string
  title: string
  change?: { added: string[]; removed: string[]; more: number }
}
export type Group = {
  site: string
  host: string
  items: Item[]
  /** Someone's shared folder, with links in it instead of posts. */
  isFolder?: boolean
}
type Saved = { url: string; title: string; host: string }

const INK = '#171717'
const MUTED = '#737373'
const FAINT = '#a3a3a3'
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"
const SHOWN_LINES = 3
const SHOWN_ITEMS = 6
const SUBJECT_LENGTH = 200

/** Addresses come from other people's sites. */
const href = (url: string) => (/^https?:\/\//i.test(url) ? escapeHtml(url) : '#')

/** Sitemaps list addresses without titles. */
const titleOf = ({ title, url }: { title: string; url: string }) =>
  /^https?:\/\//.test(title) ? titleOfUrl(url) : title

const link = (url: string, title: string, size = 16) =>
  `<a href="${href(url)}" style="color:${INK};text-decoration:none;font-size:${size}px;line-height:1.4;font-weight:600">${escapeHtml(title)}</a>`

function changeHtml({ added, removed, more }: NonNullable<Item['change']>): string {
  const line = (text: string, sign: string, style: string) =>
    `<div style="font-size:14px;line-height:1.5;padding:3px 10px;margin-top:3px;border-radius:6px;${style}">${sign} ${escapeHtml(text)}</div>`
  const left =
    more + Math.max(0, added.length - SHOWN_LINES) + Math.max(0, removed.length - SHOWN_LINES)
  return [
    ...removed.slice(0, SHOWN_LINES).map((t) => line(t, '−', `background:#f5f5f5;color:${MUTED}`)),
    ...added.slice(0, SHOWN_LINES).map((t) => line(t, '+', `background:#ecfdf3;color:#14532d`)),
    left > 0
      ? `<div style="font-size:13px;color:${FAINT};padding:4px 10px 0">and ${left} more ${left === 1 ? 'line' : 'lines'}</div>`
      : '',
  ].join('')
}

function groupHtml({ site, host, items }: Group): string {
  const rows = items
    .slice(0, SHOWN_ITEMS)
    .map(
      (item) =>
        `<div style="margin-top:10px">${link(item.url, titleOf(item))}${item.change ? changeHtml(item.change) : ''}</div>`,
    )
    .join('')
  const left = items.length - SHOWN_ITEMS
  return `<tr><td style="padding:20px 0;border-top:1px solid #ededed">
<div style="font-size:13px;color:${MUTED}">${escapeHtml(site)}${site === host ? '' : ` <span style="color:${FAINT}">${escapeHtml(host)}</span>`}</div>
${rows}${left > 0 ? `<div style="font-size:13px;color:${FAINT};margin-top:10px">and ${left} more</div>` : ''}</td></tr>`
}

function layout(input: {
  title: string
  body: string
  appUrl: string
  offUrl: string
  offLabel: string
}): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${escapeHtml(input.title)}</title></head>
<body style="margin:0;background:#efefef;font-family:${FONT};color:${INK}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px"><tr><td style="padding:28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="padding-bottom:20px"><div style="font-size:13px;font-weight:600;color:${MUTED}">Linkli</div>
<h1 style="margin:6px 0 0;font-size:24px;line-height:1.25;letter-spacing:-0.02em">${escapeHtml(input.title)}</h1></td></tr>
${input.body}
<tr><td style="padding-top:20px;border-top:1px solid #ededed"><a href="${href(input.appUrl)}" style="display:inline-block;background:${INK};color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:999px">Open Linkli</a></td></tr>
</table></td></tr></table>
<p style="font-size:12px;color:${MUTED};margin:16px 0 0"><a href="${href(input.offUrl)}" style="color:${MUTED}">${escapeHtml(input.offLabel)}</a></p>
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

export type Email = { subject: string; html: string; text: string }
type Links = { appUrl: string; offUrl: string }

export function recapEmail({
  groups,
  saved,
  appUrl,
  offUrl,
}: Links & { groups: Group[]; saved: Saved[] }): Email {
  const title = summary(groups)
  const later = saved
    .map(
      (s) =>
        `<div style="margin-top:10px">${link(s.url, titleOf(s), 15)}<div style="font-size:13px;color:${FAINT}">${escapeHtml(s.host)}</div></div>`,
    )
    .join('')
  const body =
    groups.map(groupHtml).join('') +
    (later
      ? `<tr><td style="padding:20px 0;border-top:1px solid #ededed"><div style="font-size:13px;color:${MUTED}">You saved these a while ago</div>${later}</td></tr>`
      : '')
  const offLabel = 'Stop the morning recap'
  return {
    subject: cut(oneLine(`${title} from ${originOf(groups)}`), SUBJECT_LENGTH),
    html: layout({ title, body, appUrl, offUrl, offLabel }),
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
    html: layout({ title, body: groupHtml(group), appUrl, offUrl, offLabel }),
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
