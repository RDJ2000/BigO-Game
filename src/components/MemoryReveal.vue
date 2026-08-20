<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { computeStateAtStep, structOrder, describeEvent, formatValue, isRef } from '../lib/traceState'

function displayValue(v) {
  return isRef(v) ? `→ ${formatValue(v)}` : formatValue(v)
}

const props = defineProps({
  trace: { type: Array, required: true }, // [{ struct, op, ...values }]
})

const STEP_MS = 550

const index = ref(0) // number of steps played so far (0..trace.length)
const playing = ref(false)
let timer = null

onBeforeUnmount(() => stop())

const structs = computed(() => structOrder(props.trace))
const state = computed(() => computeStateAtStep(props.trace, index.value))

const currentEvent = computed(() => (index.value === 0 ? null : props.trace[index.value - 1]))

const opCounts = computed(() => {
  const counts = {}
  for (let i = 0; i < index.value; i++) {
    if (props.trace[i].op === 'init') continue
    const s = props.trace[i].struct
    counts[s] = (counts[s] || 0) + 1
  }
  return counts
})

function structType(id) {
  return id.replace(/#(\d+)$/, ' #$1')
}

function isActive(structId) {
  return currentEvent.value?.struct === structId
}

function isActiveCell(structId, index_) {
  return isActive(structId) && currentEvent.value.index === index_
}

function isActiveEntry(structId, key) {
  return isActive(structId) && currentEvent.value.key === key
}

function isActiveValue(structId, v) {
  return isActive(structId) && currentEvent.value.value === v
}

function isMiss(structId) {
  return isActive(structId) && currentEvent.value.hit === false
}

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
      <p class="font-code text-xs text-text-dim">step {{ index }} / {{ trace.length }}</p>
    </div>

    <div v-if="structs.length === 0" class="py-6 text-center text-sm text-text-dim">
      No tracked operations to show for this run.
    </div>

    <template v-else>
      <div class="mb-4 flex flex-col gap-3">
        <div
          v-for="structId in structs"
          :key="structId"
          class="rounded-card border bg-surface p-3"
          :class="isActive(structId) ? 'border-accent' : 'border-border'"
        >
          <div class="mb-2 flex items-center justify-between">
            <span class="font-code text-xs" :class="isActive(structId) ? 'text-accent' : 'text-text-dim'">
              {{ structType(structId) }}
            </span>
            <span class="rounded-full bg-bg px-1.5 py-0.5 text-[10px] text-text-dim">
              {{ opCounts[structId] || 0 }} ops
            </span>
          </div>

          <!-- Array -->
          <div v-if="state[structId]?.type === 'Array'" class="flex gap-1 overflow-x-auto pb-1">
            <div v-for="(cell, i) in state[structId].cells" :key="i" class="flex shrink-0 flex-col items-center gap-0.5">
              <span class="text-[10px] text-text-dim">{{ i }}</span>
              <span
                class="flex h-9 min-w-9 items-center justify-center rounded-chip border px-1.5 font-code text-xs"
                :class="isActiveCell(structId, i) ? 'border-accent text-accent' : 'border-border text-text'"
              >{{ displayValue(cell) }}</span>
            </div>
            <span v-if="state[structId].cells.length === 0" class="self-center text-xs text-text-dim">empty</span>
          </div>

          <!-- HashMap -->
          <div v-else-if="state[structId]?.type === 'HashMap'" class="flex flex-col gap-1">
            <div
              v-for="entry in state[structId].entries"
              :key="entry.key"
              class="flex items-center justify-between gap-2 rounded-chip border px-2 py-1 font-code text-xs"
              :class="isActiveEntry(structId, entry.key) ? 'border-accent text-accent' : 'border-border text-text'"
            >
              <span class="truncate">{{ formatValue(entry.key) }}</span>
              <span class="shrink-0 text-text-dim">→</span>
              <span class="truncate">{{ formatValue(entry.value) }}</span>
            </div>
            <span v-if="state[structId].entries.length === 0" class="text-xs text-text-dim">empty</span>
            <div
              v-if="isMiss(structId)"
              class="flex items-center gap-2 rounded-chip border border-dashed border-bad px-2 py-1 font-code text-xs text-bad"
            >
              <span>{{ formatValue(currentEvent.key) }}</span>
              <span>not found</span>
            </div>
          </div>

          <!-- HashSet -->
          <div v-else-if="state[structId]?.type === 'HashSet'" class="flex flex-wrap gap-1.5">
            <span
              v-for="v in state[structId].values"
              :key="v"
              class="rounded-chip border px-2 py-1 font-code text-xs"
              :class="isActiveValue(structId, v) ? 'border-accent text-accent' : 'border-border text-text'"
            >{{ displayValue(v) }}</span>
            <span v-if="state[structId].values.length === 0" class="text-xs text-text-dim">empty</span>
            <span
              v-if="isMiss(structId)"
              class="rounded-chip border border-dashed border-bad px-2 py-1 font-code text-xs text-bad"
            >{{ formatValue(currentEvent.value) }} miss</span>
          </div>

          <!-- Stack -->
          <div v-else-if="state[structId]?.type === 'Stack'" class="flex flex-col-reverse items-start gap-1">
            <div
              v-for="(item, i) in state[structId].items"
              :key="i"
              class="rounded-chip border px-3 py-1.5 font-code text-xs"
              :class="isActive(structId) && i === state[structId].items.length - 1
                ? 'border-accent text-accent'
                : 'border-border text-text'"
            >{{ displayValue(item) }}</div>
            <span v-if="state[structId].items.length === 0" class="text-xs text-text-dim">empty</span>
          </div>

          <!-- Deque -->
          <div v-else-if="state[structId]?.type === 'Deque'" class="flex items-center gap-1 overflow-x-auto pb-1">
            <span class="shrink-0 text-[10px] text-text-dim">front</span>
            <div
              v-for="(item, i) in state[structId].items"
              :key="i"
              class="shrink-0 rounded-chip border px-3 py-1.5 font-code text-xs"
              :class="isActive(structId) && (i === 0 || i === state[structId].items.length - 1)
                ? 'border-accent text-accent'
                : 'border-border text-text'"
            >{{ displayValue(item) }}</div>
            <span v-if="state[structId].items.length === 0" class="text-xs text-text-dim">empty</span>
            <span class="shrink-0 text-[10px] text-text-dim">back</span>
          </div>

          <!-- Heap -->
          <div v-else-if="state[structId]?.type === 'Heap'">
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="(v, i) in state[structId].items"
                :key="i"
                class="rounded-chip border px-2 py-1 font-code text-xs"
                :class="isActiveValue(structId, v) ? 'border-accent text-accent' : 'border-border text-text'"
              >{{ displayValue(v) }}</span>
              <span v-if="state[structId].items.length === 0" class="text-xs text-text-dim">empty</span>
            </div>
            <p class="mt-1.5 text-[10px] text-text-dim">shown sorted for clarity — a heap doesn't keep values in a line internally</p>
          </div>

          <p v-if="isActive(structId)" class="mt-2 font-code text-[11px] text-accent">
            {{ describeEvent(currentEvent) }}
          </p>
        </div>
      </div>

      <input
        type="range"
        min="0"
        :max="trace.length"
        :value="index"
        class="mb-3 w-full"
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
