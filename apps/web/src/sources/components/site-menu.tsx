import * as React from 'react'
import { MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Doc } from '@linkly/backend/data-model'
import { everyOf } from '@linkly/shared'
import {
  createMenuController,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from '@linkly/ui/web/menu'
import {
  useCheckSourceMutation,
  useSetSourceAlertMutation,
  useSetSourceEveryMutation,
} from '../api/mutations'
import type { Site } from '../sites'

type Every = NonNullable<Doc<'sources'>['every']>

const EVERY: Array<{ value: Every; label: string }> = [
  { value: 'hour', label: 'Every hour' },
  { value: 'day', label: 'Every day' },
  { value: 'week', label: 'Every week' },
]

export function SiteMenu({ site, onUnfollow }: { site: Site; onUnfollow: () => void }) {
  const [menu] = React.useState(() => createMenuController())
  const checkMutation = useCheckSourceMutation()
  const alertMutation = useSetSourceAlertMutation()
  const everyMutation = useSetSourceEveryMutation()
  const ids = site.sources.map((w) => w._id)
  const page = site.sources.find((w) => w.kind === 'page')

  function onAction(value: string) {
    if (value === 'check') checkMutation.mutate({ ids })
    if (value === 'unfollow') onUnfollow()
  }

  return (
    <>
      <MenuTrigger
        controller={menu}
        aria-label={`Options for ${site.title}`}
        className="text-muted-foreground hover:text-foreground hover:bg-card focus-visible:outline-ring grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={17} strokeWidth={1.7} />
      </MenuTrigger>
      <Menu controller={menu} onAction={onAction}>
        <MenuContent align="end" className="w-56">
          <MenuGroup>
            <MenuItem value="check">Check now</MenuItem>
            <MenuCheckboxItem
              value="alert"
              checked={site.sources.some((w) => w.alert)}
              onCheckedChange={(alert: boolean) => alertMutation.mutate({ ids, alert })}
            >
              Email me at once
            </MenuCheckboxItem>
          </MenuGroup>
          {page ? (
            <>
              <MenuSeparator />
              <MenuRadioGroup
                value={everyOf(page)}
                onValueChange={(every: string) =>
                  everyMutation.mutate({ id: page._id, every: every as Every })
                }
              >
                <MenuGroupLabel>Compare the page</MenuGroupLabel>
                {EVERY.map(({ value, label }) => (
                  <MenuRadioItem
                    key={value}
                    value={value}
                    disabled={value === 'hour' && page.rendered}
                  >
                    {label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </>
          ) : null}
          <MenuSeparator />
          <MenuItem value="unfollow" data-destructive>
            Unfollow
          </MenuItem>
        </MenuContent>
      </Menu>
    </>
  )
}
