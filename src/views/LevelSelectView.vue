<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { loadAllLevels } from '../composables/useLevel'
import { useProgressStore } from '../stores/progress'
import { groupByCategory } from '../lib/categories'
import ThemeToggle from '../components/ThemeToggle.vue'
import GlassToggle from '../components/GlassToggle.vue'
import { useTheme } from '../composables/useTheme'

const route = useRoute()
const router = useRouter()
const progress = useProgressStore()
const { theme } = useTheme()
const levels = ref([])
const loading = ref(true)
const loadError = ref(null)

const categories = computed(() => groupByCategory(levels.value))

onMounted(async () => {
  try {
    await progress.load()
    levels.value = await loadAllLevels()
  } catch (err) {
    loadError.value = err.message || 'Failed to load levels.'
  } finally {
    loading.value = false
    // route.hash can lag on a hard navigation until the router's initial
    // resolution finishes, so read the URL directly instead.
    const hash = window.location.hash || route.hash
    if (hash) {
      await nextTick()
      const el = document.getElementById(hash.slice(1))
      if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' })
    }
  }
})

function openLevel(level, isUnlocked) {
  if (!isUnlocked) return
  router.push(`/level/${level.id}`)
}

function categoryProgressPct(cat) {
  const max = cat.levels.length * 3
  if (max === 0) return 0
  return Math.round((progress.starsForLevels(cat.levels) / max) * 100)
}

function catColor(cat) {
  return cat.color[theme.value] ?? cat.color.dark
}
</script>

<template>
  <div class="min-h-screen p-4 md:p-8">
    <div class="mx-auto w-full max-w-md md:max-w-4xl">
      <header class="mb-5 flex items-center gap-3 md:mb-8">
        <RouterLink to="/" aria-label="Home" class="flex h-11 w-11 items-center justify-center rounded-chip text-text">
          ←
        </RouterLink>
        <h1 class="flex-1 text-lg font-semibold text-text md:text-xl">Levels</h1>
        <GlassToggle />
        <ThemeToggle />
      </header>

      <div v-if="loading" class="p-6 text-center text-text-dim">Loading…</div>
      <div v-else-if="loadError" class="p-6 text-center text-bad">{{ loadError }}</div>

      <div v-else class="flex flex-col gap-8 md:gap-10">
        <section v-for="cat in categories" :key="cat.family" :id="cat.family">
          <div class="mb-4 flex items-center justify-between gap-3">
            <div class="flex min-w-0 items-center gap-3">
              <span
                class="icon-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-chip text-lg font-semibold"
                :style="{ color: catColor(cat) }"
                aria-hidden="true"
              >{{ cat.glyph }}</span>
              <div class="min-w-0">
                <h2 class="truncate text-lg font-semibold tracking-tight text-text md:text-xl">{{ cat.title }}</h2>
                <p class="truncate text-sm text-text-dim">{{ cat.blurb }}</p>
              </div>
            </div>
            <p class="shrink-0 font-code text-xs text-text-dim">
              {{ progress.starsForLevels(cat.levels) }} / {{ cat.levels.length * 3 }}★
            </p>
          </div>

          <div class="mb-4 h-1.5 overflow-hidden rounded-full bg-surface" role="presentation">
            <div
              class="h-full rounded-full transition-[width] duration-300"
              :style="{ width: `${categoryProgressPct(cat)}%`, backgroundColor: catColor(cat) }"
            />
          </div>

          <ul class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            <li v-for="level in cat.levels" :key="level.id">
              <button
                type="button"
                class="flex min-h-11 w-full items-center justify-between gap-3 rounded-card border-y border-r border-l-[3px] border-border bg-surface p-5 text-left transition-all disabled:opacity-40 md:h-full md:hover:-translate-y-0.5 md:hover:border-y-accent md:hover:border-r-accent md:hover:shadow-[var(--shadow-elevated)]"
                :style="{ borderLeftColor: progress.isUnlocked(level, cat.levels) ? catColor(cat) : undefined }"
                :disabled="!progress.isUnlocked(level, cat.levels)"
                @click="openLevel(level, progress.isUnlocked(level, cat.levels))"
              >
                <div class="min-w-0">
                  <p class="truncate text-base font-semibold text-text">{{ level.title }}</p>
                  <p class="mt-1 truncate text-sm leading-6 text-text-dim">{{ level.brief }}</p>
                  <div class="mt-2.5 flex gap-1" :aria-label="`Difficulty ${level.difficulty} of 3`">
                    <span
                      v-for="d in 3"
                      :key="d"
                      class="h-1.5 w-4 rounded-full"
                      :class="d <= level.difficulty ? '' : 'bg-border'"
                      :style="d <= level.difficulty ? { backgroundColor: catColor(cat) } : undefined"
                    />
                  </div>
                </div>
                <span class="shrink-0 font-code text-base text-accent" aria-hidden="true">
                  <template v-if="progress.isUnlocked(level, cat.levels)">
                    <span v-for="s in 3" :key="s" :class="s <= progress.starsFor(level.id) ? '' : 'text-border'">★</span>
                  </template>
                  <template v-else>🔒</template>
                </span>
              </button>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>
