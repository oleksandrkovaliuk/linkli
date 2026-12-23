import * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { usePerson } from '../use-person'
import { DeleteAccountDialog } from './delete-account-dialog'
import { SettingRow } from './setting-row'

export function AccountSettings() {
  const { name, email } = usePerson()
  const [deleting, setDeleting] = React.useState(false)
  return (
    <div className="divide-border divide-y">
      <div className="flex min-w-0 flex-col gap-0.5 pb-4">
        <span className="truncate font-medium">{name}</span>
        <span className="text-muted-foreground truncate text-[13px]">{email}</span>
      </div>
      <SettingRow
        title="Delete account"
        description="Erases your sign-in and everything you saved."
      >
        <Button variant="pill-danger" onClick={() => setDeleting(true)}>
          Delete account
        </Button>
      </SettingRow>
      <DeleteAccountDialog open={deleting} onClose={() => setDeleting(false)} />
    </div>
  )
}
