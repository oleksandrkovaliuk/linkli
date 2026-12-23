import * as React from 'react'
import { extractUrls } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import { Checkbox } from '@linkly/ui/web/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@linkly/ui/web/dialog'
import { Textarea } from '@linkly/ui/web/textarea'
import type { Id } from '@linkly/backend/data-model'
import { useAddLinksMutation } from '@/saves'

export function AddLinksDialog({
  collectionId,
  collectionName,
  open,
  onOpenChange,
}: {
  collectionId: Id<'collections'>
  collectionName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const addMutation = useAddLinksMutation()
  const [text, setText] = React.useState('')
  const [watch, setWatch] = React.useState(false)
  const urls = extractUrls(text)

  function close() {
    onOpenChange(false)
    setText('')
    setWatch(false)
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (urls.length === 0) return
    addMutation.mutate(
      { tabs: urls.map((url) => ({ url })), collectionId, watch },
      { onSuccess: close },
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add to {collectionName}</DialogTitle>
          <DialogDescription>
            Paste one link or a whole list. Anything that isn’t a link is skipped.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={onSubmit}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey))
              event.currentTarget.requestSubmit()
          }}
          className="flex flex-col gap-4"
        >
          <Textarea
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={'https://stickchilling.com\nhttps://stickismad.com/blog'}
            aria-label="Links"
            autoCapitalize="off"
            spellCheck={false}
          />
          <label className="flex cursor-pointer items-start gap-3">
            <Checkbox
              checked={watch}
              onCheckedChange={(checked) => setWatch(checked === true)}
              className="mt-0.5"
            />
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">Watch for updates</span>
              <span className="text-muted-foreground text-[13px]">
                New posts from these sites land in Updates.
              </span>
            </span>
          </label>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={urls.length === 0} loading={addMutation.isPending}>
              {urls.length > 1 ? `Add ${urls.length} links` : 'Add link'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
