import { describe, it, expect } from 'vitest'
import { classify, meetsOrBeats } from './classify'

const sizes = [50, 100, 200, 400, 800]

describe('classify', () => {
  it.each([
    ['O(1)', sizes.map((n) => ({ n, ops: 3 }))],
    ['O(log n)', sizes.map((n) => ({ n, ops: Math.round(4 * Math.log2(n)) }))],
    ['O(n)', sizes.map((n) => ({ n, ops: 2 * n + 1 }))],
    ['O(n log n)', sizes.map((n) => ({ n, ops: Math.round(n * Math.log2(n)) }))],
    ['O(n²)', sizes.map((n) => ({ n, ops: n * n }))],
    // Amortized: looks like it could be quadratic, counts out as linear.
    ['O(n)', sizes.map((n) => ({ n, ops: 2 * n })), 'amortized sliding window'],
  ])('classifies %s growth correctly %s', (expected, points) => {
    const result = classify(points)
    expect(result.best).toBe(expected)
    expect(result.confidence).toBeGreaterThan(0.9)
  })

  it('distinguishes O(n) from O(n log n) at these sizes', () => {
    const nlogn = sizes.map((n) => ({ n, ops: Math.round(n * Math.log2(n)) }))
    const result = classify(nlogn)
    expect(result.best).toBe('O(n log n)')
    const nRank = result.ranking.find((r) => r.name === 'O(n)')
    expect(result.ranking[0].err).toBeLessThan(nRank.err)
  })

  it('classifies bounded (constant) space correctly even with growing ops elsewhere', () => {
    const bounded = sizes.map(() => ({ n: 0, space: 26 })).map((p, i) => ({ ...p, n: sizes[i] }))
    const result = classify(bounded, 'space')
    expect(result.best).toBe('O(1)')
  })
})

describe('meetsOrBeats', () => {
  it('treats equal complexities as meeting par', () => {
    expect(meetsOrBeats('O(n)', 'O(n)')).toBe(true)
  })

  it('treats a better complexity as meeting par', () => {
    expect(meetsOrBeats('O(1)', 'O(n)')).toBe(true)
    expect(meetsOrBeats('O(log n)', 'O(n)')).toBe(true)
  })

  it('treats a worse complexity as not meeting par', () => {
    expect(meetsOrBeats('O(n²)', 'O(n)')).toBe(false)
    expect(meetsOrBeats('O(n log n)', 'O(n)')).toBe(false)
  })

  it('returns false for unrecognized complexity strings', () => {
    expect(meetsOrBeats('O(n·k)', 'O(n)')).toBe(false)
  })
})
