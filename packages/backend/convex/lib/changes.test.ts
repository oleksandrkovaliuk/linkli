import { describe, expect, it } from 'vite-plus/test'
import { compare, EMPTY_MEMORY, excerpt, type Memory } from './changes'

/** Looks at one version of a page after another, the way the crawler does. */
function watch(...versions: string[][]) {
  let memory: Memory = EMPTY_MEMORY
  return versions.slice(1).map((after, i) => {
    const { added, removed, memory: next } = compare(versions[i]!, after, memory)
    memory = next
    return { added, removed }
  })
}

const NOTHING = { added: [], removed: [] }

describe('compare', () => {
  it('says which lines came and went', () => {
    expect(watch(['Pro', '$29 a month'], ['Pro', '$39 a month'])).toEqual([
      { added: ['$39 a month'], removed: ['$29 a month'] },
    ])
  })

  it('sees nothing in lines that only moved', () => {
    expect(watch(['One', 'Two', 'Three'], ['Three', 'One', 'Two'])).toEqual([NOTHING])
  })

  it('sees nothing in ages, counters and copyright years', () => {
    expect(
      watch(
        ['Posted 3 hours ago by Dan', '1,204 views', '© 2025 Acme'],
        ['Posted yesterday by Dan', '1.3k views', '© 2026 Acme'],
      ),
    ).toEqual([NOTHING])
  })

  it('reports a price that goes back to what it was', () => {
    expect(watch(['$29'], ['$19'], ['$29'])[1]).toEqual({ added: ['$29'], removed: ['$19'] })
  })

  it('stops reporting lines that keep flipping', () => {
    const [a, b] = [['Loved by Ann'], ['Loved by Bob']]
    const seen = watch(a, b, a, b, a, b, a)
    expect(seen[0]).not.toEqual(NOTHING)
    expect(seen.slice(-2)).toEqual([NOTHING, NOTHING])
  })

  it('stops reporting a number that is new at every check, but not its neighbours', () => {
    const page = (n: number, ...rest: string[]) => [`Build ${n}`, ...rest]
    const seen = watch(page(1), page(2), page(3), page(4), page(5, 'A new paragraph'))
    expect(seen[0]).not.toEqual(NOTHING)
    expect(seen[2]).toEqual(NOTHING)
    expect(seen[3]).toEqual({ added: ['A new paragraph'], removed: [] })
  })

  it('learns from the second look without reporting it', () => {
    const first = compare(['Quote A', 'Text'], ['Quote B', 'Text'], EMPTY_MEMORY, true)
    expect(first).toMatchObject(NOTHING)
    expect(compare(['Quote B', 'Text'], ['Quote A', 'Text, edited'], first.memory)).toMatchObject({
      added: ['Text, edited'],
      removed: ['Text'],
    })
  })
})

describe('excerpt', () => {
  it('keeps the first lines and counts the rest', () => {
    const lines = Array.from({ length: 15 }, (_, i) => `Line ${i}`)
    const { added, more } = excerpt({ added: lines, removed: [] })
    expect(added).toHaveLength(12)
    expect(more).toBe(3)
  })
})
