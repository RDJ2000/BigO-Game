<script setup>
import { computed } from 'vue'
import SlotChip from './SlotChip.vue'
import { highlightLine, TONE_CLASS } from '../lib/highlightPython'

const props = defineProps({
  skeleton: { type: String, required: true },
  values: { type: Object, required: true }, // { slotId: candidateId }
  candidateCode: { type: Function, required: true }, // (slotId, candidateId) => code
})

defineEmits(['tap-slot'])

const segments = computed(() => {
  const parts = []
  const re = /\{\{(\w+)\}\}/g
  let lastIndex = 0
  let match
  while ((match = re.exec(props.skeleton))) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: props.skeleton.slice(lastIndex, match.index) })
    }
    parts.push({ type: 'slot', id: match[1] })
    lastIndex = re.lastIndex
  }
  if (lastIndex < props.skeleton.length) {
    parts.push({ type: 'text', value: props.skeleton.slice(lastIndex) })
  }
  return parts
})
</script>

<template>
  <div
    class="overflow-x-auto rounded-card border border-border bg-surface p-4 font-code text-sm leading-6 whitespace-pre-wrap break-words text-text"
  >
    <template v-for="(seg, i) in segments" :key="i">
      <template v-if="seg.type === 'text'">
        <span
          v-for="(tok, j) in highlightLine(seg.value)"
          :key="j"
          :class="TONE_CLASS[tok.tone]"
        >{{ tok.text }}</span>
      </template>
      <SlotChip
        v-else
        :filled="!!values[seg.id]"
        :code="values[seg.id] ? candidateCode(seg.id, values[seg.id]) : ''"
        @tap="$emit('tap-slot', seg.id)"
      />
    </template>
  </div>
</template>
