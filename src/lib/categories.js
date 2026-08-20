export const CATEGORIES = {
  hash: {
    title: 'Hash Maps',
    blurb: 'Turn repeated search into O(1) lookup.',
    glyph: '#',
    color: '#4DA3FF',
  },
  window: {
    title: 'Sliding Window',
    blurb: 'Where amortized analysis stops being a theory.',
    glyph: '▭',
    color: '#22D3EE',
  },
  stack: {
    title: 'Stacks',
    blurb: 'Last in, first out — and when that\'s exactly what you need.',
    glyph: '▤',
    color: '#A78BFA',
  },
  heap: {
    title: 'Heaps',
    blurb: 'Fast access to the biggest or smallest, without sorting everything.',
    glyph: '▲',
    color: '#F472B6',
  },
  twopointer: {
    title: 'Two Pointers',
    blurb: 'Two ends closing in, no extra memory required.',
    glyph: '↔',
    color: '#818CF8',
  },
}

export function categoryFor(family) {
  return CATEGORIES[family] ?? { title: family, blurb: '', glyph: '?', color: '#4DA3FF' }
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
