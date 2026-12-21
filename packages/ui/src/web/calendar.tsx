import type * as React from 'react'
import {
  Calendar as CalendarPrimitive,
  CalendarDay as CalendarDayPrimitive,
  CalendarGrid as CalendarGridPrimitive,
  CalendarHeading as CalendarHeadingPrimitive,
  CalendarMonthSelect,
  CalendarNext as CalendarNextPrimitive,
  CalendarPrevious as CalendarPreviousPrimitive,
  CalendarWeekday as CalendarWeekdayPrimitive,
  CalendarWeekdays,
  CalendarWeeks,
  CalendarYearSelect,
  createCalendarController,
} from '@ui-sdk/react/calendar'
import { cn } from '../cn'
import { buttonVariants } from './button'

function Calendar({ className, ...props }: React.ComponentProps<typeof CalendarPrimitive>) {
  return (
    <CalendarPrimitive
      className={(state) =>
        cn(
          'flex w-fit flex-col gap-3 p-1',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CalendarPrevious({
  className,
  ...props
}: React.ComponentProps<typeof CalendarPreviousPrimitive>) {
  return (
    <CalendarPreviousPrimitive
      className={(state) =>
        cn(
          buttonVariants({ variant: 'ghost', size: 'icon' }),
          'select-none data-disabled:opacity-50 [&_svg]:size-4',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CalendarNext({ className, ...props }: React.ComponentProps<typeof CalendarNextPrimitive>) {
  return (
    <CalendarNextPrimitive
      className={(state) =>
        cn(
          buttonVariants({ variant: 'ghost', size: 'icon' }),
          'select-none data-disabled:opacity-50 [&_svg]:size-4',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CalendarHeading({
  className,
  ...props
}: React.ComponentProps<typeof CalendarHeadingPrimitive>) {
  return (
    <CalendarHeadingPrimitive
      data-slot="calendar-heading"
      className={(state) =>
        cn(
          'text-label-14 flex-1 text-center select-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CalendarGrid({ className, ...props }: React.ComponentProps<typeof CalendarGridPrimitive>) {
  return (
    <CalendarGridPrimitive
      className={(state) =>
        cn(
          'border-separate border-spacing-y-1',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CalendarWeekday({
  className,
  ...props
}: React.ComponentProps<typeof CalendarWeekdayPrimitive>) {
  return (
    <CalendarWeekdayPrimitive
      data-slot="calendar-weekday"
      className={(state) =>
        cn(
          'text-caption-11 text-muted-foreground size-8 p-0 font-medium select-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function CalendarDay({ className, ...props }: React.ComponentProps<typeof CalendarDayPrimitive>) {
  return (
    <CalendarDayPrimitive
      className={(state) =>
        cn(
          'text-copy-13 size-8 cursor-default rounded-md p-0 text-center tabular-nums select-none hover:bg-tint-primary/10 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-today:font-semibold data-today:not-data-selected:text-primary data-outside:text-subtle-foreground data-disabled:pointer-events-none data-disabled:text-muted-foreground data-disabled:opacity-50 data-selected:bg-primary data-selected:font-semibold data-selected:text-primary-foreground data-selected:hover:bg-primary data-selected:hover:text-primary-foreground data-range-start:not-data-range-end:rounded-r-none data-range-start:not-data-range-end:last:rounded-r-md data-range-end:not-data-range-start:rounded-l-none data-range-end:not-data-range-start:first:rounded-l-md data-range-middle:rounded-none data-range-middle:first:rounded-l-md data-range-middle:last:rounded-r-md data-range-middle:data-selected:bg-tint-primary/15 data-range-middle:data-selected:font-normal data-range-middle:data-selected:text-foreground data-range-middle:data-selected:hover:bg-tint-primary/25 data-preview:not-data-selected:bg-tint-primary/15 data-preview:not-data-selected:rounded-none data-preview:not-data-selected:first:rounded-l-md data-preview:not-data-selected:last:rounded-r-md',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarMonthSelect,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  CalendarYearSelect,
  createCalendarController,
}
