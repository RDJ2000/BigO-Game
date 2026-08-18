<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
    <h1 class="text-2xl font-semibold">BigO</h1>
    <p class="text-text-dim">Fill the slots. Learn what your code actually costs.</p>
    <RouterLink
      to="/levels"
      class="min-h-11 rounded-card bg-accent px-6 py-3 font-medium text-bg"
    >
      Play
    </RouterLink>
  </div>
</template>
