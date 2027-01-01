import * as React from 'react'
import { api } from '@linkly/backend/api'
import { Button } from '@linkly/ui/web/button'
import { useMutation } from '@tanstack/react-query'
import { useConvex } from 'convex/react'
import { usePerson } from '../use-person'
import { DeleteAccountDialog } from './delete-account-dialog'
import { SettingRow } from './setting-row'

function saveFile(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Safari reads the file after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function useDownloadMutation() {
  const convex = useConvex()
  return useMutation({
    mutationFn: async () =>
      saveFile('linkli-bookmarks.html', 'text/html', await convex.query(api.saves.file, {})),
    meta: { errorMessage: "Couldn't download your links" },
  })
}

export function AccountSettings() {
  const { name, email } = usePerson()
  const [deleting, setDeleting] = React.useState(false)
  const downloadMutation = useDownloadMutation()
  return (
    <div className="divide-border divide-y">
      <div className="flex min-w-0 flex-col gap-0.5 pb-4">
        <span className="truncate font-medium">{name}</span>
        <span className="text-muted-foreground truncate text-[13px]">{email}</span>
      </div>
      <SettingRow
        title="Your links"
        description="Links, folders, notes and the sites you follow, in a file that browsers and bookmark apps can import."
      >
        <Button
          variant="outline"
          loading={downloadMutation.isPending}
          onClick={() => downloadMutation.mutate()}
        >
          Download
        </Button>
      </SettingRow>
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
