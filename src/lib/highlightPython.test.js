import { describe, it, expect } from 'vitest'
import { highlightLine } from './highlightPython'

function tones(line) {
  return highlightLine(line).map((t) => t.tone)
}

function textOf(line) {
  return highlightLine(line)
    .map((t) => t.text)
    .join('')
}

describe('highlightLine', () => {
  it('reconstructs the original line exactly by concatenating token text', () => {
    const line = '    if seen.has(target - n):'
    expect(textOf(line)).toBe(line)
  })

  it('tags Python keywords', () => {
    const line = 'if x in y: return None'
    const kwTexts = highlightLine(line)
      .filter((t) => t.tone === 'keyword')
      .map((t) => t.text)
    expect(kwTexts).toEqual(['if', 'in', 'return', 'None'])
  })

  it('tags our runtime structures as builtins', () => {
    const line = 'seen = HashMap()'
    const builtin = highlightLine(line).find((t) => t.text === 'HashMap')
    expect(builtin.tone).toBe('builtin')
  })

  it('tags single- and double-quoted strings as a single token', () => {
    const line = `s = "hello" + 'world'`
    const strings = highlightLine(line).filter((t) => t.tone === 'string')
    expect(strings.map((t) => t.text)).toEqual(['"hello"', "'world'"])
  })

  it('does not let an apostrophe inside a string end the string early', () => {
    const line = `s = "it's fine"`
    const strings = highlightLine(line).filter((t) => t.tone === 'string')
    expect(strings).toHaveLength(1)
    expect(strings[0].text).toBe('"it\'s fine"')
  })

  it('tags integers and decimals as numbers', () => {
    const line = 'x = 42 + 3.14'
    const numbers = highlightLine(line).filter((t) => t.tone === 'number').map((t) => t.text)
    expect(numbers).toEqual(['42', '3.14'])
  })

  it('does not misclassify a number embedded in an identifier', () => {
    const line = 'value2 = 1'
    const first = highlightLine(line)[0]
    expect(first.text).toBe('value2')
    expect(first.tone).toBe('plain')
  })

  it('tags a comment as a single token to end of line', () => {
    const line = 'x = 1  # a trailing comment'
    const tail = highlightLine(line).find((t) => t.tone === 'comment')
    expect(tail.text).toBe('# a trailing comment')
  })

  it('treats an ordinary identifier as plain, not a keyword', () => {
    const line = 'result = solve(nums)'
    const result = highlightLine(line)[0]
    expect(result.text).toBe('result')
    expect(result.tone).toBe('plain')
  })

  it('preserves leading whitespace/indentation as its own plain token', () => {
    const line = '        return False'
    expect(highlightLine(line)[0]).toEqual({ text: '        ', tone: 'plain' })
  })
})

describe('highlightLine — multi-line input', () => {
  it('handles embedded newlines transparently, round-tripping exactly', () => {
    const source = 'def solve(nums, target):\n    seen = HashMap()\n    return []'
    expect(textOf(source)).toBe(source)
  })

  it('does not let a newline confuse a comment on an earlier line', () => {
    const source = 'x = 1  # comment\ny = 2'
    const tokens = highlightLine(source)
    const comment = tokens.find((t) => t.tone === 'comment')
    expect(comment.text).toBe('# comment')
    const secondIdent = tokens.find((t) => t.text === 'y')
    expect(secondIdent.tone).toBe('plain')
  })
})
