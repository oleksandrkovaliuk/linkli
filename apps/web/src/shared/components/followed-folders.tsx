import { Button } from '@linkly/ui/web/button'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { PagePile } from '@/components/preview'
import { useUnfollowFolderMutation } from '../api/mutations'
import { followedFoldersQuery } from '../api/queries'
import { asPage } from '../lib/as-page'

/** The folders from others on the Following page. */
export function FollowedFolders() {
  const { data: folders } = useSuspenseQuery(followedFoldersQuery())
  const unfollowMutation = useUnfollowFolderMutation()
  if (folders.length === 0) return null
  return (
    <section aria-labelledby="from-others" className="mb-8">
      <h2 id="from-others" className="text-faint mb-2 px-0.5 text-xs font-medium">
        From others
      </h2>
      <ul className="-mx-2 flex flex-col">
        {folders.map(({ token, name, owner, recent }) => (
          <li
            key={token}
            className="group/row hover:bg-secondary flex min-h-16 items-center gap-3 rounded-[16px] px-2.5 py-2"
          >
            <Link
              to="/following/$token"
              params={{ token }}
              className="focus-visible:outline-ring flex min-w-0 flex-1 items-center gap-3 self-stretch rounded-md focus-visible:outline-2"
            >
              <span className="bg-secondary size-9 shrink-0 rounded-[8px]">
                <PagePile pages={recent.map(asPage)} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{name}</span>
                <span className="text-faint block truncate text-[13px]">
                  {owner ? `Shared by ${owner.name}` : 'Shared folder'}
                </span>
              </span>
            </Link>
            <Button
              variant="ghost"
              aria-label={`Unfollow ${name}`}
              onClick={() => unfollowMutation.mutate({ token })}
            >
              Unfollow
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
