import { Button } from '@linkly/ui/web/button'
import { Link } from '@tanstack/react-router'
import type { useVisitor } from '../lib/use-visitor'

export function FollowButton({ visitor }: { visitor: ReturnType<typeof useVisitor> }) {
  const { standing, isFollowPending, follow, unfollow } = visitor
  if (standing?.ownId)
    return (
      <Button
        variant="outline"
        render={<Link to="/folders/$collectionId" params={{ collectionId: standing.ownId }} />}
      >
        Edit
      </Button>
    )
  if (standing?.isFollowing)
    return (
      <Button variant="outline" onClick={unfollow}>
        Unfollow
      </Button>
    )
  return (
    <Button variant="outline" loading={isFollowPending} onClick={follow}>
      Follow
    </Button>
  )
}
