import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export const sourceKind = v.union(v.literal('rss'), v.literal('sitemap'), v.literal('page'))
export const postKind = v.union(v.literal('new'), v.literal('changed'))

export default defineSchema({
  users: defineTable({
    clerk_id: v.nullable(v.string()),
    name: v.nullable(v.string()),
    email: v.nullable(v.string()),
    last_name: v.nullable(v.string()),
    first_name: v.nullable(v.string()),
    image_url: v.nullable(v.string()),
  })
    .index('by_clerk_id', ['clerk_id'])
    .index('by_email', ['email']),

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
    next_check_at: v.number(),
    etag: v.optional(v.string()),
    last_modified: v.optional(v.string()),
    content_hash: v.optional(v.string()),
    /** Followed only because a saved link was watched; unwatching it removes the source. */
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
    /** When it counts as from: published, or for a changed page, noticed. Orders the feed. */
    at: v.optional(v.number()),
    read_at: v.optional(v.number()),
    snoozed_until: v.optional(v.number()),
  })
    .index('by_user_at', ['user_id', 'at'])
    .index('by_user_kind_at', ['user_id', 'kind', 'at'])
    .index('by_user_read', ['user_id', 'read_at'])
    .index('by_user_url', ['user_id', 'url'])
    .index('by_source_guid', ['source_id', 'guid']),

  collections: defineTable({
    user_id: v.id('users'),
    name: v.string(),
    created_at: v.number(),
  }).index('by_user', ['user_id']),

  saves: defineTable({
    user_id: v.id('users'),
    url: v.string(),
    title: v.string(),
    host: v.string(),
    collection_id: v.optional(v.id('collections')),
    post_id: v.optional(v.id('posts')),
    /** Set while the link is watched: the `url` of its sources rows. */
    source_url: v.optional(v.string()),
    read_at: v.optional(v.number()),
    snoozed_until: v.optional(v.number()),
    created_at: v.number(),
  })
    .index('by_user', ['user_id', 'created_at'])
    .index('by_user_url', ['user_id', 'url'])
    .index('by_collection', ['collection_id', 'created_at'])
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

  /** What each person did lately, and how to take it back. See lib/undo. */
  undos: defineTable({
    user_id: v.id('users'),
    label: v.string(),
    /** JSON. Missing when it can't be taken back. */
    steps: v.optional(v.string()),
    created_at: v.number(),
  }).index('by_user', ['user_id', 'created_at']),
})
