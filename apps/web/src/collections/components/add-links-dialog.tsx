import * as React from 'react'
import { extractUrls } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import {
  Dialog,
  DialogClose,
  type DialogController,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@linkly/ui/web/dialog'
import { Textarea } from '@linkly/ui/web/textarea'
import type { Id } from '@linkly/backend/data-model'
import { SwitchField } from '@/components/switch-field'
import { submitOnModEnter } from '@/lib/submit-on-mod-enter'
import { useAddLinksMutation } from '@/saves'

type AddLinksDialogProps = {
  controller: DialogController
  collectionId: Id<'collections'>
  collectionName: string
}

export function AddLinksDialog({ controller, collectionId, collectionName }: AddLinksDialogProps) {
  return (
    <Dialog controller={controller}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add to {collectionName}</DialogTitle>
          <DialogDescription>
            Paste one link or a whole list. Anything that isn’t a link is skipped.
          </DialogDescription>
        </DialogHeader>
        <AddLinksForm collectionId={collectionId} onAdded={() => controller.close()} />
      </DialogContent>
    </Dialog>
  )
}

function AddLinksForm({
  collectionId,
  onAdded,
}: {
  collectionId: Id<'collections'>
  onAdded: () => void
}) {
  const addMutation = useAddLinksMutation()
  const [text, setText] = React.useState('')
  const [follow, setFollow] = React.useState(false)
  const urls = extractUrls(text)

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (urls.length === 0) return
    addMutation.mutate(
      { tabs: urls.map((url) => ({ url })), collectionId, watch: follow },
      { onSuccess: onAdded },
    )
  }

  return (
    <form onSubmit={onSubmit} onKeyDown={submitOnModEnter} className="flex flex-col gap-4">
      <Textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={'https://stickchilling.com\nhttps://stickismad.com/blog'}
        aria-label="Links"
        autoCapitalize="off"
        spellCheck={false}
      />
      <SwitchField title="Follow for updates" checked={follow} onChange={setFollow}>
        Stick checks them, so you don’t have to come back and look. You can change it later.
      </SwitchField>
      <div className="flex items-center justify-end gap-2">
        <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
        <Button type="submit" disabled={urls.length === 0} loading={addMutation.isPending}>
          {urls.length > 1 ? `Add ${urls.length} links` : 'Add link'}
        </Button>
      </div>
    </form>
  )
}
