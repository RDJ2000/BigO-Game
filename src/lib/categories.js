export const CATEGORIES = {
  hash: {
    title: 'Hash Maps',
    blurb: 'Turn repeated search into O(1) lookup.',
    glyph: '#',
  },
  window: {
    title: 'Sliding Window',
    blurb: 'Where amortized analysis stops being a theory.',
    glyph: '▭',
  },
  stack: {
    title: 'Stacks',
    blurb: 'Last in, first out — and when that\'s exactly what you need.',
    glyph: '▤',
  },
  heap: {
    title: 'Heaps',
    blurb: 'Fast access to the biggest or smallest, without sorting everything.',
    glyph: '▲',
  },
}

export function categoryFor(family) {
  return CATEGORIES[family] ?? { title: family, blurb: '', glyph: '?' }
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
