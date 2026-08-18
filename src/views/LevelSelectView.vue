<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { loadAllLevels } from '../composables/useLevel'
import { useProgressStore } from '../stores/progress'

const router = useRouter()
const progress = useProgressStore()
const levels = ref([])
const loading = ref(true)
const loadError = ref(null)

onMounted(async () => {
  try {
    await progress.load()
    levels.value = await loadAllLevels()
  } catch (err) {
    loadError.value = err.message || 'Failed to load levels.'
  } finally {
    loading.value = false
  }
})

function unlocked(level, index) {
  if (index === 0) return true
  const prev = levels.value[index - 1]
  return progress.starsFor(prev.id) > 0
}

function openLevel(level, isUnlocked) {
  if (!isUnlocked) return
  router.push(`/level/${level.id}`)
}
</script>

<template>
  <div class="min-h-screen p-4">
    <header class="mb-4 flex items-center gap-3">
      <RouterLink to="/" aria-label="Home" class="flex h-11 w-11 items-center justify-center rounded-chip text-text">
        ←
      </RouterLink>
      <h1 class="text-lg font-semibold text-text">Levels</h1>
    </header>

    <div v-if="loading" class="p-6 text-center text-text-dim">Loading…</div>
    <div v-else-if="loadError" class="p-6 text-center text-bad">{{ loadError }}</div>

    <ul v-else class="flex flex-col gap-3">
      <li v-for="(level, i) in levels" :key="level.id">
        <button
          type="button"
          class="flex min-h-11 w-full items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 text-left disabled:opacity-40"
          :disabled="!unlocked(level, i)"
          @click="openLevel(level, unlocked(level, i))"
        >
          <div class="min-w-0">
            <p class="truncate text-sm font-medium text-text">{{ level.title }}</p>
            <p class="truncate text-xs text-text-dim">{{ level.brief }}</p>
          </div>
          <span class="shrink-0 font-code text-sm text-accent" aria-hidden="true">
            <template v-if="unlocked(level, i)">
              <span v-for="s in 3" :key="s" :class="s <= progress.starsFor(level.id) ? '' : 'text-border'">★</span>
            </template>
            <template v-else>🔒</template>
          </span>
        </button>
      </li>
    </ul>
  </div>
</template>
