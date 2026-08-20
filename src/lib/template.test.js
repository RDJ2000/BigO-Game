import { describe, it, expect } from 'vitest'
import { substitute } from './template'

describe('substitute', () => {
  it('replaces a single marker with candidate code', () => {
    const skeleton = 'def solve(x):\n    {{body}}\n    return x'
    const result = substitute(skeleton, { body: 'x += 1' })
    expect(result).toBe('def solve(x):\n    x += 1\n    return x')
  })

  it('replaces multiple distinct markers', () => {
    const skeleton = '{{a}} and {{b}}'
    const result = substitute(skeleton, { a: 'foo', b: 'bar' })
    expect(result).toBe('foo and bar')
  })

  it('leaves unmatched markers untouched when no value is given', () => {
    const skeleton = '{{a}} and {{b}}'
    const result = substitute(skeleton, { a: 'foo' })
    expect(result).toBe('foo and {{b}}')
  })

  it('does not attempt to re-indent multi-line candidate code', () => {
    const skeleton = '    {{body}}'
    const result = substitute(skeleton, { body: 'a\n        b' })
    expect(result).toBe('    a\n        b')
  })

  it('replaces every occurrence of a repeated marker', () => {
    const skeleton = '{{x}} + {{x}}'
    const result = substitute(skeleton, { x: '1' })
    expect(result).toBe('1 + 1')
  })
})
