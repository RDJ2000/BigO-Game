<script setup>
import { useGlass } from '../composables/useGlass'

const { glass, toggle } = useGlass()
</script>

<template>
  <button
    type="button"
    class="flex h-11 w-11 items-center justify-center rounded-chip text-text-dim"
    :aria-label="glass ? 'Turn off glass surfaces' : 'Turn on glass surfaces'"
    :aria-pressed="glass"
    @click="toggle"
  >
    <span aria-hidden="true">{{ glass ? '◆' : '◇' }}</span>
  </button>
</template>
