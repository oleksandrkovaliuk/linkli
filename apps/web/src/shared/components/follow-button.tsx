import { Button } from '@linkly/ui/web/button'
import { Link } from '@tanstack/react-router'
import { Placeholder } from '@/components/loading'
import type { useVisitor } from '../lib/use-visitor'

export function FollowButton({ visitor }: { visitor: ReturnType<typeof useVisitor> }) {
  const { isKnown, standing, isFollowPending, follow, unfollow } = visitor
  if (!isKnown)
    return (
      <Placeholder>
        <Button variant="outline">Follow</Button>
      </Placeholder>
    )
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
