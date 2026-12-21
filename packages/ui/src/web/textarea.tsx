import type * as React from 'react'
import { Textarea as TextareaPrimitive } from '@ui-sdk/react/textarea'
import { cn } from '../cn'
import { PASSWORD_MANAGER_IGNORE } from '../password-manager-ignore'

function Textarea({ className, ...props }: React.ComponentProps<typeof TextareaPrimitive>) {
  return (
    <TextareaPrimitive
      {...PASSWORD_MANAGER_IGNORE}
      className={(state) =>
        cn(
          'flex field-sizing-content max-h-[calc(8lh+1.25rem+2px)] min-h-20 w-full resize-none overflow-y-auto rounded-lg border border-border bg-field px-3.5 py-2.5 text-copy-15 text-foreground transition-[color,background-color,border-color,opacity] disabled:delay-300 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export { Textarea }
