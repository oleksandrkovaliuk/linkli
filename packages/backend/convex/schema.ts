import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export const sourceKind = v.union(v.literal('rss'), v.literal('sitemap'), v.literal('page'))
export const postKind = v.union(v.literal('new'), v.literal('changed'))

export const cadence = v.union(v.literal('hour'), v.literal('day'), v.literal('week'))
export const change = v.object({
  added: v.array(v.string()),
  removed: v.array(v.string()),
  /** Lines left out. */
  more: v.number(),
})

export const follow = v.union(v.literal('posts'), v.literal('changes'))
export const spent = v.union(v.literal('own'), v.literal('shared'))

export const followFailure = v.union(
  /** Following as much as one person can. */
  v.literal('full'),
  /** The page can't be opened, or shouldn't be. */
  v.literal('closed'),
  /** No feed or sitemap to read new posts from. */
  v.literal('no-posts'),
)

export default defineSchema({
  users: defineTable({
    clerk_id: v.nullable(v.string()),
    name: v.nullable(v.string()),
    email: v.nullable(v.string()),
    last_name: v.nullable(v.string()),
    first_name: v.nullable(v.string()),
    image_url: v.nullable(v.string()),
    timezone: v.optional(v.string()),
    /** When the next morning recap goes out. Missing when recaps are off. */
    recap_at: v.optional(v.number()),
    recap_off: v.optional(v.boolean()),
    last_recap_at: v.optional(v.number()),
    /** Lets links in emails turn them off without signing in. */
    email_token: v.optional(v.string()),
  })
    .index('by_clerk_id', ['clerk_id'])
    .index('by_email', ['email'])
    .index('by_recap_at', ['recap_at'])
    .index('by_email_token', ['email_token']),

  sources: defineTable({
    user_id: v.id('users'),
    url: v.string(),
    host: v.string(),
    title: v.string(),
    kind: sourceKind,
    watch_url: v.string(),
    muted: v.boolean(),
    error_count: v.number(),
    last_error: v.optional(v.string()),
    last_checked_at: v.optional(v.number()),
    /** When the site last had something new. Quiet sites are checked less often. */
    last_news_at: v.optional(v.number()),
    next_check_at: v.number(),
    etag: v.optional(v.string()),
    last_modified: v.optional(v.string()),
    /** Of what was last read, to tell quickly that nothing is new. */
    content_hash: v.optional(v.string()),
    /** Pages only. When missing, daily, or weekly for one that needs a browser. */
    every: v.optional(cadence),
    /** Whether the page has to be opened in a browser. Unknown until the first check. */
    rendered: v.optional(v.boolean()),
    /** Out of browser checks until then. */
    paused_until: v.optional(v.number()),
    /** Whose ran out: this person's own, or the ones everyone shares. */
    paused_by: v.optional(spent),
    /** Emails about it at once, without waiting for the recap. */
    alert: v.optional(v.boolean()),
    /** Followed only because a saved link is; unfollowing it removes the source. */
    from_save: v.optional(v.boolean()),
    created_at: v.number(),
  })
    .index('by_user', ['user_id'])
    .index('by_user_url', ['user_id', 'url'])
    .index('by_next_check', ['next_check_at']),

  posts: defineTable({
    user_id: v.id('users'),
    source_id: v.id('sources'),
    guid: v.string(),
    url: v.string(),
    title: v.string(),
    kind: postKind,
    published_at: v.optional(v.number()),
    discovered_at: v.number(),
    /** When it counts as from: published, or noticed, for a changed page and for what a site had when followed. Orders the feed. */
    at: v.optional(v.number()),
    read_at: v.optional(v.number()),
    snoozed_until: v.optional(v.number()),
    /** What came and went, for a changed page. */
    change: v.optional(change),
    /** Sent in an alert, so the recap leaves it out. */
    alerted_at: v.optional(v.number()),
  })
    .index('by_user_at', ['user_id', 'at'])
    .index('by_user_kind_at', ['user_id', 'kind', 'at'])
    .index('by_user_read', ['user_id', 'read_at'])
    .index('by_user_url', ['user_id', 'url'])
    .index('by_source_guid', ['source_id', 'guid'])
    .index('by_source_at', ['source_id', 'at'])
    .index('by_source_read', ['source_id', 'read_at']),

  /** What a source looked like at the last check. Apart from it, being up to hundreds of kilobytes. */
  snapshots: defineTable({
    source_id: v.id('sources'),
    /** A page's lines, or the hashes of the addresses in a sitemap. */
    text: v.string(),
    /** JSON of lib/changes Memory. */
    memory: v.optional(v.string()),
    /** Looked at twice, so what moves by itself is known. */
    settled: v.boolean(),
  }).index('by_source', ['source_id']),

  collections: defineTable({
    user_id: v.id('users'),
    name: v.string(),
    /** What the folder is for, in its owner's words. */
    description: v.optional(v.string()),
    created_at: v.number(),
  }).index('by_user', ['user_id']),

  /** Folders that anyone with the link can read. Without a row, only their owner can. */
  shares: defineTable({
    user_id: v.id('users'),
    collection_id: v.id('collections'),
    /** The secret part of the link. */
    token: v.string(),
    /** Says nothing about who shares it. */
    anonymous: v.boolean(),
    created_at: v.number(),
  })
    .index('by_token', ['token'])
    .index('by_collection', ['collection_id'])
    .index('by_user', ['user_id']),

  /** Who follows which shared folder. Turning the link off ends them all. */
  folder_follows: defineTable({
    user_id: v.id('users'),
    share_id: v.id('shares'),
    /** What was added after this is new to them. */
    seen_at: v.number(),
    created_at: v.number(),
  })
    .index('by_user_share', ['user_id', 'share_id'])
    .index('by_share', ['share_id']),

  saves: defineTable({
    user_id: v.id('users'),
    url: v.string(),
    title: v.string(),
    host: v.string(),
    collection_id: v.optional(v.id('collections')),
    post_id: v.optional(v.id('posts')),
    /** Set while the link is followed: the `url` of its sources rows. */
    source_url: v.optional(v.string()),
    /** Which of those rows. All of them, for links followed before there was a choice. */
    follow: v.optional(follow),
    /** Why the last try to follow it came to nothing. */
    follow_failed: v.optional(followFailure),
    /** Why they kept it, in their words. */
    note: v.optional(v.string()),
    read_at: v.optional(v.number()),
    snoozed_until: v.optional(v.number()),
    /** When a recap last brought it up. */
    reminded_at: v.optional(v.number()),
    /** When it came into its folder, which may be long after it was saved. Missing for old links. */
    added_at: v.optional(v.number()),
    created_at: v.number(),
  })
    .index('by_user', ['user_id', 'created_at'])
    .index('by_user_url', ['user_id', 'url'])
    .index('by_collection', ['collection_id', 'created_at'])
    .index('by_collection_added', ['collection_id', 'added_at'])
    /** Read later is the links in no collection. */
    .index('by_user_collection', ['user_id', 'collection_id', 'created_at'])
    .index('by_user_collection_read', ['user_id', 'collection_id', 'read_at']),

  /** What pages say about themselves, for preview cards. The same for everyone, so kept by address. */
  previews: defineTable({
    url: v.string(),
    description: v.optional(v.string()),
    image: v.optional(v.string()),
    video: v.optional(v.string()),
    fetched_at: v.number(),
  }).index('by_url', ['url']),

  /** Pages opened in a browser each month. The row without a person is everyone's together. */
  browser_checks: defineTable({
    user_id: v.optional(v.id('users')),
    month: v.string(),
    used: v.number(),
  }).index('by_user_month', ['user_id', 'month']),

  /** What each person did lately, and how to take it back. See lib/undo. */
  undos: defineTable({
    user_id: v.id('users'),
    label: v.string(),
    /** JSON. Missing when it can't be taken back. */
    steps: v.optional(v.string()),
    created_at: v.number(),
  }).index('by_user', ['user_id', 'created_at']),
})
