import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack } from '@linkly/ui/web/progress'
import { useQuery } from '@tanstack/react-query'
import { SkeletonBox } from 'skullet/react'

const dayMonth = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', timeZone: 'UTC' })

function NumberSkeleton() {
  return (
    <SkeletonBox
      width={48}
      height="0.6em"
      radius="999px"
      className="inline-block! align-baseline"
    />
  )
}

function Meter({
  title,
  description,
  used = 0,
  limit = 0,
}: {
  title: string
  description: string
  used?: number
  limit?: number
}) {
  return (
    <div className="py-4 first:pt-0">
      <Progress value={Math.min(used, limit)} max={limit || 1} className="gap-2">
        <span className="flex w-full items-baseline justify-between gap-4">
          <ProgressLabel className="font-medium">{title}</ProgressLabel>
          <span className="text-muted-foreground shrink-0 text-[13px] tabular-nums">
            {limit ? `${used} of ${limit}` : <NumberSkeleton />}
          </span>
        </span>
        <ProgressTrack className="h-1.5">
          <ProgressIndicator className="bg-foreground" />
        </ProgressTrack>
      </Progress>
      <p className="text-muted-foreground mt-2 text-[13px]">{description}</p>
    </div>
  )
}

export function UsageSettings() {
  const { data: usage } = useQuery(convexQuery(api.usage.mine, {}))
  const { data: links } = useQuery(convexQuery(api.usage.links, {}))
  const resets = usage ? ` Starts again on ${dayMonth.format(usage.resetsAt)}.` : ''

  return (
    <div className="divide-border divide-y">
      <Meter
        title="Following"
        description="Sites and pages Linkli checks for you. Unfollow one to make room."
        {...usage?.following}
      />
      <Meter
        title="Browser checks"
        description={`Some pages only open in a real browser, and each look uses one check.${resets}`}
        {...usage?.browserChecks}
      />
      <div className="flex items-baseline justify-between gap-4 pt-4">
        <div className="flex flex-col gap-0.5">
          <span className="font-medium">Saved links</span>
          <span className="text-muted-foreground text-[13px]">Save as many as you like.</span>
        </div>
        <span className="text-muted-foreground shrink-0 text-[13px] tabular-nums">
          {links?.toLocaleString('en') ?? <NumberSkeleton />}
        </span>
      </div>
    </div>
  )
}
