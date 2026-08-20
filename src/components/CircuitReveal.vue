<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  trace: { type: Array, required: true }, // [{ struct, op }]
})

const STEP_MS = 380

const prefersReducedMotion = ref(false)
const index = ref(0) // number of steps played so far (0..trace.length)
const playing = ref(false)
let timer = null

onMounted(() => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  prefersReducedMotion.value = mq.matches
})

onBeforeUnmount(() => stop())

const nodes = computed(() => {
  const seen = []
  const seenIds = new Set()
  for (const event of props.trace) {
    if (!seenIds.has(event.struct)) {
      seenIds.add(event.struct)
      const label = event.struct.replace(/#(\d+)$/, ' #$1')
      seen.push({ id: event.struct, label })
    }
  }
  return seen
})

const nodeIndex = computed(() => {
  const map = {}
  nodes.value.forEach((n, i) => { map[n.id] = i })
  return map
})

const opCounts = computed(() => {
  const counts = {}
  for (let i = 0; i < index.value; i++) {
    const struct = props.trace[i].struct
    counts[struct] = (counts[struct] || 0) + 1
  }
  return counts
})

const currentEvent = computed(() => {
  if (index.value === 0) return null
  return props.trace[index.value - 1]
})

const activeNodeId = computed(() => currentEvent.value?.struct ?? null)

const pulseLeftPct = computed(() => {
  if (!activeNodeId.value) return 0
  const i = nodeIndex.value[activeNodeId.value] ?? 0
  const denom = Math.max(1, nodes.value.length - 1)
  return (i / denom) * 100
})

function stop() {
  playing.value = false
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
}

function tick() {
  if (index.value >= props.trace.length) {
    stop()
    return
  }
  index.value += 1
  timer = setTimeout(tick, STEP_MS)
}

function play() {
  if (index.value >= props.trace.length) index.value = 0
  playing.value = true
  tick()
}

function pause() {
  stop()
}

function restart() {
  stop()
  index.value = 0
}

function scrubTo(value) {
  stop()
  index.value = Number(value)
}

watch(() => props.trace, () => restart())
</script>

<template>
  <div class="rounded-card border border-border bg-bg p-4">
    <div class="mb-3 flex items-center justify-between">
      <p class="text-xs tracking-wide text-text-dim uppercase">Watch it run</p>
      <p class="font-code text-xs text-text-dim">
        step {{ index }} / {{ trace.length }}
      </p>
    </div>

    <div v-if="nodes.length === 0" class="py-6 text-center text-sm text-text-dim">
      No tracked operations to show for this run.
    </div>

    <template v-else>
      <div class="relative mb-4 h-20">
        <div
          class="absolute top-1/2 right-4 left-4 h-0.5 -translate-y-1/2 bg-border"
          aria-hidden="true"
        />
        <div
          class="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent transition-[left] duration-200 ease-out"
          :style="{ left: `calc(${pulseLeftPct}% * 1)`, opacity: activeNodeId ? 1 : 0 }"
          aria-hidden="true"
        />
        <div class="relative flex h-full items-center justify-between">
          <div
            v-for="node in nodes"
            :key="node.id"
            class="flex flex-col items-center gap-1 rounded-chip border bg-surface px-2 py-2 font-code text-xs transition-colors duration-150"
            :class="node.id === activeNodeId
              ? 'border-accent text-accent'
              : 'border-border text-text-dim'"
          >
            <span>{{ node.label }}</span>
            <span class="rounded-full bg-bg px-1.5 text-[10px] text-text-dim">
              {{ opCounts[node.id] || 0 }}
            </span>
          </div>
        </div>
      </div>

      <p class="mb-3 min-h-5 text-center font-code text-xs text-text-dim">
        <template v-if="currentEvent">{{ currentEvent.struct }}.{{ currentEvent.op }}()</template>
        <template v-else>&nbsp;</template>
      </p>

      <input
        type="range"
        min="0"
        :max="trace.length"
        :value="index"
        class="mb-3 w-full accent-accent"
        aria-label="Scrub through the operation trace"
        @input="scrubTo($event.target.value)"
      />

      <div class="flex justify-center gap-3">
        <button
          type="button"
          class="min-h-11 rounded-chip border border-border px-4 py-2 text-sm text-text"
          @click="restart"
        >
          Restart
        </button>
        <button
          type="button"
          class="min-h-11 rounded-chip bg-accent px-4 py-2 text-sm font-medium text-bg"
          @click="playing ? pause() : play()"
        >
          {{ playing ? 'Pause' : 'Play' }}
        </button>
      </div>
    </template>
  </div>
</template>
