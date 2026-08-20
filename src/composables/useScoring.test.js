import { describe, it, expect } from 'vitest'
import { scoreRun } from './useScoring'

const sizes = [50, 100, 200, 400, 800]
const linear = sizes.map((n) => ({ n, ops: 2 * n, space: n }))
const quadratic = sizes.map((n) => ({ n, ops: n * n, space: n }))
const boundedSpace = sizes.map((n) => ({ n, ops: 2 * n, space: 3 }))

describe('scoreRun', () => {
  it('awards 3 stars when both time and space meet par', () => {
    const result = scoreRun(linear, { time: 'O(n)', space: 'O(n)' })
    expect(result.stars).toBe(3)
    expect(result.timeMeets).toBe(true)
    expect(result.spaceMeets).toBe(true)
  })

  it('awards 2 stars when time meets par but space does not', () => {
    const result = scoreRun(linear, { time: 'O(n)', space: 'O(1)' })
    expect(result.stars).toBe(2)
    expect(result.timeMeets).toBe(true)
    expect(result.spaceMeets).toBe(false)
  })

  it('awards 1 star when time does not meet par, regardless of space', () => {
    const result = scoreRun(quadratic, { time: 'O(n)', space: 'O(n)' })
    expect(result.stars).toBe(1)
    expect(result.timeMeets).toBe(false)
  })

  it('rewards a correctly bounded space submission with 3 stars', () => {
    const result = scoreRun(boundedSpace, { time: 'O(n)', space: 'O(1)' })
    expect(result.stars).toBe(3)
  })

  it('never awards stars for incorrect solutions (0 stars is handled upstream of scoreRun)', () => {
    // scoreRun is only ever called after tests pass; the 0-star case is a
    // literal { stars: 0 } object constructed in the session store, not
    // something scoreRun itself can produce. This test documents that
    // contract so a future refactor doesn't accidentally give scoreRun a
    // path to zero.
    const result = scoreRun(linear, { time: 'O(n)', space: 'O(n)' })
    expect(result.stars).toBeGreaterThan(0)
  })
})
