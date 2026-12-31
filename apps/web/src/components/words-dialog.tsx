import * as React from 'react'
import { LIMITS } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@linkly/ui/web/dialog'
import { Textarea } from '@linkly/ui/web/textarea'
import { submitOnModEnter } from '@/lib/submit-on-mod-enter'

type WordsDialogProps = {
  open: boolean
  title: string
  /** The link or folder the words are about. */
  subject: string
  /** What the field is called, for a screen reader. */
  label: string
  words: string | undefined
  placeholder: string
  onSave: (words: string) => void
  onClose: () => void
}

/** Asks for a few of someone's own words: a note on a link, what a folder is for. */
export function WordsDialog({ open, title, subject, onClose, onSave, ...field }: WordsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="truncate">{subject}</DialogDescription>
        </DialogHeader>
        <WordsForm
          {...field}
          onCancel={onClose}
          onSave={(words) => {
            onSave(words)
            onClose()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function WordsForm({
  label,
  words = '',
  placeholder,
  onSave,
  onCancel,
}: Pick<WordsDialogProps, 'label' | 'words' | 'placeholder' | 'onSave'> & {
  onCancel: () => void
}) {
  const [text, setText] = React.useState(words)
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSave(text)
      }}
      onKeyDown={submitOnModEnter}
      className="flex flex-col gap-4"
    >
      <Textarea
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={LIMITS.noteLength}
        placeholder={placeholder}
        aria-label={label}
      />
      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save</Button>
      </div>
    </form>
  )
}
