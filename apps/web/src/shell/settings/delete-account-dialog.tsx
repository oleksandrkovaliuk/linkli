import { useReverification, useSession, useUser } from '@clerk/react'
import { isReverificationCancelledError } from '@clerk/react/errors'
import { api } from '@linkly/backend/api'
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@linkly/ui/web/alert-dialog'
import { Button } from '@linkly/ui/web/button'
import { useMutation } from '@tanstack/react-query'
import { ConvexHttpClient } from 'convex/browser'
import { forgetHome } from '../home-data'

/** The session is gone by now, but a token taken just before still proves who is asking. */
async function eraseData(token: string) {
  const client = new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL)
  client.setAuth(token)
  await client.mutation(api.users.erase, {})
}

function useDeleteAccountMutation() {
  const { user } = useUser()
  const { session } = useSession()
  // The sign-in goes first: Clerk may ask who it is again, and until then nothing may be lost.
  // Asked again, this runs anew, so the token is always fresh.
  const deleteSignIn = useReverification(async () => {
    const token = await session?.getToken({ template: 'convex', skipCache: true })
    if (!user || !token) throw new Error('Not signed in')
    await user.delete()
    return token
  })
  const eraseMutation = useMutation({
    mutationFn: eraseData,
    retry: 2,
    meta: {
      errorMessage:
        'Your sign-in is deleted, but your links are not. Write to hi@linkli.tech and we will erase them.',
    },
  })
  return useMutation({
    mutationFn: async () => {
      let token: string
      try {
        token = await deleteSignIn()
      } catch (error) {
        if (isReverificationCancelledError(error as Error)) return false
        throw error
      }
      forgetHome()
      return eraseMutation.mutateAsync(token).then(
        () => true,
        () => false,
      )
    },
    onSuccess: (deleted) => {
      if (deleted) window.location.assign('/sign-in')
    },
    meta: { errorMessage: "Couldn't delete your account" },
  })
}

export function DeleteAccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const deleteMutation = useDeleteAccountMutation()
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => !next && !deleteMutation.isPending && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This erases your links, folders and everything you follow, and your sign-in. It can’t be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose disabled={deleteMutation.isPending}>Cancel</AlertDialogClose>
          <Button
            variant="danger"
            loading={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
          >
            Delete account
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
