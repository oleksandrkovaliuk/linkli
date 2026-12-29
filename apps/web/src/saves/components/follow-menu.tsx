import type * as React from 'react'
import type { api } from '@linkly/backend/api'
import type { Follow } from '@linkly/shared'
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
} from '@linkly/ui/web/menu'
import type { FunctionReturnType } from 'convex/server'
import { followLabel } from '@/sources'

type Save = FunctionReturnType<typeof api.saves.list>['page'][number]

/** What a link follows, to change it or stop. */
export function FollowMenu({
  controller,
  save,
  onFollow,
  onUnfollow,
}: {
  controller: React.ComponentProps<typeof Menu>['controller']
  /** The link it is open for. */
  save: Save | undefined
  onFollow: (save: Save, want: Follow) => void
  onUnfollow: (save: Save) => void
}) {
  return (
    <Menu
      controller={controller}
      onAction={(value: string) => value === 'unfollow' && save && onUnfollow(save)}
    >
      <MenuContent align="end" className="w-64 transition-none">
        <MenuRadioGroup
          value={save?.watch?.follow ?? ''}
          onValueChange={(want: string) => save && onFollow(save, want as Follow)}
        >
          <MenuGroupLabel>Follow</MenuGroupLabel>
          {(['posts', 'changes'] as const).map((follow) => (
            <MenuRadioItem key={follow} value={follow}>
              <span className="truncate">
                {follow === 'posts' && save?.watch?.follow !== 'posts'
                  ? 'New posts from this site'
                  : followLabel(follow, save?.watch?.url ?? '')}
              </span>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        {save?.watch ? (
          <>
            <MenuSeparator />
            <MenuItem value="unfollow" data-destructive>
              Stop following
            </MenuItem>
          </>
        ) : null}
      </MenuContent>
    </Menu>
  )
}
