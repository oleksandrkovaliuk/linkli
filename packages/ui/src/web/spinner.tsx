import { cn } from '../cn'
import { HugeiconsIcon } from '@hugeicons/react'
import { Loading03Icon } from '@hugeicons/core-free-icons'

function Spinner({
  className,
  ...props
}: Omit<React.ComponentProps<typeof HugeiconsIcon>, 'icon'>) {
  return (
    <HugeiconsIcon
      icon={Loading03Icon}
      data-slot="spinner"
      role="status"
      aria-label="Loading"
      className={cn(
        'size-4 animate-spinner motion-reduce:[animation:spinner-appear_150ms_ease-out_300ms_both]',
        className,
      )}
      {...props}
    />
  )
}

export { Spinner }
