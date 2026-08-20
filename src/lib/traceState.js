/**
 * Replays a Counter.trace event log into the actual contents of each
 * tracked structure at a given step, so the UI can render real memory
 * (array cells, hashmap rows, stack boxes) instead of an abstract counter.
 */

export function typeFromStructId(id) {
  return id.replace(/#\d+$/, '')
}

export function isRef(value) {
  return value !== null && typeof value === 'object' && '__ref__' in value
}

function initStruct(type) {
  switch (type) {
    case 'Array':
      return { type, cells: [] }
    case 'HashMap':
      return { type, entries: [] } // [{ key, value }]
    case 'HashSet':
      return { type, values: [] }
    case 'Stack':
      return { type, items: [] } // last = top
    case 'Deque':
      return { type, items: [] } // first = front, last = back
    case 'Heap':
      return { type, items: [] } // shown sorted ascending for readability
    default:
      return { type, items: [] }
  }
}

function setEntry(entries, key, value) {
  const idx = entries.findIndex((e) => e.key === key)
  if (idx >= 0) entries[idx] = { key, value }
  else entries.push({ key, value })
}

function removeEntry(entries, key) {
  const idx = entries.findIndex((e) => e.key === key)
  if (idx >= 0) entries.splice(idx, 1)
}

function removeFirstValue(values, value) {
  const idx = values.indexOf(value)
  if (idx >= 0) values.splice(idx, 1)
}

function applyEvent(state, event) {
  switch (state.type) {
    case 'Array':
      if (event.op === 'init') state.cells = [...event.value]
      else if (event.op === 'set') state.cells[event.index] = event.value
      else if (event.op === 'append') state.cells.push(event.value)
      break
    case 'HashMap':
      if (event.op === 'set') setEntry(state.entries, event.key, event.value)
      else if (event.op === 'remove') removeEntry(state.entries, event.key)
      break
    case 'HashSet':
      if (event.op === 'add' && !state.values.includes(event.value)) state.values.push(event.value)
      else if (event.op === 'remove') removeFirstValue(state.values, event.value)
      break
    case 'Stack':
      if (event.op === 'push') state.items.push(event.value)
      else if (event.op === 'pop') state.items.pop()
      break
    case 'Deque':
      if (event.op === 'push_back') state.items.push(event.value)
      else if (event.op === 'push_front') state.items.unshift(event.value)
      else if (event.op === 'pop_back') state.items.pop()
      else if (event.op === 'pop_front') state.items.shift()
      break
    case 'Heap':
      if (event.op === 'push') {
        state.items.push(event.value)
        state.items.sort((a, b) => a - b)
      } else if (event.op === 'pop') {
        removeFirstValue(state.items, event.value)
      }
      break
    default:
      break
  }
}

/** Returns { [structId]: structState } after replaying trace[0..step). */
export function computeStateAtStep(trace, step) {
  const structs = {}
  for (let i = 0; i < step; i++) {
    const event = trace[i]
    if (!structs[event.struct]) {
      structs[event.struct] = initStruct(typeFromStructId(event.struct))
    }
    applyEvent(structs[event.struct], event)
  }
  return structs
}

/** First-seen order of distinct struct ids in the trace. */
export function structOrder(trace) {
  const seen = []
  const seenIds = new Set()
  for (const event of trace) {
    if (!seenIds.has(event.struct)) {
      seenIds.add(event.struct)
      seen.push(event.struct)
    }
  }
  return seen
}

export function formatValue(value) {
  if (value === null || value === undefined) return 'none'
  if (isRef(value)) return value.__ref__
  if (Array.isArray(value)) return `[${value.map(formatValue).join(', ')}]`
  if (typeof value === 'string') return JSON.stringify(value)
  return String(value)
}

/** Short, code-like description of an event for the "what just happened" caption. */
export function describeEvent(event) {
  switch (event.op) {
    case 'init':
      return `starts with ${formatValue(event.value)}`
    case 'get':
      if ('key' in event) return `get(${formatValue(event.key)}) → ${event.hit ? formatValue(event.value) : 'miss'}`
      return `get(${event.index}) → ${formatValue(event.value)}`
    case 'set':
      if ('key' in event) return `set(${formatValue(event.key)}, ${formatValue(event.value)})`
      return `set(${event.index}, ${formatValue(event.value)})`
    case 'has':
      return `has(${formatValue(event.key ?? event.value)}) → ${event.hit ? 'true' : 'false'}`
    case 'append':
      return `append(${formatValue(event.value)})`
    case 'remove':
      return `remove(${formatValue(event.key ?? event.value)})`
    case 'add':
      return `add(${formatValue(event.value)})`
    case 'push':
    case 'push_back':
      return `push(${formatValue(event.value)})`
    case 'push_front':
      return `push_front(${formatValue(event.value)})`
    case 'pop':
    case 'pop_back':
      return `pop() → ${formatValue(event.value)}`
    case 'pop_front':
      return `pop_front() → ${formatValue(event.value)}`
    case 'peek':
    case 'peek_back':
      return `peek() → ${formatValue(event.value)}`
    case 'peek_front':
      return `peek_front() → ${formatValue(event.value)}`
    default:
      return `${event.op}()`
  }
}
