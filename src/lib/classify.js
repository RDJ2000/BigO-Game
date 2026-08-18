export const MODELS = [
  { name: 'O(1)', f: (n) => 1 },
  { name: 'O(log n)', f: (n) => Math.log2(n) },
  { name: 'O(n)', f: (n) => n },
  { name: 'O(n log n)', f: (n) => n * Math.log2(n) },
  { name: 'O(n²)', f: (n) => n * n },
  { name: 'O(n³)', f: (n) => n ** 3 },
  { name: 'O(2^n)', f: (n) => Math.pow(2, n) },
]

/**
 * Fits each candidate growth model to (n, y) points via least-squares on a
 * single scale constant, then ranks by mean relative error. Relative error
 * (not raw residual) keeps O(1) and O(n^3) comparable on the same scale.
 */
export function classify(points, key = 'ops') {
  const ns = points.map((p) => p.n)
  const ys = points.map((p) => p[key])

  const scored = MODELS.map((m) => {
    const fs = ns.map(m.f)
    const num = fs.reduce((s, f, i) => s + f * ys[i], 0)
    const den = fs.reduce((s, f) => s + f * f, 0)
    const c = den === 0 ? 0 : num / den

    const err =
      fs.reduce((s, f, i) => {
        const pred = c * f
        const denom = Math.max(ys[i], 1)
        return s + Math.abs(pred - ys[i]) / denom
      }, 0) / fs.length

    return { name: m.name, c, err }
  })

  scored.sort((a, b) => a.err - b.err)

  return {
    best: scored[0].name,
    confidence: 1 - Math.min(scored[0].err, 1),
    ranking: scored,
  }
}

const ORDER = MODELS.map((m) => m.name)

/** True if `a` is asymptotically no worse than `b` (both canonical model names). */
export function meetsOrBeats(a, b) {
  const ia = ORDER.indexOf(a)
  const ib = ORDER.indexOf(b)
  if (ia === -1 || ib === -1) return false
  return ia <= ib
}
