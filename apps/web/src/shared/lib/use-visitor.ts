import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useSaveLinkMutation } from '@/saves'
import {
  useFollowFolderMutation,
  useMarkFolderSeenMutation,
  useUnfollowFolderMutation,
} from '../api/mutations'
import { sessionQuery, standingQuery } from '../api/queries'
import { keepIntent, takeIntent, type Intent } from './intent'

/** What the one looking at a shared folder can do with it. Those signed out sign in first. */
export function useVisitor(token: string) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const { data: isSignedIn } = useQuery(sessionQuery())
  const { data: standing } = useQuery({ ...standingQuery(token), enabled: !!isSignedIn })
  const { mutate: follow, isPending: isFollowPending } = useFollowFolderMutation()
  const { mutate: unfollow } = useUnfollowFolderMutation()
  const { mutate: save } = useSaveLinkMutation()

  const { mutate: markSeen } = useMarkFolderSeenMutation()
  // As it was on arrival: looking at the folder is what moves it on.
  const [newSince, setNewSince] = React.useState<number | null>(null)
  const seenAt = standing?.seenAt ?? null
  if (newSince === null && seenAt !== null) setNewSince(seenAt)
  const hasArrived = newSince !== null
  React.useEffect(() => {
    if (hasArrived) markSeen({ token })
  }, [hasArrived, markSeen, token])

  const carryOut = (intent: Intent) => {
    if (intent.do === 'follow') follow({ token })
    if (intent.do === 'save') save(intent.link)
  }

  async function act(intent: Intent) {
    if (await client.fetchQuery({ ...sessionQuery(), staleTime: 0 })) return carryOut(intent)
    keepIntent(intent)
    await navigate({
      to: '/sign-in/$',
      params: { _splat: '' },
      search: { return_to: `/s/${token}` },
    })
  }

  const onSession = React.useEffectEvent(() => {
    const intent = takeIntent(token)
    if (intent) carryOut(intent)
  })
  React.useEffect(() => {
    if (isSignedIn) onSession()
  }, [isSignedIn])

  return {
    standing,
    /** Links added after this are new to them. Null for those who don't follow the folder. */
    newSince,
    isFollowPending,
    follow: () => void act({ token, do: 'follow' }),
    unfollow: () => unfollow({ token }),
    save: (link: { url: string; title: string }) => void act({ token, do: 'save', link }),
  }
}
