<script setup>
import { onMounted } from 'vue'
import { usePyodide } from './composables/usePyodide'

const pyodide = usePyodide()

onMounted(() => {
  pyodide.preload()
})
</script>

<template>
  <div class="min-h-screen bg-bg text-text">
    <router-view />
  </div>
</template>
