export const CATEGORIES = {
  hash: {
    title: 'Hash Maps',
    blurb: 'Turn repeated search into O(1) lookup.',
    glyph: '#',
    color: { dark: '#4DA3FF', light: '#2563EB' },
  },
  window: {
    title: 'Sliding Window',
    blurb: 'Where amortized analysis stops being a theory.',
    glyph: '▭',
    color: { dark: '#22D3EE', light: '#0E7490' },
  },
  stack: {
    title: 'Stacks',
    blurb: 'Last in, first out — and when that\'s exactly what you need.',
    glyph: '▤',
    color: { dark: '#A78BFA', light: '#7C3AED' },
  },
  heap: {
    title: 'Heaps',
    blurb: 'Fast access to the biggest or smallest, without sorting everything.',
    glyph: '▲',
    color: { dark: '#F472B6', light: '#DB2777' },
  },
  twopointer: {
    title: 'Two Pointers',
    blurb: 'Two ends closing in, no extra memory required.',
    glyph: '↔',
    color: { dark: '#818CF8', light: '#4F46E5' },
  },
}

const FALLBACK_COLOR = { dark: '#4DA3FF', light: '#2563EB' }

export function categoryFor(family) {
  return CATEGORIES[family] ?? { title: family, blurb: '', glyph: '?', color: FALLBACK_COLOR }
}

/** Groups a flat, order-sorted level list into category sections, preserving
 * first-seen family order. */
export function groupByCategory(levels) {
  const order = []
  const map = new Map()
  for (const level of levels) {
    if (!map.has(level.family)) {
      map.set(level.family, [])
      order.push(level.family)
    }
    map.get(level.family).push(level)
  }
  return order.map((family) => ({ family, ...categoryFor(family), levels: map.get(family) }))
}
