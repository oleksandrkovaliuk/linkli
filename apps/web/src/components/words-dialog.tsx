import * as React from 'react'
import { LIMITS } from '@linkly/shared'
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
import { submitOnModEnter } from '@/lib/submit-on-mod-enter'

type WordsDialogProps = {
  controller: DialogController
  title: string
  /** The link or folder the words are about. */
  subject: string
  /** What the field is called, for a screen reader. */
  label: string
  words: string | undefined
  placeholder: string
  onSave: (words: string) => void
}

/** Asks for a few of someone's own words: a note on a link, what a folder is for. */
export function WordsDialog({ controller, title, subject, onSave, ...field }: WordsDialogProps) {
  return (
    <Dialog controller={controller}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="truncate">{subject}</DialogDescription>
        </DialogHeader>
        <WordsForm
          {...field}
          onSave={(words) => {
            onSave(words)
            controller.close()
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
}: Pick<WordsDialogProps, 'label' | 'words' | 'placeholder' | 'onSave'>) {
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
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={LIMITS.noteLength}
        placeholder={placeholder}
        aria-label={label}
      />
      <div className="flex items-center justify-end gap-2">
        <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
        <Button type="submit">Save</Button>
      </div>
    </form>
  )
}
