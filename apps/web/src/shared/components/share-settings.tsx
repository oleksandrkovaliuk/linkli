import type { api } from '@linkly/backend/api'
import type { Id } from '@linkly/backend/data-model'
import { Button } from '@linkly/ui/web/button'
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@linkly/ui/web/dialog'
import { Input } from '@linkly/ui/web/input'
import type { FunctionReturnType } from 'convex/server'
import { SwitchField } from '@/components/switch-field'
import {
  useResetLinkMutation,
  useSetAnonymousMutation,
  useTurnOffSharingMutation,
  useTurnOnSharingMutation,
} from '../api/mutations'
import { copyLinkAndToast, copyPromptAndToast } from '../lib/copy-and-toast'
import { followersLabel } from '../lib/labels'
import { sharedLink } from '../lib/links'

type Share = NonNullable<FunctionReturnType<typeof api.shares.get>>

type ShareSettingsProps = {
  id: Id<'collections'>
  name: string
  isShared: boolean
  /** Null while it isn't shared; undefined until we know. */
  share: Share | null | undefined
}

export function ShareSettings({ id, name, isShared, share }: ShareSettingsProps) {
  const turnOnMutation = useTurnOnSharingMutation()
  const turnOffMutation = useTurnOffSharingMutation()

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Share {name}</DialogTitle>
        <DialogDescription>
          Give friends, your audience or an AI agent everything you collected here at once. They see
          your notes too, but only you can change anything.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-5">
        <SwitchField
          title="Anyone with the link"
          checked={isShared}
          disabled={share === undefined}
          onChange={(on) => (on ? turnOnMutation : turnOffMutation).mutate({ collectionId: id })}
        >
          {isShared ? 'Turn it off and the link stops working.' : 'Only you can open it now.'}
        </SwitchField>
        {share ? <SharedSettings id={id} share={share} /> : null}
      </div>
    </DialogContent>
  )
}

function SharedSettings({ id, share }: { id: Id<'collections'>; share: Share }) {
  const { token, anonymous, withheld, followers } = share
  const anonymousMutation = useSetAnonymousMutation()
  const resetMutation = useResetLinkMutation()

  return (
    <>
      <SwitchField
        title="Share anonymously"
        checked={anonymous}
        onChange={(next) => anonymousMutation.mutate({ collectionId: id, anonymous: next })}
      >
        {anonymous
          ? 'Nothing says the folder is yours.'
          : 'People see your first name and your picture.'}
      </SwitchField>
      <div className="flex gap-2">
        <Input
          readOnly
          value={token && sharedLink(token)}
          placeholder="Making the link…"
          aria-label="Link to the folder"
          onFocus={(event) => event.currentTarget.select()}
          className="min-w-0 flex-1"
        />
        <Button disabled={!token} onClick={() => void copyLinkAndToast(token)}>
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
          disabled={!token}
          loading={resetMutation.isPending}
          onClick={() => resetMutation.mutate({ collectionId: id })}
        >
          Reset link
        </Button>
        <Button variant="outline" disabled={!token} onClick={() => void copyPromptAndToast(token)}>
          Copy for agents
        </Button>
      </div>
    </>
  )
}
