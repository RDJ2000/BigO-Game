<script setup>
defineProps({
  label: { type: String, required: true },
  tone: { type: String, default: 'neutral' }, // good | warn | bad | neutral
})
</script>

<template>
  <span
    class="inline-flex items-center rounded-chip border px-2 py-1 font-code text-xs"
    :class="{
      'border-good text-good': tone === 'good',
      'border-warn text-warn': tone === 'warn',
      'border-bad text-bad': tone === 'bad',
      'border-border text-text-dim': tone === 'neutral',
    }"
  >{{ label }}</span>
</template>
