import * as React from 'react'
import { createInputController, Input as InputPrimitive } from '@ui-sdk/react/input'
import { cva } from 'class-variance-authority'
import { cn } from '../cn'
import { PASSWORD_MANAGER_IGNORE } from '../password-manager-ignore'

const inputVariants = cva(
  'w-full min-w-0 rounded-full border border-input bg-field shadow-[inset_0_1px_2px_light-dark(rgb(0_0_0/0.07),rgb(0_0_0/0.4))] py-1 text-foreground transition-[color,background-color,border-color,opacity] disabled:delay-300 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50',
  {
    variants: {
      size: {
        default: 'h-9 px-4 text-[15px] max-sm:text-base',
        sm: 'h-8 px-3.5 text-[13px] max-sm:text-base',
        lg: 'h-11 px-5 text-[15px] max-sm:text-base',
      },
    },
  },
)

function Input({
  className,
  type,
  size = 'default',
  ...props
}: Omit<React.ComponentProps<typeof InputPrimitive>, 'size'> & { size?: 'sm' | 'default' | 'lg' }) {
  const ignoresPasswordManagers =
    type !== 'password' && (!props.autoComplete || props.autoComplete === 'off')

  return (
    <InputPrimitive
      type={type}
      data-size={size}
      {...(ignoresPasswordManagers ? PASSWORD_MANAGER_IGNORE : null)}
      className={cn(inputVariants({ size }), className)}
      {...props}
    />
  )
}

export { createInputController, Input, inputVariants }
