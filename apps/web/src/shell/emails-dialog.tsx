import { convexQuery, useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { Button } from '@linkly/ui/web/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@linkly/ui/web/dialog'
import { Switch } from '@linkly/ui/web/switch'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useShell } from './shell-context'

function useSetRecapMutation() {
  const fn = useConvexMutation(api.users.setRecap).withOptimisticUpdate((store, { on }) => {
    const me = store.getQuery(api.users.me, {})
    if (me) store.setQuery(api.users.me, {}, { ...me, recap_off: !on })
  })
  return useMutation({ mutationFn: fn, meta: { errorMessage: "Couldn't change your emails" } })
}

function useRecapNowMutation() {
  return useMutation({
    mutationFn: useConvexMutation(api.emails.recapNow),
    meta: { successMessage: 'On its way', errorMessage: "Couldn't send it" },
  })
}

export function EmailsDialog() {
  const shell = useShell()
  const open = shell.panel === 'emails'
  const { data: me } = useQuery(convexQuery(api.users.me, {}))
  const { data: available } = useQuery({
    ...convexQuery(api.emails.available, {}),
    enabled: open,
  })
  const recapMutation = useSetRecapMutation()
  const nowMutation = useRecapNowMutation()

  return (
    <Dialog open={open} onOpenChange={(next) => !next && shell.close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Emails</DialogTitle>
          <DialogDescription>
            {available === false
              ? 'Emails are not set up on this server yet.'
              : `Sent to ${me?.email ?? 'your address'}.`}
          </DialogDescription>
        </DialogHeader>
        <label className="flex cursor-pointer items-start justify-between gap-6">
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">Morning recap</span>
            <span className="text-muted-foreground text-[13px]">
              At 8:00, what your sources brought and three old links from Read later. Nothing new,
              no email.
            </span>
          </span>
          <Switch
            className="mt-0.5"
            checked={!me?.recap_off}
            onCheckedChange={(on) => recapMutation.mutate({ on })}
          />
        </label>
        <p className="text-muted-foreground text-[13px]">
          To hear about one site at once, turn on its emails in Sources.
        </p>
        <Button
          variant="outline"
          className="justify-self-start"
          disabled={!available}
          loading={nowMutation.isPending}
          onClick={() => nowMutation.mutate({})}
        >
          Send me one now
        </Button>
      </DialogContent>
    </Dialog>
  )
}
