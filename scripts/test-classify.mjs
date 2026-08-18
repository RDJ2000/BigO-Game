import { classify } from '../src/lib/classify.js'

const sizes = [50, 100, 200, 400, 800]

const fixtures = {
  'O(1)': sizes.map((n) => ({ n, ops: 3 })),
  'O(log n)': sizes.map((n) => ({ n, ops: Math.round(4 * Math.log2(n)) })),
  'O(n)': sizes.map((n) => ({ n, ops: 2 * n + 1 })),
  'O(n log n)': sizes.map((n) => ({ n, ops: Math.round(n * Math.log2(n)) })),
  'O(n²)': sizes.map((n) => ({ n, ops: n * n })),
  // The amortized sliding-window case: looks O(n^2)-shaped to the eye but is
  // linear because each element is touched at most twice.
  'amortized O(n)': sizes.map((n) => ({ n, ops: 2 * n })),
}

let failures = 0
for (const [expected, points] of Object.entries(fixtures)) {
  const result = classify(points)
  const label = expected.startsWith('amortized') ? 'O(n)' : expected
  const ok = result.best === label
  if (!ok) failures++
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${expected.padEnd(16)} -> best=${result.best} (confidence=${result.confidence.toFixed(3)})`
  )
}

process.exit(failures ? 1 : 0)
