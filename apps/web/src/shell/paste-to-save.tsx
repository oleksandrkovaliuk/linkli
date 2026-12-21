import * as React from 'react'
import type { Id } from '@linkly/backend/data-model'
import { extractUrls } from '@linkly/shared'
import { toast } from '@linkly/ui/web/toast'
import { useRouterState } from '@tanstack/react-router'
import { useAddLinksMutation } from '@/saves'

type Target = { collectionId?: Id<'collections'>; watch: boolean; label: string }

/** Where a link pasted on the current page goes. */
function pasteTarget(pathname: string): Target {
  const collection = pathname.match(/^\/collections\/([^/]+)/)?.[1]
  if (collection)
    return { collectionId: collection as Id<'collections'>, watch: false, label: 'this collection' }
  if (pathname === '/' || pathname.startsWith('/sources'))
    return { watch: true, label: 'Read later, watching for updates' }
  return { watch: false, label: 'Read later' }
}

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest('input, textarea, select, [role="dialog"]') !== null)
  )
}

/** Paste a link anywhere outside a field and it's saved into the page you're on. */
export function PasteToSave() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const addMutation = useAddLinksMutation()
  const latest = React.useRef({ pathname, mutate: addMutation.mutate })
  latest.current = { pathname, mutate: addMutation.mutate }

  React.useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      if (isEditable(event.target) || isEditable(document.activeElement)) return
      const urls = extractUrls(event.clipboardData?.getData('text') ?? '')
      if (urls.length === 0) return
      event.preventDefault()
      const target = pasteTarget(latest.current.pathname)
      latest.current.mutate(
        {
          tabs: urls.map((url) => ({ url })),
          collectionId: target.collectionId,
          watch: target.watch,
        },
        {
          onSuccess: () =>
            toast.success(
              `${urls.length === 1 ? 'Link' : `${urls.length} links`} saved to ${target.label}`,
            ),
        },
      )
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [])

  return null
}
