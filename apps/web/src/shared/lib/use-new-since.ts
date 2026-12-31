import * as React from 'react'
import { useMarkFolderSeenMutation } from '../api/mutations'

/**
 * Links added after this are new to whoever follows the folder. It stays as it was on arrival, though
 * looking marks the folder seen, and again for each newer link that comes in meanwhile.
 */
export function useNewSince(
  token: string,
  seenAt: number | null | undefined,
  newestAt: number | undefined,
) {
  const { mutate: markSeen } = useMarkFolderSeenMutation()
  const [newSince, setNewSince] = React.useState<number | null>(null)
  const isFollowing = typeof seenAt === 'number'
  if (isFollowing && newSince === null) setNewSince(seenAt)
  if (!isFollowing && newSince !== null) setNewSince(null)
  React.useEffect(() => {
    if (isFollowing) markSeen({ token })
  }, [isFollowing, newestAt, markSeen, token])
  return newSince
}
