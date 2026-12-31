import type * as React from 'react'
import type { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { Button } from '@linkly/ui/web/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@linkly/ui/web/dialog'
import { Input } from '@linkly/ui/web/input'
import { Switch } from '@linkly/ui/web/switch'
import type { FunctionReturnType } from 'convex/server'
import {
  useResetLinkMutation,
  useSetAnonymousMutation,
  useTurnOffSharingMutation,
  useTurnOnSharingMutation,
} from '../api/mutations'
import { copyWith } from '../lib/copy-with'
import { followersLabel } from '../lib/followers'
import { copyForAgents, copyLink, sharedLink } from '../lib/links'

type Share = NonNullable<FunctionReturnType<typeof api.shares.get>>

type ShareDialogProps = {
  id: Id<'collections'>
  name: string
  /** Null while it isn't shared; undefined until we know. */
  share: Share | null | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShareDialog({ id, name, share, open, onOpenChange }: ShareDialogProps) {
  const turnOnMutation = useTurnOnSharingMutation()
  const turnOffMutation = useTurnOffSharingMutation()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share {name}</DialogTitle>
          <DialogDescription>
            People and their agents can read its links and your notes. Only you can change them.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-5">
          <Setting
            title="Anyone with the link"
            checked={!!share}
            disabled={share === undefined || turnOnMutation.isPending}
            onChange={(on) => (on ? turnOnMutation : turnOffMutation).mutate({ collectionId: id })}
          >
            {share ? 'Turn it off and the link stops working.' : 'Only you can open it now.'}
          </Setting>
          {share ? <SharedSettings id={id} share={share} /> : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function SharedSettings({ id, share }: { id: Id<'collections'>; share: Share }) {
  const { token, anonymous, withheld, followers } = share
  const anonymousMutation = useSetAnonymousMutation()
  const resetMutation = useResetLinkMutation()

  return (
    <>
      <Setting
        title="Share anonymously"
        checked={anonymous}
        onChange={(next) => anonymousMutation.mutate({ collectionId: id, anonymous: next })}
      >
        {anonymous
          ? 'Nothing says the folder is yours.'
          : 'People see your first name and your picture.'}
      </Setting>
      <div className="flex gap-2">
        <Input
          readOnly
          value={sharedLink(token)}
          aria-label="Link to the folder"
          onFocus={(event) => event.currentTarget.select()}
          className="min-w-0 flex-1"
        />
        <Button onClick={() => void copyWith(() => copyLink(token), 'Link copied')}>
          Copy link
        </Button>
      </div>
      {withheld > 0 ? (
        <p className="text-muted-foreground text-[13px]">
          {withheld === 1 ? '1 link is' : `${withheld} links are`} left out: opening{' '}
          {withheld === 1 ? 'it' : 'them'} could let someone into an account or a private network.
        </p>
      ) : null}
      {followers > 0 ? (
        <p className="text-muted-foreground text-[13px]">
          {followersLabel(followers)}. Turning it off or resetting the link removes{' '}
          {followers === 1 ? 'them' : 'them all'}.
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          loading={resetMutation.isPending}
          onClick={() => resetMutation.mutate({ collectionId: id })}
        >
          Reset link
        </Button>
        <Button
          variant="outline"
          onClick={() => void copyWith(() => copyForAgents(token), 'Prompt copied')}
        >
          Copy for agents
        </Button>
      </div>
    </>
  )
}

function Setting({
  title,
  checked,
  disabled,
  onChange,
  children,
}: {
  title: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
  children: React.ReactNode
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground text-[13px]">{children}</span>
      </span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  )
}
