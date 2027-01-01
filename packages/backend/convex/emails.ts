import { Resend } from '@convex-dev/resend'
import { DAY, HOUR, isSecretLink } from '@linkly/shared'
import { ConvexError, v } from 'convex/values'
import { components, internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import { httpAction, internalMutation, internalQuery, type MutationCtx } from './_generated/server'
import { authedMutation, authedQuery } from './lib/auth'
import { appUrl } from './lib/appUrl'
import {
  alertEmail,
  offPageHtml,
  recapEmail,
  type Email,
  type Group,
  SHOWN_ITEMS,
} from './lib/email'
import { limits, minutes, tooMany } from './lib/limits'
import { storedPreview } from './lib/pages'
import { sampleEmail } from './lib/sample'
import { isSnoozed } from './lib/snooze'
import { followedBy, newLinksIn } from './lib/shares'
import { nextRecap } from './users'

const USERS_AT_ONCE = 50
const MAX_POSTS = 200
const REMINDED = 3
/** A link saved yesterday isn't forgotten yet. */
const FORGOTTEN_AFTER = 3 * DAY
/** How long an email waits for the previews it shows. One that isn't there by then is left out. */
const PREVIEWS_TAKE_MS = 15 * 1000
const MAX_PREVIEWS = 30
/** Someone who changes time zones all day still gets one recap, not one for each morning. */
const BETWEEN_RECAPS = 12 * HOUR

const resend: Resend = new Resend(components.resend, { testMode: false })

const ready = () => !!process.env.RESEND_API_KEY

function offUrl(user: Doc<'users'>, sourceId?: Id<'sources'>) {
  const url = new URL('/email/off', process.env.CONVEX_SITE_URL)
  url.searchParams.set('token', user.email_token ?? '')
  if (sourceId) url.searchParams.set('source', sourceId)
  return url.toString()
}

async function send(ctx: MutationCtx, to: string, off: string, key: string, email: Email) {
  await resend.sendEmail(ctx, {
    from: process.env.EMAIL_FROM ?? 'Linkli <hi@linkli.tech>',
    to,
    ...email,
    headers: [
      { name: 'List-Unsubscribe', value: `<${off}>` },
      { name: 'List-Unsubscribe-Post', value: 'List-Unsubscribe=One-Click' },
    ],
    idempotencyKey: key,
  })
}

const itemOf = ({ url, title, change }: Doc<'posts'>) => ({ url, title, change })

/** What came in since the last recap and hasn't been seen, by site. */
async function news(ctx: MutationCtx, user: Doc<'users'>, since: number): Promise<Group[]> {
  const posts = await ctx.db
    .query('posts')
    .withIndex('by_user_read', (q) =>
      q.eq('user_id', user._id).eq('read_at', undefined).gt('_creationTime', since),
    )
    .order('desc')
    .take(MAX_POSTS)
  const now = Date.now()
  const groups = new Map<Id<'sources'>, Group | null>()
  for (const post of posts) {
    if (post.alerted_at || isSnoozed(post, now)) continue
    if (!groups.has(post.source_id)) {
      const source = await ctx.db.get(post.source_id)
      groups.set(
        post.source_id,
        source && !source.muted ? { site: siteOf(source), host: source.host, items: [] } : null,
      )
    }
    groups.get(post.source_id)?.items.push(itemOf(post))
  }
  return [...groups.values()].filter((group) => group !== null)
}

/** Links that came into followed folders and haven't been seen, by folder. */
async function folderNews(ctx: MutationCtx, user: Doc<'users'>, since: number): Promise<Group[]> {
  const groups: Group[] = []
  for (const folder of await followedBy(ctx, user._id)) {
    const links = await newLinksIn(ctx, folder, Math.max(since, folder.follow.seen_at))
    if (links.length === 0) continue
    const items = links.map(({ url, title }) => ({ url, title }))
    groups.push({ site: folder.collection.name, host: 'shared folder', isFolder: true, items })
  }
  return groups
}

/** The site's name without its tagline. */
const siteOf = (source: Doc<'sources'>) => source.title.split(/\s[—–|·-]\s/)[0] ?? source.title

/** Old unread links from Read later, those not brought up for the longest first. */
async function forgotten(ctx: MutationCtx, user: Doc<'users'>) {
  const now = Date.now()
  const unread = await ctx.db
    .query('saves')
    .withIndex('by_user_collection_read', (q) =>
      q.eq('user_id', user._id).eq('collection_id', undefined).eq('read_at', undefined),
    )
    .take(1000)
  return unread
    .filter((s) => s.created_at < now - FORGOTTEN_AFTER && !isSnoozed(s, now))
    .sort((a, b) => (a.reminded_at ?? 0) - (b.reminded_at ?? 0) || a.created_at - b.created_at)
    .slice(0, REMINDED)
}

const shownIn = (groups: Group[]) => groups.flatMap((group) => group.items.slice(0, SHOWN_ITEMS))

/** Has the previews that are missing read. False when none are. */
async function askForPreviews(ctx: MutationCtx, groups: Group[]): Promise<boolean> {
  const urls = new Set<string>()
  for (const { url, change } of shownIn(groups)) {
    if (urls.size === MAX_PREVIEWS) break
    if (!change && !isSecretLink(url) && !(await storedPreview(ctx, url))) urls.add(url)
  }
  if (urls.size === 0) return false
  await ctx.scheduler.runAfter(0, internal.previews.fill, { urls: [...urls] })
  return true
}

async function withPreviews(ctx: MutationCtx, groups: Group[]): Promise<Group[]> {
  return Promise.all(
    groups.map(async (group) => ({
      ...group,
      items: await Promise.all(
        group.items.map(async (item, i) => {
          const preview = i < SHOWN_ITEMS && !item.change && (await storedPreview(ctx, item.url))
          return preview
            ? { ...item, description: preview.description, image: preview.image }
            : item
        }),
      ),
    })),
  )
}

async function allNews(ctx: MutationCtx, user: Doc<'users'>, since: number): Promise<Group[]> {
  return [...(await news(ctx, user, since)), ...(await folderNews(ctx, user, since))]
}

/** Nothing new, no email. */
async function sendRecap(ctx: MutationCtx, user: Doc<'users'>, since: number, key: string) {
  if (!user.email) return
  const groups = await withPreviews(ctx, await allNews(ctx, user, since))
  if (groups.length === 0) return
  const saved = await forgotten(ctx, user)
  const off = offUrl(user)
  await send(
    ctx,
    user.email,
    off,
    key,
    recapEmail({ groups, saved, appUrl: appUrl(), offUrl: off }),
  )
  for (const save of saved) await ctx.db.patch(save._id, { reminded_at: Date.now() })
}

export const sendDue = internalMutation({
  args: {},
  handler: async (ctx) => {
    if (!ready()) return
    const due = await ctx.db
      .query('users')
      .withIndex('by_recap_at', (q) => q.gt('recap_at', 0).lte('recap_at', Date.now()))
      .take(USERS_AT_ONCE)
    for (const user of due)
      await ctx.scheduler.runAfter(0, internal.emails.recap, { userId: user._id })
  },
})

export const recap = internalMutation({
  args: { userId: v.id('users') },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId)
    const now = Date.now()
    if (!user?.recap_at || user.recap_at > now) return
    if (user.last_recap_at && now - user.last_recap_at < BETWEEN_RECAPS) {
      await ctx.db.patch(userId, { recap_at: nextRecap(user, now) })
      return
    }
    const since = Math.max(user.last_recap_at ?? now - DAY, now - 7 * DAY)
    const key = `recap:${userId}:${user.recap_at}`
    await ctx.db.patch(userId, { last_recap_at: now, recap_at: nextRecap(user, now) })
    // On its own, so that one that fails is skipped rather than tried again every few minutes for good.
    await ctx.scheduler.runAfter(0, internal.emails.recapSince, { userId, since, key })
  },
})

export const recapSince = internalMutation({
  args: {
    userId: v.id('users'),
    since: v.number(),
    key: v.string(),
    /** The previews have had their time. */
    waited: v.optional(v.boolean()),
  },
  handler: async (ctx, { waited, ...args }) => {
    const user = await ctx.db.get(args.userId)
    if (!user) return
    const isWaiting = !waited && (await askForPreviews(ctx, await allNews(ctx, user, args.since)))
    if (isWaiting)
      await ctx.scheduler.runAfter(PREVIEWS_TAKE_MS, internal.emails.recapSince, {
        ...args,
        waited: true,
      })
    else await sendRecap(ctx, user, args.since, args.key)
  },
})

/** Whether emails can be sent at all, for the settings to say so. */
export const available = authedQuery({ args: {}, handler: async () => ready() })

/** To see one without waiting for the morning, or a sample when there is no news.
 * The next recap still tells everything. */
export const recapNow = authedMutation({
  args: {},
  handler: async (ctx) => {
    if (!ready()) throw new ConvexError({ code: 'OFF', message: 'Emails are not set up yet' })
    const { ok, retryAfter } = await limits.limit(ctx, 'recapNow', { key: ctx.user._id })
    if (!ok) throw tooMany(`Try again in ${minutes(retryAfter)}`)
    const daily = await limits.limit(ctx, 'recapNowDaily', { key: ctx.user._id })
    if (!daily.ok || !(await limits.limit(ctx, 'recapsNow')).ok)
      throw tooMany('No more of these today. Try again tomorrow')

    const { user } = ctx
    if (!user.email)
      throw new ConvexError({ code: 'INVALID', message: 'You have no email address' })
    const now = Date.now()
    const since = now - 7 * DAY
    const key = `now:${user._id}:${now}`
    if ((await allNews(ctx, user, since)).length > 0) {
      await ctx.scheduler.runAfter(0, internal.emails.recapSince, { userId: user._id, since, key })
      return
    }
    const off = offUrl(user)
    await send(ctx, user.email, off, key, sampleEmail({ appUrl: appUrl(), offUrl: off }))
  },
})

export const alert = internalMutation({
  args: {
    sourceId: v.id('sources'),
    postIds: v.array(v.id('posts')),
    waited: v.optional(v.boolean()),
  },
  handler: async (ctx, { sourceId, postIds, waited }) => {
    const source = await ctx.db.get(sourceId)
    const user = source && (await ctx.db.get(source.user_id))
    if (!ready() || !source?.alert || !user?.email) return
    const posts = (await Promise.all(postIds.map((id) => ctx.db.get(id)))).filter(
      (post) => post !== null && !post.read_at && !post.alerted_at,
    ) as Doc<'posts'>[]
    if (posts.length === 0) return
    const items = posts.map(itemOf)
    const found = { site: siteOf(source), host: source.host, items }
    if (!waited && (await askForPreviews(ctx, [found]))) {
      const args = { sourceId, postIds, waited: true }
      await ctx.scheduler.runAfter(PREVIEWS_TAKE_MS, internal.emails.alert, args)
      return
    }
    // Over the limit it isn't lost: the recap brings what no alert did.
    if (!(await limits.limit(ctx, 'alertsEach', { key: user._id })).ok) return
    if (!(await limits.limit(ctx, 'alerts')).ok) return
    const off = offUrl(user, sourceId)
    const [group = found] = await withPreviews(ctx, [found])
    await send(
      ctx,
      user.email,
      off,
      `alert:${posts[0]!._id}`,
      alertEmail({ group, appUrl: appUrl(), offUrl: off }),
    )
    for (const post of posts) await ctx.db.patch(post._id, { alerted_at: Date.now() })
  },
})

const offArgs = { token: v.string(), source: v.optional(v.string()) }

/** What a "stop" link is about, or null when it is no longer good. */
export const offSubject = internalQuery({
  args: offArgs,
  handler: async (ctx, { token, source }) => {
    const user = token
      ? await ctx.db
          .query('users')
          .withIndex('by_email_token', (q) => q.eq('email_token', token))
          .unique()
      : null
    if (!user) return null
    if (!source) return { userId: user._id, what: 'the morning recap' }
    const id = ctx.db.normalizeId('sources', source)
    const found = id && (await ctx.db.get(id))
    if (!found || found.user_id !== user._id) return null
    return { userId: user._id, sourceId: found._id, what: `emails about ${siteOf(found)}` }
  },
})

export const turnOff = internalMutation({
  args: { userId: v.id('users'), sourceId: v.optional(v.id('sources')) },
  handler: async (ctx, { userId, sourceId }) => {
    if (sourceId) await ctx.db.patch(sourceId, { alert: false })
    else await ctx.db.patch(userId, { recap_off: true, recap_at: undefined })
  },
})

const page = (html: string, status = 200) =>
  new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8' } })

function offParams(request: Request) {
  const { searchParams } = new URL(request.url)
  return { token: searchParams.get('token') ?? '', source: searchParams.get('source') ?? undefined }
}

export const offPage = httpAction(async (ctx, request) => {
  const subject = await ctx.runQuery(internal.emails.offSubject, offParams(request))
  return subject ? page(offPageHtml('ask', subject.what)) : page(offPageHtml('unknown', ''), 404)
})

export const off = httpAction(async (ctx, request) => {
  const subject = await ctx.runQuery(internal.emails.offSubject, offParams(request))
  if (!subject) return page(offPageHtml('unknown', ''), 404)
  const { what, ...ids } = subject
  await ctx.runMutation(internal.emails.turnOff, ids)
  return page(offPageHtml('done', what))
})

export const cleanUp = internalMutation({
  args: {},
  handler: async (ctx) => {
    await ctx.scheduler.runAfter(0, components.resend.lib.cleanupOldEmails, { olderThan: 7 * DAY })
    await ctx.scheduler.runAfter(0, components.resend.lib.cleanupAbandonedEmails, {
      olderThan: 28 * DAY,
    })
  },
})
