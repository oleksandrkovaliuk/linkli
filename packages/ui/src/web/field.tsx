import type * as React from 'react'
import {
  Field as FieldPrimitive,
  FieldControl,
  FieldDescription as FieldDescriptionPrimitive,
  FieldError as FieldErrorPrimitive,
  FieldGroup as FieldGroupPrimitive,
  FieldLabel as FieldLabelPrimitive,
  FieldLegend as FieldLegendPrimitive,
  FieldSet as FieldSetPrimitive,
  useFieldControl,
} from '@ui-sdk/react/field'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../cn'

function FieldSet({ className, ...props }: React.ComponentProps<typeof FieldSetPrimitive>) {
  return (
    <FieldSetPrimitive
      className={(state) =>
        cn(
          'flex flex-col gap-4 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function FieldLegend({
  className,
  variant = 'legend',
  ...props
}: React.ComponentProps<typeof FieldLegendPrimitive> & { variant?: 'legend' | 'label' }) {
  return (
    <FieldLegendPrimitive
      data-variant={variant}
      className={(state) =>
        cn(
          'mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function FieldGroup({ className, ...props }: React.ComponentProps<typeof FieldGroupPrimitive>) {
  return (
    <FieldGroupPrimitive
      data-slot="field-group"
      className={(state) =>
        cn(
          'group/field-group @container/field-group flex w-full flex-col gap-5 data-[slot=checkbox-group]:gap-3 *:data-[slot=field-group]:gap-4',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

const fieldVariants = cva('group/field flex w-full gap-2 data-invalid:text-destructive', {
  variants: {
    orientation: {
      vertical: 'flex-col *:w-full [&>.sr-only]:w-auto',
      horizontal: 'flex-row items-center *:data-[slot=field-label]:flex-auto',
      responsive:
        'flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto',
    },
  },
  defaultVariants: {
    orientation: 'vertical',
  },
})

function Field({
  className,
  orientation = 'vertical',
  ...props
}: React.ComponentProps<typeof FieldPrimitive> & VariantProps<typeof fieldVariants>) {
  return (
    <FieldPrimitive
      data-orientation={orientation}
      className={(state) =>
        cn(
          fieldVariants({ orientation }),
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function FieldLabel({ className, ...props }: React.ComponentProps<typeof FieldLabelPrimitive>) {
  return (
    <FieldLabelPrimitive
      className={(state) =>
        cn(
          'group/field-label peer/field-label flex w-fit items-center gap-2 leading-none text-label-13 font-semibold text-foreground select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50 data-disabled:opacity-50 has-data-checked:border-primary/30 has-data-checked:bg-primary/5 has-[>[data-slot=field]]:rounded-lg has-[>[data-slot=field]]:border has-[>[data-slot=field]]:not-has-[:disabled,[data-disabled]]:hover:bg-tint-primary/10 has-[>[data-slot=field]]:has-[:focus-visible]:outline-2 has-[>[data-slot=field]]:has-[:focus-visible]:outline-offset-2 has-[>[data-slot=field]]:has-[:focus-visible]:outline-ring *:data-[slot=field]:p-2.5 dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10',
          'has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function FieldDescription({
  className,
  ...props
}: React.ComponentProps<typeof FieldDescriptionPrimitive>) {
  return (
    <FieldDescriptionPrimitive
      className={(state) =>
        cn(
          'text-left text-caption-12 font-normal text-muted-foreground group-data-[orientation=horizontal]/field:text-balance [[data-variant=legend]+&]:-mt-1.5',
          'last:mt-0 nth-last-2:-mt-1',
          '[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function FieldError({ className, ...props }: React.ComponentProps<typeof FieldErrorPrimitive>) {
  return (
    <FieldErrorPrimitive
      className={(state) =>
        cn(
          'text-sm font-normal text-destructive',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  useFieldControl,
}
