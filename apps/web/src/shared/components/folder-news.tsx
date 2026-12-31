import { Tick02Icon } from '@hugeicons/core-free-icons'
import { shortAgo } from '@linkly/shared'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { PagePile } from '@/components/preview'
import { RowAction, RowHints } from '@/components/row-actions'
import { useMarkFolderSeenMutation } from '../api/mutations'
import { folderNewsQuery } from '../api/queries'
import { asPage } from '../lib/as-page'

/** What came into followed folders, a row each at the top of Updates. Opening one clears it. */
export function FolderNews() {
  const { data: folders } = useSuspenseQuery(folderNewsQuery())
  const seenMutation = useMarkFolderSeenMutation()
  if (folders.length === 0) return null
  return (
    <RowHints>
      <ul aria-label="New in shared folders" className="-mx-2 mb-4 flex flex-col">
        {folders.map(({ token, name, at, count, recent }) => (
          <li
            key={token}
            className="group/row tab-marker hover:bg-secondary has-focus-visible:bg-secondary relative flex h-14 items-center gap-3 rounded-[14px] pr-2 pl-3"
          >
            <Link
              to="/following/$token"
              params={{ token }}
              className="flex min-w-0 flex-1 items-center gap-3 self-stretch outline-none"
            >
              <span className="-mx-0.5 shrink-0">
                <PagePile pages={recent.map(asPage)} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] leading-6 font-semibold">
                  {count === 1 ? '1 new link' : `${count} new links`} in {name}
                </span>
                <span className="text-faint block truncate text-[13px] leading-5">
                  Shared folder
                </span>
              </span>
              <span className="text-faint pr-2 text-xs tabular-nums">{shortAgo(at)}</span>
            </Link>
            <RowAction
              icon={Tick02Icon}
              label="Mark read"
              onClick={() => seenMutation.mutate({ token })}
            />
          </li>
        ))}
      </ul>
    </RowHints>
  )
}
