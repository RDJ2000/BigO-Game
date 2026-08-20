/**
 * A small, regex-based Python syntax highlighter — not a real parser, just
 * enough to make the code block (the hero of this UI) read like code
 * instead of a wall of one-color text. Returns an array of {text, tone}
 * tokens; the caller decides how tone maps to color.
 *
 * Tones: keyword, builtin, string, number, comment, punctuation, plain.
 */

const KEYWORDS = new Set([
  'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or',
  'break', 'continue', 'pass', 'import', 'from', 'as', 'is', 'None', 'True', 'False',
  'lambda', 'yield', 'try', 'except', 'finally', 'raise', 'with', 'class', 'global',
])

// Our runtime's instrumented structures + common builtins used in level code.
const BUILTINS = new Set([
  'HashMap', 'HashSet', 'Array', 'Stack', 'Deque', 'Heap',
  'range', 'len', 'sorted', 'int', 'str', 'float', 'bool', 'list', 'dict', 'set',
  'tuple', 'min', 'max', 'sum', 'abs', 'enumerate', 'zip', 'ord', 'chr', 'heapq',
])

// Order matters: longer/more-specific patterns first so e.g. numbers inside
// identifiers don't get split, and strings are consumed whole before their
// contents can match anything else.
const TOKEN_PATTERN = new RegExp(
  [
    /#.*/, // comment (rest of line)
    /'''[\s\S]*?'''|"""[\s\S]*?"""/, // triple-quoted string
    /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/, // single/double-quoted string
    /\b\d+\.\d+\b|\b\d+\b/, // number
    /\b[A-Za-z_][A-Za-z0-9_]*\b/, // identifier / keyword
    /[+\-*/%=<>!]+|[(){}[\],.:]/, // operators & punctuation
    /\s+/, // whitespace (kept as plain, preserves formatting)
  ]
    .map((r) => r.source)
    .join('|'),
  'g'
)

// Reuses the app's existing semantic colors for a new purpose rather than
// introducing new hues: keywords get the interactive accent, our tracked
// structures (HashMap, Array, ...) get "good" since they're the right tool,
// literals share "warn" the way many editor themes group strings/numbers.
export const TONE_CLASS = {
  keyword: 'text-accent',
  builtin: 'text-good',
  string: 'text-warn',
  number: 'text-warn',
  comment: 'text-text-dim',
  punctuation: 'text-text-dim',
  plain: 'text-text',
}

function toneFor(token) {
  if (token[0] === '#') return 'comment'
  if (token[0] === '"' || token[0] === "'") return 'string'
  if (/^\d/.test(token)) return 'number'
  if (KEYWORDS.has(token)) return 'keyword'
  if (BUILTINS.has(token)) return 'builtin'
  if (/^[A-Za-z_]/.test(token)) return 'plain' // identifier
  if (/^\s+$/.test(token)) return 'plain'
  return 'punctuation'
}

/**
 * Tokenizes a chunk of Python-ish code into {text, tone} spans. Works on
 * multi-line input too — the whitespace token matches `\n` along with
 * spaces, so embedded newlines just ride along as plain text and render
 * correctly inside a `white-space: pre-wrap` container without any special
 * per-line handling.
 */
export function highlightLine(line) {
  const tokens = []
  let lastIndex = 0
  TOKEN_PATTERN.lastIndex = 0
  let match
  while ((match = TOKEN_PATTERN.exec(line))) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), tone: 'plain' })
    }
    tokens.push({ text: match[0], tone: toneFor(match[0]) })
    lastIndex = TOKEN_PATTERN.lastIndex
  }
  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), tone: 'plain' })
  }
  return tokens
}
