import type { Id } from '@linkly/backend/data-model'
import { Button } from '@linkly/ui/web/button'
import { Dialog, DialogTrigger } from '@linkly/ui/web/dialog'
import { useQuery } from '@tanstack/react-query'
import { useTurnOnSharingMutation } from '../api/mutations'
import { shareQuery } from '../api/queries'
import { ShareSettings } from './share-settings'

type ShareButtonProps = {
  id: Id<'collections'>
  name: string
  /** What the list of folders says, which is there from the start. */
  wasShared: boolean
}

/** Shares a folder right away, and shows its link and who can open it. */
export function ShareButton({ id, name, wasShared }: ShareButtonProps) {
  const { data: share } = useQuery(shareQuery(id))
  const isShared = share === undefined ? wasShared : !!share
  const turnOnMutation = useTurnOnSharingMutation()

  function onOpenChange(open: boolean) {
    if (open && !isShared) turnOnMutation.mutate({ collectionId: id })
  }

  return (
    <Dialog onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="ghost" />}>
        {isShared ? 'Shared' : 'Share'}
      </DialogTrigger>
      <ShareSettings id={id} name={name} isShared={isShared} share={share} />
    </Dialog>
  )
}
