import { Kbd } from '@linkly/ui/web/kbd'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/shell'
import { savesQuery } from './api/queries'
import { SavesList } from './components/saves-list'

export const Route = createFileRoute('/_app/later')({
  loader: ({ context }) => context.queryClient.ensureQueryData(savesQuery()),
  component: ReadLaterPage,
})

function ReadLaterPage() {
  const { data } = useSuspenseQuery(savesQuery())
  const inbox = data.filter((save) => !save.collection_id)
  return (
    <>
      <PageHeader title="Read later" />
      {inbox.length === 0 ? (
        <EmptyState title="Nothing saved yet">
          Save tabs from the extension with <Kbd>⌥</Kbd>
          <Kbd>S</Kbd>, or hover any update and press <Kbd>S</Kbd>.
        </EmptyState>
      ) : (
        <SavesList saves={inbox} />
      )}
    </>
  )
}
