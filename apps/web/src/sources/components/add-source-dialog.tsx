import * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { Checkbox, CheckboxGroup } from '@linkly/ui/web/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@linkly/ui/web/dialog'
import { Input } from '@linkly/ui/web/input'
import { useQuery } from '@tanstack/react-query'
import { Favicon } from '@/components/favicon'
import { useShell } from '@/shell'
import { useAddSourceMutation, useDetectSourceMutation } from '../api/mutations'
import { sourcesQuery } from '../api/queries'
import { WATCH_COPY, type Kind } from '../watch-copy'

export function AddSourceDialog() {
  const shell = useShell()
  const open = shell.panel === 'add-source'
  const detectMutation = useDetectSourceMutation()
  const addMutation = useAddSourceMutation()
  const [url, setUrl] = React.useState('')
  const [kinds, setKinds] = React.useState<Kind[]>([])
  const detected = detectMutation.data
  const sources = useQuery({ ...sourcesQuery(), enabled: open })
  const followed = new Set(
    (sources.data ?? []).filter((s) => s.url === detected?.url).map((s) => s.kind),
  )

  function reset() {
    setUrl('')
    setKinds([])
    detectMutation.reset()
  }

  function onDetect(event: React.FormEvent) {
    event.preventDefault()
    detectMutation.mutate(
      { url },
      // Feeds are the cleanest signal; fall back to the page itself when there's no feed.
      {
        onSuccess: (result) => {
          const already = new Set(
            (sources.data ?? []).filter((s) => s.url === result.url).map((s) => s.kind),
          )
          const first = result.options.find((o) => !already.has(o.kind))
          setKinds(first ? [first.kind] : [])
        },
      },
    )
  }

  function onFollow(event: React.FormEvent) {
    event.preventDefault()
    if (!detected || kinds.length === 0) return
    const watches = detected.options
      .filter((option) => kinds.includes(option.kind) && !followed.has(option.kind))
      .map((option) => ({ kind: option.kind, watchUrl: option.watchUrl }))
    addMutation.mutate(
      { url: detected.url, title: detected.title, watches },
      {
        onSuccess: () => {
          shell.close()
          reset()
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && (shell.close(), reset())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Follow a site</DialogTitle>
          <DialogDescription>
            {detected
              ? 'Pick what Linkli should watch. New things land in Updates.'
              : 'Paste a blog, an author’s page or any page you want to keep an eye on.'}
          </DialogDescription>
        </DialogHeader>
        {!detected ? (
          <form onSubmit={onDetect} className="flex flex-col gap-4">
            <Input
              autoFocus
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="stickchilling.com"
              aria-label="Site address"
              inputMode="url"
              autoCapitalize="off"
              spellCheck={false}
            />
            <Button
              type="submit"
              className="self-end"
              disabled={!url.trim()}
              loading={detectMutation.isPending}
            >
              Continue
            </Button>
          </form>
        ) : (
          <form
            onSubmit={onFollow}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.target instanceof HTMLButtonElement) return
              event.preventDefault()
              event.currentTarget.requestSubmit()
            }}
            className="flex flex-col gap-4"
          >
            <div className="flex items-center gap-3">
              <Favicon url={detected.url} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{detected.title}</span>
                <span className="text-muted-foreground truncate text-[13px]">{detected.host}</span>
              </span>
            </div>
            <CheckboxGroup
              aria-label="What to watch"
              value={[...kinds, ...followed]}
              onValueChange={(value: string[]) =>
                setKinds((value as Kind[]).filter((kind) => !followed.has(kind)))
              }
              className="ring-border flex flex-col rounded-[16px] p-1 ring-1"
            >
              {detected.options.map((option) => (
                <label
                  key={option.kind}
                  className="hover:bg-secondary has-disabled:hover:bg-transparent flex cursor-pointer items-start gap-3 rounded-[12px] p-3 transition-colors has-disabled:cursor-default"
                >
                  <Checkbox
                    value={option.kind}
                    disabled={followed.has(option.kind)}
                    className="mt-0.5"
                  />
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="flex items-center justify-between gap-2 font-medium">
                      {WATCH_COPY[option.kind].title}
                      {followed.has(option.kind) ? (
                        <span className="text-faint text-xs font-normal">Following</span>
                      ) : null}
                    </span>
                    <span className="text-muted-foreground text-[13px]">
                      {WATCH_COPY[option.kind].body}
                    </span>
                  </span>
                </label>
              ))}
            </CheckboxGroup>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={reset}>
                Back
              </Button>
              <Button
                type="submit"
                autoFocus
                disabled={kinds.length === 0}
                loading={addMutation.isPending}
              >
                Follow
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
