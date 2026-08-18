<script setup>
defineProps({
  filled: { type: Boolean, default: false },
  code: { type: String, default: '' },
})

defineEmits(['tap'])
</script>

<template>
  <button
    type="button"
    class="inline-block min-h-11 max-w-full rounded-chip border px-3 py-2 text-left font-code text-sm leading-6 align-middle whitespace-pre-wrap break-words"
    :class="filled
      ? 'border-border bg-surface text-text'
      : 'border-dashed border-accent text-accent animate-pulse'"
    :aria-label="filled ? `Slot filled: ${code}` : 'Tap to fill this slot'"
    @click="$emit('tap')"
  >
    <span v-if="filled">{{ code }}</span>
    <span v-else>tap to fill</span>
  </button>
</template>
