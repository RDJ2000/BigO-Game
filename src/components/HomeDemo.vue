<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SlotChip from './SlotChip.vue'
import ComplexityBadge from './ComplexityBadge.vue'
import GrowthChart from './GrowthChart.vue'
import { highlightLine, TONE_CLASS } from '../lib/highlightPython'

const STAGES = ['empty', 'filled', 'running', 'reveal']
const STAGE_MS = 1700

const stage = ref('empty')
const reducedMotion = ref(false)
let timer = null

const demoPoints = [
  { n: 50, value: 150 },
  { n: 100, value: 300 },
  { n: 200, value: 600 },
  { n: 400, value: 1200 },
  { n: 800, value: 2400 },
]

function advance() {
  const i = STAGES.indexOf(stage.value)
  stage.value = STAGES[(i + 1) % STAGES.length]
}

onMounted(() => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = mq.matches
  if (reducedMotion.value) {
    stage.value = 'reveal'
    return
  }
  timer = setInterval(advance, STAGE_MS)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <div class="rounded-card border border-border bg-surface p-4 text-left">
    <div class="mb-3 flex items-center justify-between">
      <p class="text-xs tracking-wide text-text-dim uppercase">Two Sum</p>
      <p class="font-code text-xs text-text-dim">n = 800</p>
    </div>

    <div class="rounded-card border border-border bg-bg p-3 font-code text-xs leading-6 text-text">
      <div>
        <span v-for="(tok, i) in highlightLine('seen = HashMap()')" :key="i" :class="TONE_CLASS[tok.tone]">{{ tok.text }}</span>
      </div>
      <div class="flex flex-wrap items-center gap-1">
        <span>if</span>
        <SlotChip :filled="stage !== 'empty'" code="seen.has(target - n): return [seen.get(...), i]" />
      </div>
    </div>

    <div class="mt-4 flex min-h-24 flex-col items-center justify-center gap-3 text-center">
      <p v-if="stage === 'empty'" class="text-sm text-text-dim">tap to fill…</p>

      <p v-else-if="stage === 'filled'" class="font-code text-sm text-accent">ready to run</p>

      <p v-else-if="stage === 'running'" class="font-code text-sm text-text-dim">Running…</p>

      <div v-else class="flex w-full flex-col items-center gap-3">
        <div class="flex gap-1 text-xl text-accent" aria-hidden="true">★★★</div>
        <div class="flex items-center gap-2">
          <ComplexityBadge label="O(n)" tone="good" />
          <span class="text-xs text-text-dim">par O(n)</span>
        </div>
        <GrowthChart :points="demoPoints" label="Demo growth chart" />
      </div>
    </div>
  </div>
</template>
