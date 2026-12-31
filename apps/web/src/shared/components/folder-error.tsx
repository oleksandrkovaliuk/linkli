import { Button } from '@linkly/ui/web/button'
import { useRouter } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'

export function FolderError() {
  const router = useRouter()
  return (
    <EmptyState
      title="Couldn’t open this folder"
      action={<Button onClick={() => void router.invalidate()}>Try again</Button>}
    >
      Check your connection.
    </EmptyState>
  )
}
