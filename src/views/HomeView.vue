<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { loadAllLevels } from '../composables/useLevel'
import { useProgressStore } from '../stores/progress'
import { groupByCategory } from '../lib/categories'
import HomeDemo from '../components/HomeDemo.vue'
import ParticleField from '../components/ParticleField.vue'
import ThemeToggle from '../components/ThemeToggle.vue'
import GlassToggle from '../components/GlassToggle.vue'
import { useTheme } from '../composables/useTheme'

const progress = useProgressStore()
const levels = ref([])
const loading = ref(true)
const { theme } = useTheme()

const categories = computed(() => groupByCategory(levels.value))
const totalPossible = computed(() => levels.value.length * 3)
const hasProgress = computed(() => progress.totalStars > 0)

function catColor(cat) {
  return cat.color[theme.value] ?? cat.color.dark
}

onMounted(async () => {
  await progress.load()
  try {
    levels.value = await loadAllLevels()
  } catch {
    levels.value = []
  } finally {
    loading.value = false
  }
})

const FEATURES = [
  {
    glyph: '▶',
    title: 'Real CPython, not a mock',
    body: 'Every submission runs in Pyodide, a real Python interpreter compiled to WebAssembly — not a pattern-matcher pretending to grade your code.',
  },
  {
    glyph: '✓',
    title: 'Correctness gates the score',
    body: 'Fast-but-wrong scores zero. You only get graded on complexity once your solution actually passes.',
  },
  {
    glyph: '∿',
    title: 'The growth curve, not a grade',
    body: 'Operation counts are fitted to a real curve — O(n), O(n²), O(log n) — least-squares, same math a profiler would use.',
  },
  {
    glyph: '⊞',
    title: 'Watch it run',
    body: 'Every result replays as real memory — array cells, hashmap rows, a stack growing and shrinking — updating live as playback steps through the actual operations your code performed.',
  },
]
</script>

<template>
  <ParticleField />

  <div class="fixed top-3 right-3 z-10 flex gap-1 md:top-5 md:right-5">
    <GlassToggle />
    <ThemeToggle />
  </div>

  <div class="relative z-0 flex min-h-screen flex-col px-5 pt-10 pb-16 md:px-10 lg:px-16">
    <div class="mx-auto w-full max-w-md md:max-w-4xl">
      <!-- Hero -->
      <section class="mb-10 text-center md:mb-16 md:flex md:items-center md:gap-12 md:text-left">
        <div class="md:flex-1">
          <div
            class="btn-primary mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-card font-code text-3xl font-bold text-bg md:mx-0"
            aria-hidden="true"
          >
            O
          </div>
          <h1 class="mb-2 text-3xl font-semibold tracking-tight text-text md:text-5xl">BigO</h1>
          <p class="mx-auto mb-1 max-w-xs text-text-dim md:mx-0 md:max-w-sm md:text-lg">
            Fill the slots. Watch real Python run. Get scored on what your code actually costs.
          </p>

          <p v-if="!loading && hasProgress" class="mt-3 font-code text-xs text-text-dim">
            {{ progress.totalStars }} / {{ totalPossible }}★ earned so far
          </p>

          <RouterLink
            to="/levels"
            class="btn-primary mt-6 inline-flex min-h-11 items-center justify-center rounded-card px-8 py-3 text-base font-medium text-bg"
          >
            {{ hasProgress ? 'Continue' : 'Start playing' }}
          </RouterLink>
        </div>

        <div class="mt-10 md:mt-0 md:w-96 md:shrink-0">
          <p class="mb-3 text-center text-xs tracking-wide text-text-dim uppercase md:text-left">What a run looks like</p>
          <HomeDemo />
        </div>
      </section>

      <!-- How it works -->
      <section class="mb-10 md:mb-16">
        <p class="mb-5 text-center text-xs font-medium tracking-wide text-text-dim uppercase">How it works</p>
        <ol class="mx-auto flex max-w-md flex-col gap-5 md:max-w-none md:flex-row md:gap-6">
          <li class="flex gap-4 md:flex-1 md:flex-col md:gap-3">
            <span class="icon-badge flex h-9 w-9 shrink-0 items-center justify-center rounded-chip font-code text-sm font-semibold text-accent">1</span>
            <p class="text-sm leading-6 text-text-dim"><span class="font-medium text-text">Fill the blanks</span> in a real Python skeleton by tapping a slot and picking from a bottom sheet.</p>
          </li>
          <li class="flex gap-4 md:flex-1 md:flex-col md:gap-3">
            <span class="icon-badge flex h-9 w-9 shrink-0 items-center justify-center rounded-chip font-code text-sm font-semibold text-accent">2</span>
            <p class="text-sm leading-6 text-text-dim"><span class="font-medium text-text">Hit Run.</span> Your code executes for real, against tests, then again at five input sizes.</p>
          </li>
          <li class="flex gap-4 md:flex-1 md:flex-col md:gap-3">
            <span class="icon-badge flex h-9 w-9 shrink-0 items-center justify-center rounded-chip font-code text-sm font-semibold text-accent">3</span>
            <p class="text-sm leading-6 text-text-dim"><span class="font-medium text-text">See the curve.</span> Operation counts, a growth chart, and a replay of exactly what ran — then the lesson.</p>
          </li>
        </ol>
      </section>

      <!-- Features -->
      <section class="mb-10 grid grid-cols-1 gap-3 sm:grid-cols-2 md:mb-16 lg:grid-cols-4">
        <div v-for="f in FEATURES" :key="f.title" class="rounded-card border border-border bg-surface p-5">
          <span
            class="icon-badge mb-3 flex h-9 w-9 items-center justify-center rounded-chip text-base text-accent"
            aria-hidden="true"
          >{{ f.glyph }}</span>
          <p class="mb-1.5 text-base font-semibold text-text">{{ f.title }}</p>
          <p class="text-sm leading-6 text-text-dim">{{ f.body }}</p>
        </div>
      </section>

      <!-- Categories -->
      <section v-if="!loading && categories.length" class="mb-6">
        <p class="mb-3 text-center text-xs tracking-wide text-text-dim uppercase">Categories</p>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <RouterLink
            v-for="cat in categories"
            :key="cat.family"
            :to="`/levels#${cat.family}`"
            class="flex min-h-11 items-center gap-3 rounded-card border-y border-r border-l-[3px] border-border bg-surface p-4 transition-all md:hover:-translate-y-0.5 md:hover:border-y-accent md:hover:border-r-accent md:hover:shadow-[var(--shadow-elevated)]"
            :style="{ borderLeftColor: catColor(cat) }"
          >
            <span
              class="icon-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-chip text-lg font-semibold"
              :style="{ color: catColor(cat) }"
              aria-hidden="true"
            >{{ cat.glyph }}</span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-base font-semibold text-text">{{ cat.title }}</span>
              <span class="block truncate text-sm text-text-dim">{{ cat.blurb }}</span>
              <span class="mt-2 block h-1.5 overflow-hidden rounded-full bg-bg">
                <span
                  class="block h-full rounded-full"
                  :style="{
                    width: `${Math.round((progress.starsForLevels(cat.levels) / (cat.levels.length * 3 || 1)) * 100)}%`,
                    backgroundColor: catColor(cat),
                  }"
                />
              </span>
            </span>
            <span class="shrink-0 font-code text-xs text-text-dim">
              {{ progress.starsForLevels(cat.levels) }}/{{ cat.levels.length * 3 }}★
            </span>
          </RouterLink>
        </div>
      </section>

      <footer class="mt-auto pt-6 text-center text-xs text-text-dim">
        <a
          href="https://github.com/RDJ2000/BigO-Game"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-11 items-center justify-center px-2 underline decoration-border underline-offset-4"
        >
          View source on GitHub
        </a>
      </footer>
    </div>
  </div>
</template>
