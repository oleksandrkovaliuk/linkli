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
    read_at: v.optional(v.number()),
    snoozed_until: v.optional(v.number()),
  })
    .index('by_user_discovered', ['user_id', 'discovered_at'])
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
    .index('by_collection', ['collection_id', 'created_at']),
})
