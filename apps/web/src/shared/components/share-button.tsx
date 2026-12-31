import * as React from 'react'
import type { Id } from '@linkly/backend/data-model'
import { Button } from '@linkly/ui/web/button'
import { useQuery } from '@tanstack/react-query'
import { shareQuery } from '../api/queries'
import { ShareDialog } from './share-dialog'

/** Opens how a folder is shared, and says whether it is. */
export function ShareButton({ id, name }: { id: Id<'collections'>; name: string }) {
  const [open, setOpen] = React.useState(false)
  const { data: share } = useQuery(shareQuery(id))
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        {share ? 'Shared' : 'Share'}
      </Button>
      <ShareDialog id={id} name={name} share={share} open={open} onOpenChange={setOpen} />
    </>
  )
}
