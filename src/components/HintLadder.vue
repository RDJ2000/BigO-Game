<script setup>
import { ref } from 'vue'

const props = defineProps({
  hints: { type: Array, required: true },
})

const revealed = ref(0)

function revealNext() {
  if (revealed.value < props.hints.length) revealed.value++
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <p
      v-for="(hint, i) in hints.slice(0, revealed)"
      :key="i"
      class="rounded-card border border-border bg-surface p-3 text-sm leading-6 text-text-dim"
    >
      {{ hint }}
    </p>
    <button
      v-if="revealed < hints.length"
      type="button"
      class="min-h-11 self-start rounded-chip border border-border px-3 py-2 text-sm text-accent"
      @click="revealNext"
    >
      {{ revealed === 0 ? 'Show a hint' : 'Show another hint' }}
    </button>
  </div>
</template>
