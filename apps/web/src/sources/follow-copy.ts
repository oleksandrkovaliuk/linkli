import { placeOf, type Follow } from '@linkly/shared'

/** The one way to say what is followed, wherever it is said. */
export const followLabel = (follow: Follow, url: string) =>
  follow === 'posts' ? `New posts from ${placeOf(url)}` : 'Changes to this page'

export const FOLLOW_SHORT: Record<Follow, string> = {
  posts: 'New posts',
  changes: 'Changes to this page',
}
