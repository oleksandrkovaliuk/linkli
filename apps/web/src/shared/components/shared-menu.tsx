import * as React from 'react'
import { MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@linkly/ui/web/button'
import {
  createMenuController,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@linkly/ui/web/menu'
import { copyWith } from '../lib/copy-with'
import { copyLink, copyMarkdown, sharedLink } from '../lib/links'

function report(token: string) {
  const about = new URLSearchParams({ subject: 'Shared folder', body: sharedLink(token) })
  window.location.href = `mailto:hi@linkli.tech?${about.toString().replaceAll('+', '%20')}`
}

export function SharedMenu({ token, pages }: { token: string; pages: number }) {
  const [menu] = React.useState(() => createMenuController())
  const actions: Record<string, () => void> = {
    link: () => void copyWith(() => copyLink(token), 'Link copied'),
    markdown: () => void copyWith(() => copyMarkdown(token, pages), 'All links copied'),
    report: () => report(token),
  }
  return (
    <>
      <MenuTrigger
        controller={menu}
        aria-label="More"
        render={<Button variant="ghost" size="icon" />}
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={18} strokeWidth={1.8} />
      </MenuTrigger>
      <Menu controller={menu} onAction={(value: string) => actions[value]?.()}>
        <MenuContent align="end" className="w-52">
          <MenuItem value="link">Copy link</MenuItem>
          <MenuItem value="markdown">Copy all as Markdown</MenuItem>
          <MenuSeparator />
          <MenuItem value="report">Report this folder</MenuItem>
        </MenuContent>
      </Menu>
    </>
  )
}
