<script setup>
import { ref, toRef } from 'vue'
import { useFocusTrap } from '../composables/useFocusTrap'
import { highlightLine, TONE_CLASS } from '../lib/highlightPython'

const props = defineProps({
  open: { type: Boolean, default: false },
  slotLabel: { type: String, default: '' },
  candidates: { type: Array, default: () => [] }, // [{id, code}]
  selectedId: { type: String, default: null },
})

const emit = defineEmits(['select', 'close'])

const dragStartY = ref(null)
const dragDeltaY = ref(0)
const dialogRef = ref(null)

useFocusTrap(dialogRef, toRef(props, 'open'), () => emit('close'))

function onTouchStart(e) {
  dragStartY.value = e.touches[0].clientY
}

function onTouchMove(e) {
  if (dragStartY.value === null) return
  dragDeltaY.value = Math.max(0, e.touches[0].clientY - dragStartY.value)
}

function onTouchEnd() {
  if (dragDeltaY.value > 80) {
    emit('close')
  }
  dragStartY.value = null
  dragDeltaY.value = 0
}
</script>

<template>
  <Teleport to="body">
    <Transition name="sheet-fade">
      <div
        v-if="open"
        class="fixed inset-0 z-40 bg-black/50"
        @click.self="$emit('close')"
      />
    </Transition>
    <Transition name="sheet-slide">
      <div
        v-if="open"
        ref="dialogRef"
        class="fixed inset-x-0 bottom-0 z-50 max-h-[75vh] overflow-y-auto rounded-t-sheet border-t border-border bg-surface p-4 sm:mx-auto sm:mb-6 sm:max-w-lg sm:rounded-sheet sm:border"
        style="padding-bottom: max(2rem, env(safe-area-inset-bottom))"
        role="dialog"
        aria-modal="true"
        :aria-label="`Choose code for: ${slotLabel}`"
        tabindex="-1"
        :style="{ transform: `translateY(${dragDeltaY}px)` }"
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
      >
        <div class="mx-auto mb-4 h-1.5 w-10 rounded-full bg-border" aria-hidden="true" />
        <h2 class="mb-3 px-1 text-xs font-medium tracking-wide text-text-dim uppercase">
          {{ slotLabel }}
        </h2>
        <div class="flex flex-col gap-3">
          <button
            v-for="c in candidates"
            :key="c.id"
            type="button"
            class="min-h-11 rounded-card border p-3 text-left font-code text-sm leading-6 whitespace-pre-wrap break-words"
            :class="selectedId === c.id
              ? 'border-accent bg-bg text-text'
              : 'border-border bg-bg text-text'"
            @click="$emit('select', c.id)"
          >
            <span v-for="(tok, i) in highlightLine(c.code)" :key="i" :class="TONE_CLASS[tok.tone]">{{ tok.text }}</span>
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.sheet-fade-enter-active,
.sheet-fade-leave-active {
  transition: opacity 200ms ease;
}
.sheet-fade-enter-from,
.sheet-fade-leave-to {
  opacity: 0;
}

.sheet-slide-enter-active,
.sheet-slide-leave-active {
  transition: transform 200ms ease;
}
.sheet-slide-enter-from,
.sheet-slide-leave-to {
  transform: translateY(100%);
}
</style>
