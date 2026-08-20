import { describe, it, expect } from 'vitest'
import { computeStateAtStep, structOrder, describeEvent, formatValue, typeFromStructId } from './traceState'

describe('typeFromStructId', () => {
  it('strips the instance suffix', () => {
    expect(typeFromStructId('HashMap#3')).toBe('HashMap')
    expect(typeFromStructId('Array#12')).toBe('Array')
  })
})

describe('computeStateAtStep — Array construction', () => {
  it('shows the initial data passed to Array(data) even before any method call', () => {
    const trace = [{ struct: 'Array#1', op: 'init', value: [2, 7, 11, 15] }]
    const state = computeStateAtStep(trace, 1)
    expect(state['Array#1'].cells).toEqual([2, 7, 11, 15])
  })
})

describe('computeStateAtStep — Array', () => {
  const trace = [
    { struct: 'Array#1', op: 'append', value: 10 },
    { struct: 'Array#1', op: 'append', value: 20 },
    { struct: 'Array#1', op: 'set', index: 0, value: 99 },
    { struct: 'Array#1', op: 'get', index: 1, value: 20 },
  ]

  it('builds cells via append and set, ignoring reads', () => {
    const state = computeStateAtStep(trace, 3)
    expect(state['Array#1'].cells).toEqual([99, 20])
  })

  it('is a pure function of (trace, step) — get does not mutate', () => {
    const state = computeStateAtStep(trace, 4)
    expect(state['Array#1'].cells).toEqual([99, 20])
  })

  it('returns an empty state at step 0', () => {
    expect(computeStateAtStep(trace, 0)).toEqual({})
  })
})

describe('computeStateAtStep — HashMap', () => {
  const trace = [
    { struct: 'HashMap#1', op: 'set', key: 'a', value: 1 },
    { struct: 'HashMap#1', op: 'set', key: 'b', value: 2 },
    { struct: 'HashMap#1', op: 'set', key: 'a', value: 5 }, // overwrite
    { struct: 'HashMap#1', op: 'remove', key: 'b' },
  ]

  it('overwrites an existing key rather than duplicating it', () => {
    const state = computeStateAtStep(trace, 3)
    expect(state['HashMap#1'].entries).toEqual([
      { key: 'a', value: 5 },
      { key: 'b', value: 2 },
    ])
  })

  it('removes an entry', () => {
    const state = computeStateAtStep(trace, 4)
    expect(state['HashMap#1'].entries).toEqual([{ key: 'a', value: 5 }])
  })
})

describe('computeStateAtStep — HashSet', () => {
  const trace = [
    { struct: 'HashSet#1', op: 'add', value: 'x' },
    { struct: 'HashSet#1', op: 'add', value: 'x' }, // duplicate add is a no-op
    { struct: 'HashSet#1', op: 'add', value: 'y' },
    { struct: 'HashSet#1', op: 'remove', value: 'x' },
  ]

  it('does not duplicate an already-present value', () => {
    const state = computeStateAtStep(trace, 3)
    expect(state['HashSet#1'].values).toEqual(['x', 'y'])
  })

  it('removes a value', () => {
    const state = computeStateAtStep(trace, 4)
    expect(state['HashSet#1'].values).toEqual(['y'])
  })
})

describe('computeStateAtStep — Stack', () => {
  const trace = [
    { struct: 'Stack#1', op: 'push', value: 1 },
    { struct: 'Stack#1', op: 'push', value: 2 },
    { struct: 'Stack#1', op: 'pop', value: 2 },
  ]

  it('pushes and pops from the end (top of stack)', () => {
    expect(computeStateAtStep(trace, 2)['Stack#1'].items).toEqual([1, 2])
    expect(computeStateAtStep(trace, 3)['Stack#1'].items).toEqual([1])
  })
})

describe('computeStateAtStep — Deque', () => {
  const trace = [
    { struct: 'Deque#1', op: 'push_back', value: 1 },
    { struct: 'Deque#1', op: 'push_front', value: 0 },
    { struct: 'Deque#1', op: 'push_back', value: 2 },
  ]

  it('maintains front-to-back order across both push directions', () => {
    const state = computeStateAtStep(trace, 3)
    expect(state['Deque#1'].items).toEqual([0, 1, 2])
  })
})

describe('computeStateAtStep — Heap', () => {
  const trace = [
    { struct: 'Heap#1', op: 'push', value: 5 },
    { struct: 'Heap#1', op: 'push', value: 1 },
    { struct: 'Heap#1', op: 'push', value: 3 },
    { struct: 'Heap#1', op: 'pop', value: 1 },
  ]

  it('keeps items sorted ascending for display', () => {
    const state = computeStateAtStep(trace, 3)
    expect(state['Heap#1'].items).toEqual([1, 3, 5])
  })

  it('removes the popped value', () => {
    const state = computeStateAtStep(trace, 4)
    expect(state['Heap#1'].items).toEqual([3, 5])
  })
})

describe('computeStateAtStep — nested structure references', () => {
  it('stores a ref pointer rather than trying to inline another structure', () => {
    const trace = [{ struct: 'HashMap#1', op: 'set', key: 'k', value: { __ref__: 'Array#2' } }]
    const state = computeStateAtStep(trace, 1)
    expect(state['HashMap#1'].entries[0].value).toEqual({ __ref__: 'Array#2' })
  })
})

describe('structOrder', () => {
  it('returns distinct struct ids in first-seen order', () => {
    const trace = [
      { struct: 'Array#1', op: 'get' },
      { struct: 'HashMap#1', op: 'get' },
      { struct: 'Array#1', op: 'set' },
    ]
    expect(structOrder(trace)).toEqual(['Array#1', 'HashMap#1'])
  })
})

describe('formatValue', () => {
  it('formats a ref pointer as the bare struct id (callers decide how to decorate it)', () => {
    expect(formatValue({ __ref__: 'Array#3' })).toBe('Array#3')
  })

  it('quotes strings', () => {
    expect(formatValue('abc')).toBe('"abc"')
  })

  it('passes numbers through', () => {
    expect(formatValue(42)).toBe('42')
  })

  it('formats none/null', () => {
    expect(formatValue(null)).toBe('none')
    expect(formatValue(undefined)).toBe('none')
  })
})

describe('describeEvent', () => {
  it('describes a hashmap hit', () => {
    const desc = describeEvent({ op: 'get', key: 'a', value: 1, hit: true })
    expect(desc).toBe('get("a") → 1')
  })

  it('describes a hashmap miss', () => {
    const desc = describeEvent({ op: 'get', key: 'a', value: null, hit: false })
    expect(desc).toBe('get("a") → miss')
  })

  it('describes an array index read', () => {
    expect(describeEvent({ op: 'get', index: 2, value: 7 })).toBe('get(2) → 7')
  })

  it('describes a pop with its returned value', () => {
    expect(describeEvent({ op: 'pop', value: 9 })).toBe('pop() → 9')
  })
})
