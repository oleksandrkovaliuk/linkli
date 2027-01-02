import * as React from 'react'
import type { api } from '@linkly/backend/api'
import { everyOf, followOf, type Follow } from '@linkly/shared'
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
import type { FunctionReturnType } from 'convex/server'
import { Favicon } from '@/components/favicon'
import { useShell } from '@/shell'
import { useAddSourceMutation, useDetectSourceMutation } from '../api/mutations'
import { sourcesQuery } from '../api/queries'
import { followLabel } from '../follow-copy'

type Detected = FunctionReturnType<typeof api.sources.detect>
type Source = FunctionReturnType<typeof api.sources.list>[number]

function describe(follow: Follow, needsBrowser: boolean) {
  if (follow === 'posts') return 'When something new is published.'
  return `When text here is added, edited or removed. Checked once a ${everyOf({ rendered: needsBrowser })}.`
}

/** Both always show, so that one a site can't offer says why. */
function choicesFor(detected: Detected, sources: Source[]) {
  return (['posts', 'changes'] as const).map((value) => {
    const found = detected[value]
    const followed =
      !!found &&
      sources.some(
        (s) =>
          followOf(s.kind) === value &&
          s.watch_url === found.watchUrl &&
          (s.kind === 'rss' || s.url === found.url),
      )
    return {
      value,
      title: followLabel(value, found?.url ?? detected.url),
      body: found
        ? describe(value, detected.browser)
        : 'This site has no feed or sitemap to read them from.',
      followed,
      disabled: followed || !found,
    }
  })
}

export function AddSourceDialog() {
  const { addSource } = useShell()
  return (
    <Dialog controller={addSource}>
      <DialogContent className="sm:max-w-md">
        <AddSource onAdded={() => addSource.close()} />
      </DialogContent>
    </Dialog>
  )
}

function AddSource({ onAdded }: { onAdded: () => void }) {
  const detectMutation = useDetectSourceMutation()
  const addMutation = useAddSourceMutation()
  const [url, setUrl] = React.useState('')
  const [wanted, setWanted] = React.useState<Follow[]>([])
  const detected = detectMutation.data
  const sources = useQuery(sourcesQuery())
  const choices = detected ? choicesFor(detected, sources.data ?? []) : []

  function reset() {
    setUrl('')
    setWanted([])
    detectMutation.reset()
  }

  function onDetect(event: React.FormEvent) {
    event.preventDefault()
    detectMutation.mutate(
      { url },
      {
        onSuccess: (result) => {
          const free = choicesFor(result, sources.data ?? []).filter((c) => !c.disabled)
          const first = free.find((c) => c.value === result.pick) ?? free[0]
          setWanted(first ? [first.value] : [])
        },
      },
    )
  }

  function onFollow(event: React.FormEvent) {
    event.preventDefault()
    if (!detected) return
    const watches = wanted.flatMap((follow) => detected[follow] ?? [])
    if (watches.length === 0) return
    const { url, title } = detected
    addMutation.mutate({ url, title, watches }, { onSuccess: onAdded })
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Follow a site</DialogTitle>
        <DialogDescription>
          {detected
            ? 'Pick what you care about. What’s new shows up in Updates.'
            : 'Which page do you keep coming back to? Paste it, and Stick will check it for you.'}
        </DialogDescription>
      </DialogHeader>
      {!detected ? (
        <form onSubmit={onDetect} className="flex flex-col gap-4">
          <Input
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
            aria-label="What to follow"
            value={[...wanted, ...choices.filter((c) => c.followed).map((c) => c.value)]}
            onValueChange={(value: string[]) =>
              setWanted(
                choices.filter((c) => !c.disabled && value.includes(c.value)).map((c) => c.value),
              )
            }
            className="ring-border flex flex-col gap-0 rounded-[16px] p-1 ring-1"
          >
            {choices.map((choice) => (
              <label
                key={choice.value}
                className="hover:bg-secondary has-disabled:hover:bg-transparent flex cursor-pointer items-start gap-3 rounded-[12px] p-3 transition-colors has-disabled:cursor-default"
              >
                <Checkbox value={choice.value} disabled={choice.disabled} className="mt-0.5" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center justify-between gap-2 font-medium">
                    <span className="min-w-0 break-words">{choice.title}</span>
                    {choice.followed ? (
                      <span className="text-faint text-xs font-normal">Following</span>
                    ) : null}
                  </span>
                  <span className="text-muted-foreground text-[13px]">{choice.body}</span>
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
              disabled={wanted.length === 0}
              loading={addMutation.isPending}
            >
              Follow
            </Button>
          </div>
        </form>
      )}
    </>
  )
}
