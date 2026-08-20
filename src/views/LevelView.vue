<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getLevelById, loadAllLevels } from '../composables/useLevel'
import { useSessionStore } from '../stores/session'
import { useProgressStore } from '../stores/progress'
import CodeCard from '../components/CodeCard.vue'
import CandidateSheet from '../components/CandidateSheet.vue'
import ResultPanel from '../components/ResultPanel.vue'
import HintLadder from '../components/HintLadder.vue'
import ThemeToggle from '../components/ThemeToggle.vue'

const props = defineProps({ id: { type: String, required: true } })
const route = useRoute()
const router = useRouter()

const session = useSessionStore()
const progress = useProgressStore()

const loading = ref(true)
const loadError = ref(null)
const briefExpanded = ref(true)
const hintsOpen = ref(false)
const activeSlotId = ref(null)

async function loadLevel(id) {
  loading.value = true
  loadError.value = null
  try {
    const level = await getLevelById(id)
    if (!level) {
      loadError.value = `No level found with id "${id}".`
      return
    }
    session.loadLevel(level)
    briefExpanded.value = true
    hintsOpen.value = false
  } catch (err) {
    loadError.value = err.message || 'Failed to load level.'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await progress.load()
  await loadLevel(props.id)
})

watch(() => route.params.id, (id) => {
  if (id) loadLevel(id)
})

const activeSlot = computed(() => {
  if (!session.level || !activeSlotId.value) return null
  return session.level.slots.find((s) => s.id === activeSlotId.value) || null
})

function openSlot(slotId) {
  activeSlotId.value = slotId
}

function closeSheet() {
  activeSlotId.value = null
}

function selectCandidate(candidateId) {
  if (!activeSlotId.value) return
  session.selectCandidate(activeSlotId.value, candidateId)
  closeSheet()
}

async function handleRun() {
  await session.run()
  if (session.status === 'result' && session.score) {
    await progress.recordStars(session.level.id, session.score.stars)
  }
}

function retry() {
  session.reset()
}

function closeResult() {
  session.status = 'idle'
}

function goBack() {
  router.push('/levels')
}
</script>

<template>
  <div v-if="loading" class="flex min-h-screen items-center justify-center text-text-dim">
    Loading level…
  </div>

  <div v-else-if="loadError" class="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
    <p class="text-bad">{{ loadError }}</p>
    <button class="min-h-11 rounded-card border border-border px-4 py-2 text-text" @click="goBack">
      Back to levels
    </button>
  </div>

  <div v-else-if="session.level" class="flex min-h-screen flex-col pb-32">
    <header class="border-b border-border">
      <div class="mx-auto flex max-w-2xl items-center gap-3 p-4">
        <button
          type="button"
          aria-label="Back to levels"
          class="flex h-11 w-11 items-center justify-center rounded-chip text-text"
          @click="goBack"
        >
          ←
        </button>
        <h1 class="flex-1 truncate text-base font-semibold text-text md:text-lg">{{ session.level.title }}</h1>
        <span class="text-lg text-accent" aria-hidden="true">
          <span v-for="i in 3" :key="i" :class="i <= progress.starsFor(session.level.id) ? '' : 'text-border'">★</span>
        </span>
        <button
          type="button"
          aria-label="Hints"
          class="flex h-11 w-11 items-center justify-center rounded-chip text-text-dim"
          @click="hintsOpen = !hintsOpen"
        >
          ?
        </button>
        <ThemeToggle />
      </div>
    </header>

    <section class="border-b border-border">
      <div class="mx-auto max-w-2xl p-4">
        <button
          type="button"
          class="flex min-h-11 w-full items-start justify-between gap-2 text-left"
          @click="briefExpanded = !briefExpanded"
        >
          <p class="text-sm leading-6 text-text-dim" :class="{ 'line-clamp-1': !briefExpanded }">
            {{ session.level.brief }}
          </p>
          <span class="shrink-0 text-text-dim">{{ briefExpanded ? '−' : '+' }}</span>
        </button>
        <ul v-if="briefExpanded && session.level.constraints.length" class="mt-2 list-disc pl-5 text-xs text-text-dim">
          <li v-for="c in session.level.constraints" :key="c">{{ c }}</li>
        </ul>
      </div>
    </section>

    <section v-if="hintsOpen" class="border-b border-border">
      <div class="mx-auto max-w-2xl p-4">
        <HintLadder :hints="session.level.hints" />
      </div>
    </section>

    <section class="flex-1 p-4">
      <div class="mx-auto max-w-2xl">
        <CodeCard
          :skeleton="session.level.skeleton"
          :values="session.slotValues"
          :candidate-code="session.candidateCode"
          @tap-slot="openSlot"
        />
      </div>
    </section>

    <div v-if="session.errorMessage" class="mx-auto mb-4 w-full max-w-2xl px-4">
      <div class="rounded-card border border-bad bg-surface p-3 text-sm text-bad">
        {{ session.errorMessage }}
      </div>
    </div>

    <footer
      class="fixed inset-x-0 bottom-0 border-t border-border bg-bg"
      style="padding-bottom: max(0px, env(safe-area-inset-bottom))"
    >
      <div class="mx-auto max-w-2xl px-4 pt-4 pb-4">
        <div class="mb-3 flex justify-center gap-6 text-xs text-text-dim">
          <span>Target: <span class="font-code text-text">{{ session.level.par.time }}</span> time</span>
          <span><span class="font-code text-text">{{ session.level.par.space }}</span> space</span>
        </div>
        <button
          type="button"
          class="btn-primary min-h-11 w-full rounded-card px-4 py-3 text-base font-medium text-bg disabled:opacity-40 md:mx-auto md:block md:w-64"
          :disabled="!session.allSlotsFilled || session.status === 'running'"
          @click="handleRun"
        >
          {{ session.status === 'running' ? 'Running…' : 'Run' }}
        </button>
      </div>
    </footer>

    <CandidateSheet
      :open="!!activeSlot"
      :slot-label="activeSlot?.label || ''"
      :candidates="activeSlot?.candidates || []"
      :selected-id="activeSlot ? session.slotValues[activeSlot.id] : null"
      @select="selectCandidate"
      @close="closeSheet"
    />

    <ResultPanel
      v-if="session.status === 'result' && session.result && session.score"
      :level="session.level"
      :result="session.result"
      :score="session.score"
      @retry="retry"
      @close="closeResult"
    />
  </div>
</template>
