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
import type { Id } from '@linkly/backend/data-model'
import { useRemoveCollectionMutation } from '../api/mutations'

export type DeleteTarget = { id: Id<'collections'>; name: string; count: number }

/** Always mounted; opens when `target` is set. */
export function DeleteCollectionDialog({
  target,
  onClose,
  onDeleted,
}: {
  target: DeleteTarget | null
  onClose: () => void
  onDeleted?: () => void
}) {
  const removeMutation = useRemoveCollectionMutation()
  return (
    <AlertDialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{target?.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {!target || target.count === 0
              ? 'It’s empty, so nothing else is lost.'
              : `The ${target.count} ${target.count === 1 ? 'link' : 'links'} in it move back to Read later.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>Cancel</AlertDialogClose>
          <Button
            variant="danger"
            loading={removeMutation.isPending}
            onClick={() =>
              target &&
              removeMutation.mutate(
                { id: target.id },
                {
                  onSuccess: () => {
                    onClose()
                    onDeleted?.()
                  },
                },
              )
            }
          >
            Delete collection
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
