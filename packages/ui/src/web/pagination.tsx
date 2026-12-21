import type * as React from 'react'
import {
  createPaginationController,
  Pagination,
  PaginationEllipsis as PaginationEllipsisPrimitive,
  PaginationFirst as PaginationFirstPrimitive,
  PaginationItem,
  PaginationLast as PaginationLastPrimitive,
  PaginationLink as PaginationLinkPrimitive,
  PaginationList as PaginationListPrimitive,
  PaginationNext as PaginationNextPrimitive,
  PaginationPrevious as PaginationPreviousPrimitive,
} from '@ui-sdk/react/pagination'
import { cn } from '../cn'
import { buttonVariants } from './button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectItemText,
} from './select'

type TablePagination = Omit<React.ComponentProps<'div'>, 'children'> & {
  label: string
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

const PAGE_SIZES = [10, 20, 50, 100] as const

const step = cn(
  buttonVariants({ variant: 'outline', size: 'sm' }),
  'data-disabled:pointer-events-none data-disabled:opacity-50',
)

function PaginationList({
  className,
  ...props
}: React.ComponentProps<typeof PaginationListPrimitive>) {
  return (
    <PaginationListPrimitive
      className={(state) =>
        cn(
          'flex flex-wrap items-center gap-1',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function PaginationLink({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLinkPrimitive>) {
  return (
    <PaginationLinkPrimitive
      className={(state) =>
        cn(
          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
          'tabular-nums data-current:bg-secondary data-current:text-secondary-foreground',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function PaginationPrevious({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPreviousPrimitive>) {
  return (
    <PaginationPreviousPrimitive
      className={(state) =>
        cn(step, typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function PaginationNext({
  className,
  ...props
}: React.ComponentProps<typeof PaginationNextPrimitive>) {
  return (
    <PaginationNextPrimitive
      className={(state) =>
        cn(step, typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function PaginationFirst({
  className,
  ...props
}: React.ComponentProps<typeof PaginationFirstPrimitive>) {
  return (
    <PaginationFirstPrimitive
      className={(state) =>
        cn(step, typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function PaginationLast({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLastPrimitive>) {
  return (
    <PaginationLastPrimitive
      className={(state) =>
        cn(step, typeof className === 'function' ? className(state) : className)
      }
      {...props}
    />
  )
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<typeof PaginationEllipsisPrimitive>) {
  return (
    <PaginationEllipsisPrimitive
      className={cn('text-muted-foreground inline-flex w-7 justify-center', className)}
      {...props}
    />
  )
}

function TablePagination({
  label,
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  className,
  ...props
}: TablePagination) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, total)

  return (
    <div
      data-slot="table-pagination"
      className={cn(
        'border-border flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t px-4 py-3',
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-caption-12 text-muted-foreground tabular-nums">
          {first}–{last} of {total}
        </span>
        <div className="flex items-center gap-2">
          <span aria-hidden className="text-caption-12 text-muted-foreground">
            Rows per page
          </span>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              if (value) onPageSizeChange(Number(value))
            }}
          >
            <SelectTrigger size="sm" aria-label="Rows per page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start">
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  <SelectItemText>{size}</SelectItemText>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {pageCount > 1 ? (
        <Pagination
          aria-label={label}
          page={page}
          pageCount={pageCount}
          onPageChange={onPageChange}
        >
          <PaginationList>
            {({ items }) => (
              <>
                <PaginationItem>
                  <PaginationPrevious>Previous</PaginationPrevious>
                </PaginationItem>
                {items.map((item) => (
                  <PaginationItem key={item}>
                    {typeof item === 'number' ? (
                      <PaginationLink page={item} />
                    ) : (
                      <PaginationEllipsis />
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext>Next</PaginationNext>
                </PaginationItem>
              </>
            )}
          </PaginationList>
        </Pagination>
      ) : null}
    </div>
  )
}

export {
  createPaginationController,
  PAGE_SIZES,
  Pagination,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  TablePagination,
}
