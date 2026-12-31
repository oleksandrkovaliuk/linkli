import * as React from 'react'
import type { api } from '@linkly/backend/api'
import { followOf, type Follow } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@linkly/ui/web/dialog'
import { Input } from '@linkly/ui/web/input'
import { Radio, RadioGroup } from '@linkly/ui/web/radio'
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
  if (follow === 'posts') return 'When the site publishes something.'
  if (needsBrowser)
    return 'Which lines came and went. It only opens in a browser: about 2 checks now, then 4–5 a month.'
  return 'Which lines of its text came and went, once a day.'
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
  const shell = useShell()
  const open = shell.panel === 'add-source'
  const detectMutation = useDetectSourceMutation()
  const addMutation = useAddSourceMutation()
  const [url, setUrl] = React.useState('')
  const [want, setWant] = React.useState<Follow | null>(null)
  const detected = detectMutation.data
  const sources = useQuery({ ...sourcesQuery(), enabled: open })
  const choices = detected ? choicesFor(detected, sources.data ?? []) : []

  function reset() {
    setUrl('')
    setWant(null)
    detectMutation.reset()
  }

  function onDetect(event: React.FormEvent) {
    event.preventDefault()
    detectMutation.mutate(
      { url },
      {
        onSuccess: (result) => {
          const free = choicesFor(result, sources.data ?? []).filter((c) => !c.disabled)
          setWant((free.find((c) => c.value === result.pick) ?? free[0])?.value ?? null)
        },
      },
    )
  }

  function onFollow(event: React.FormEvent) {
    event.preventDefault()
    const found = want && detected?.[want]
    if (!found) return
    const { url, title, kind, watchUrl } = found
    addMutation.mutate(
      { url, title, watches: [{ kind, watchUrl }] },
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
              ? 'We picked what fits this page best. Change it if you meant the other.'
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
            <RadioGroup
              aria-label="What to follow"
              value={want}
              onValueChange={(value) => value && setWant(value as Follow)}
              className="ring-border flex flex-col gap-0 rounded-[16px] p-1 ring-1"
            >
              {choices.map((choice) => (
                <label
                  key={choice.value}
                  className="hover:bg-secondary has-disabled:hover:bg-transparent flex cursor-pointer items-start gap-3 rounded-[12px] p-3 transition-colors has-disabled:cursor-default"
                >
                  <Radio value={choice.value} disabled={choice.disabled} className="mt-0.5" />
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
            </RadioGroup>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={reset}>
                Back
              </Button>
              <Button
                type="submit"
                autoFocus
                disabled={want === null}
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
