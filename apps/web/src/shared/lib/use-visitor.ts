import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { signInLocation } from '@/lib/auth-gate'
import { useSaveLinkMutation } from '@/saves'
import { useFollowFolderMutation, useUnfollowFolderMutation } from '../api/mutations'
import { listedStanding, sessionQuery, standingQuery } from '../api/queries'
import { keepIntent, takeIntent, type Intent } from './intent'
import { useNewSince } from './use-new-since'

/** What the one looking at a shared folder can do with it. Those signed out sign in first. */
export function useVisitor(token: string, newestAt: number | undefined) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const { data: isSignedIn, isError: isUnchecked } = useQuery(sessionQuery())
  const { data, isPending } = useQuery({
    ...standingQuery(token),
    enabled: !!isSignedIn,
    placeholderData: () => listedStanding(client, token),
  })
  const standing = isSignedIn === false ? undefined : data
  const isKnown = isSignedIn === false || isUnchecked || !isPending
  const { mutate: follow, isPending: isFollowPending } = useFollowFolderMutation()
  const { mutate: unfollow } = useUnfollowFolderMutation()
  const { mutate: save } = useSaveLinkMutation()

  const newSince = useNewSince(token, standing?.seenAt, newestAt)

  const carryOut = (intent: Intent) => {
    if (intent.do === 'follow') follow({ token })
    if (intent.do === 'save') save(intent.link)
  }

  async function act(intent: Intent) {
    if (await client.fetchQuery({ ...sessionQuery(), staleTime: 0 })) return carryOut(intent)
    keepIntent(intent)
    await navigate(signInLocation(`/s/${token}`))
  }

  const onSession = React.useEffectEvent(() => {
    const intent = takeIntent(token)
    if (intent) carryOut(intent)
  })
  React.useEffect(() => {
    if (isSignedIn) onSession()
  }, [isSignedIn])

  return {
    /** False until we know whose folder it is to them. Then nothing may be offered yet. */
    isKnown,
    standing,
    /** Links added after this are new to them. Null for those who don't follow the folder. */
    newSince,
    isFollowPending,
    follow: () => void act({ token, do: 'follow' }),
    unfollow: () => unfollow({ token }),
    /** The owner has these links already. */
    save:
      isKnown && !standing?.ownId
        ? (link: { url: string; title: string }) => void act({ token, do: 'save', link })
        : undefined,
  }
}
