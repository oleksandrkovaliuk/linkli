/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as collections from "../collections.js";
import type * as crawler from "../crawler.js";
import type * as crons from "../crons.js";
import type * as emails from "../emails.js";
import type * as http from "../http.js";
import type * as lib_appUrl from "../lib/appUrl.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_bookmarks from "../lib/bookmarks.js";
import type * as lib_changes from "../lib/changes.js";
import type * as lib_email from "../lib/email.js";
import type * as lib_feed from "../lib/feed.js";
import type * as lib_follow from "../lib/follow.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_once from "../lib/once.js";
import type * as lib_open from "../lib/open.js";
import type * as lib_pages from "../lib/pages.js";
import type * as lib_pick from "../lib/pick.js";
import type * as lib_render from "../lib/render.js";
import type * as lib_rows from "../lib/rows.js";
import type * as lib_sample from "../lib/sample.js";
import type * as lib_sharedPage from "../lib/sharedPage.js";
import type * as lib_shares from "../lib/shares.js";
import type * as lib_snooze from "../lib/snooze.js";
import type * as lib_text from "../lib/text.js";
import type * as lib_undo from "../lib/undo.js";
import type * as posts from "../posts.js";
import type * as previews from "../previews.js";
import type * as saves from "../saves.js";
import type * as shares from "../shares.js";
import type * as sources from "../sources.js";
import type * as undo from "../undo.js";
import type * as usage from "../usage.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  collections: typeof collections;
  crawler: typeof crawler;
  crons: typeof crons;
  emails: typeof emails;
  http: typeof http;
  "lib/appUrl": typeof lib_appUrl;
  "lib/auth": typeof lib_auth;
  "lib/bookmarks": typeof lib_bookmarks;
  "lib/changes": typeof lib_changes;
  "lib/email": typeof lib_email;
  "lib/feed": typeof lib_feed;
  "lib/follow": typeof lib_follow;
  "lib/limits": typeof lib_limits;
  "lib/once": typeof lib_once;
  "lib/open": typeof lib_open;
  "lib/pages": typeof lib_pages;
  "lib/pick": typeof lib_pick;
  "lib/render": typeof lib_render;
  "lib/rows": typeof lib_rows;
  "lib/sample": typeof lib_sample;
  "lib/sharedPage": typeof lib_sharedPage;
  "lib/shares": typeof lib_shares;
  "lib/snooze": typeof lib_snooze;
  "lib/text": typeof lib_text;
  "lib/undo": typeof lib_undo;
  posts: typeof posts;
  previews: typeof previews;
  saves: typeof saves;
  shares: typeof shares;
  sources: typeof sources;
  undo: typeof undo;
  usage: typeof usage;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
  checks: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"checks">;
  firecrawl: import("@firecrawl/firecrawl-convex/_generated/component.js").ComponentApi<"firecrawl">;
};
