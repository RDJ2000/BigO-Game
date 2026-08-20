<script setup>
import { ref } from 'vue'
import ComplexityBadge from './ComplexityBadge.vue'
import GrowthChart from './GrowthChart.vue'
import MemoryReveal from './MemoryReveal.vue'
import { useFocusTrap } from '../composables/useFocusTrap'

const props = defineProps({
  level: { type: Object, required: true },
  result: { type: Object, required: true }, // { tests, points }
  score: { type: Object, required: true }, // { stars, time, space, timeMeets, spaceMeets }
})

const emit = defineEmits(['retry', 'close'])

function tone(meets) {
  return meets ? 'good' : 'warn'
}

// Mounted only while the result is showing (parent gates with v-if), so it's
// open for this component's entire lifetime.
const dialogRef = ref(null)
const isOpen = ref(true)
useFocusTrap(dialogRef, isOpen, () => emit('close'))
</script>

<template>
  <div
    ref="dialogRef"
    class="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-sheet border-t border-border bg-surface p-5 sm:mx-auto sm:mb-6 sm:max-w-lg sm:rounded-sheet sm:border"
    style="padding-bottom: max(2rem, env(safe-area-inset-bottom))"
    role="dialog"
    aria-modal="true"
    aria-label="Result"
    tabindex="-1"
  >
    <div class="mx-auto mb-4 h-1.5 w-10 rounded-full bg-border" aria-hidden="true" />

    <div
      class="mb-5 flex items-center justify-center gap-1 text-3xl"
      role="img"
      :aria-label="`${score.stars} out of 3 stars`"
    >
      <span
        v-for="i in 3"
        :key="i"
        class="inline-block"
        :class="i <= score.stars ? 'text-accent star-pop' : 'text-border'"
        :style="i <= score.stars ? { animationDelay: `${(i - 1) * 120}ms` } : undefined"
      >★</span>
    </div>

    <template v-if="!result.tests.passed">
      <div class="rounded-card border border-bad bg-bg p-4 text-center">
        <p class="font-medium text-bad">Not quite — one of the tests didn't pass.</p>
        <p v-if="result.tests.error" class="mt-3 font-code text-xs whitespace-pre-wrap break-words text-text-dim">
          {{ result.tests.error }}
        </p>
      </div>
    </template>

    <template v-else>
      <div class="mb-5 grid grid-cols-2 gap-3 text-center">
        <div>
          <p class="text-xs tracking-wide text-text-dim uppercase">Time</p>
          <div class="mt-1 flex flex-wrap items-center justify-center gap-2">
            <ComplexityBadge :label="score.time.best" :tone="tone(score.timeMeets)" />
            <span class="text-xs text-text-dim">par {{ level.par.time }}</span>
          </div>
        </div>
        <div>
          <p class="text-xs tracking-wide text-text-dim uppercase">Space</p>
          <div class="mt-1 flex flex-wrap items-center justify-center gap-2">
            <ComplexityBadge :label="score.space.best" :tone="tone(score.spaceMeets)" />
            <span class="text-xs text-text-dim">par {{ level.par.space }}</span>
          </div>
        </div>
      </div>

      <div class="mb-5 overflow-x-auto rounded-card border border-border">
        <table class="w-full font-code text-xs">
          <thead>
            <tr class="border-b border-border text-text-dim">
              <th class="px-3 py-2 text-left">n</th>
              <th class="px-3 py-2 text-right">ops</th>
              <th class="px-3 py-2 text-right">space</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in result.points" :key="p.n" class="border-b border-border last:border-0">
              <td class="px-3 py-2">{{ p.n }}</td>
              <td class="px-3 py-2 text-right">{{ p.ops.toLocaleString() }}</td>
              <td class="px-3 py-2 text-right">{{ p.space.toLocaleString() }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mb-5">
        <GrowthChart :points="result.points.map((p) => ({ n: p.n, value: p.ops }))" label="Operations by input size" />
      </div>

      <div v-if="result.trace && result.trace.length" class="mb-5">
        <MemoryReveal :trace="result.trace" />
      </div>

      <div class="mb-5 rounded-card border border-border bg-bg p-4">
        <p class="mb-1 text-sm font-semibold text-text">{{ level.teaches.title }}</p>
        <p class="text-sm leading-6 text-text-dim">{{ level.teaches.body }}</p>
      </div>
    </template>

    <div class="flex gap-3">
      <button
        type="button"
        class="min-h-11 flex-1 rounded-card border border-border px-4 py-3 text-sm font-medium text-text"
        @click="$emit('retry')"
      >
        Try again
      </button>
      <button
        type="button"
        class="btn-primary min-h-11 flex-1 rounded-card px-4 py-3 text-sm font-medium text-bg"
        @click="$emit('close')"
      >
        Done
      </button>
    </div>
  </div>
</template>

<style scoped>
.star-pop {
  animation: star-pop 400ms cubic-bezier(0.34, 1.56, 0.64, 1) backwards;
}

@keyframes star-pop {
  0% {
    transform: scale(0.3);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}
</style>
