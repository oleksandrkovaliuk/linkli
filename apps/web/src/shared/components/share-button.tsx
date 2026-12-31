import type { Id } from '@linkly/backend/data-model'
import { Button } from '@linkly/ui/web/button'
import { Dialog, DialogTrigger } from '@linkly/ui/web/dialog'
import { useQuery } from '@tanstack/react-query'
import { useTurnOnSharingMutation } from '../api/mutations'
import { shareQuery } from '../api/queries'
import { ShareSettings } from './share-settings'

/** Shares a folder right away, and shows its link and who can open it. */
export function ShareButton({ id, name }: { id: Id<'collections'>; name: string }) {
  const { data: share } = useQuery(shareQuery(id))
  const turnOnMutation = useTurnOnSharingMutation()

  function onOpenChange(open: boolean) {
    if (open && !share) turnOnMutation.mutate({ collectionId: id })
  }

  return (
    <Dialog onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="ghost" />}>
        {share ? 'Shared' : 'Share'}
      </DialogTrigger>
      <ShareSettings id={id} name={name} share={share} />
    </Dialog>
  )
}
