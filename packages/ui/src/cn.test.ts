import { describe, expect, it } from 'vite-plus/test'
import { cn } from './cn'

describe('cn', () => {
  it('keeps a type-scale class next to a colour', () => {
    expect(cn('text-heading-28 text-foreground', 'truncate')).toBe(
      'text-heading-28 text-foreground truncate',
    )
  })

  it('lets a later size replace an earlier one', () => {
    expect(cn('text-sm', 'text-label-12 text-muted-foreground')).toBe(
      'text-label-12 text-muted-foreground',
    )
  })
})
