import { convexQuery, useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { Button } from '@linkly/ui/web/button'
import { Switch } from '@linkly/ui/web/switch'
import { useMutation, useQuery } from '@tanstack/react-query'
import { SettingRow } from './setting-row'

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

export function EmailSettings() {
  const { data: me } = useQuery(convexQuery(api.users.me, {}))
  const { data: available } = useQuery(convexQuery(api.emails.available, {}))
  const recapMutation = useSetRecapMutation()
  const nowMutation = useRecapNowMutation()

  return (
    <div className="divide-border divide-y">
      <SettingRow
        title="Morning recap"
        description="Start the day without checking every site. At 8:00 you get what’s new, and three links you meant to read. Nothing new, no email."
      >
        <Switch
          aria-label="Morning recap"
          checked={!me?.recap_off}
          onCheckedChange={(on) => recapMutation.mutate({ on })}
        />
      </SettingRow>
      <SettingRow
        title="Try it"
        description={
          available === false
            ? 'Emails are not set up on this server yet.'
            : `Sends a recap to ${me?.email ?? 'your address'}, or a sample when nothing is new.`
        }
      >
        <Button
          variant="outline"
          disabled={!available}
          loading={nowMutation.isPending}
          onClick={() => nowMutation.mutate({})}
        >
          Send me one now
        </Button>
      </SettingRow>
      <p className="text-muted-foreground pt-4 text-[13px]">
        To hear about one site at once, turn on its emails in Following.
      </p>
    </div>
  )
}
