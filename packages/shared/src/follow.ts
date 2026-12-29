import type { SourceKind } from './cadence'

/** What a person follows. How Linkli finds it out, a `SourceKind`, is for us to work out. */
export type Follow = 'posts' | 'changes'

/** A feed and a sitemap are two ways to learn of new posts. */
export const followOf = (kind: SourceKind): Follow => (kind === 'page' ? 'changes' : 'posts')
