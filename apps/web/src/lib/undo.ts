import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { toast } from '@linkly/ui/web/toast'
import { useMutation } from '@tanstack/react-query'
import type { FunctionReturnType } from 'convex/server'

/** Takes back the last thing done, on whichever page or device it was. */
export function useUndo() {
  return useMutation({
    mutationFn: useConvexMutation(api.undo.last),
    onSuccess: (last: FunctionReturnType<typeof api.undo.last>) => {
      if (!last) toast.info('Nothing to undo')
      else if (last.undone) toast.success(`Undone: ${last.label}`)
      else toast.info(`Can’t undo: ${last.label}`)
    },
    meta: { errorMessage: "Couldn't undo that" },
  })
}
