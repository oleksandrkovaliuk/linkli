import { api } from '@linkly/backend/api'
import { Kbd } from '@linkly/ui/web/kbd'
import { createFileRoute } from '@tanstack/react-router'
import { EmptyState } from '@/components/empty-state'
import { ListEnd } from '@/components/list-end'
import { Loading, SampleRows } from '@/components/loading'
import { useInfiniteScroll } from '@/lib/use-infinite-scroll'
import { PageHeader } from '@/shell'
import { firstSavesQuery } from './api/queries'
import { SavesList } from './components/saves-list'

export const Route = createFileRoute('/_app/later')({
  loader: ({ context }) => void context.queryClient.prefetchQuery(firstSavesQuery()),
  component: ReadLaterPage,
})

function ReadLaterPage() {
  return (
    <>
      <PageHeader title="Read later" />
      <Loading skeleton={<SampleRows />}>
        <Saves />
      </Loading>
    </>
  )
}

function Saves() {
  const { items: saves, done, end } = useInfiniteScroll(api.saves.list, {})
  return (
    <>
      {saves.length === 0 && done ? (
        <EmptyState title="Nothing saved yet">
          Keeping a tab open so you don’t lose it? Press <Kbd>⌥</Kbd>
          <Kbd>⇧</Kbd>
          <Kbd>S</Kbd> twice with the extension, and close it.
        </EmptyState>
      ) : (
        <SavesList saves={saves} />
      )}
      <ListEnd {...end} />
    </>
  )
}
