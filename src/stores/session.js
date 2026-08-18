import { defineStore } from 'pinia'
import { toRaw } from 'vue'
import { substitute } from '../lib/template'
import { usePyodide } from '../composables/usePyodide'
import { scoreRun } from '../composables/useScoring'

export const useSessionStore = defineStore('session', {
  state: () => ({
    level: null,
    slotValues: {}, // slotId -> candidateId
    status: 'idle', // idle | running | result | error
    result: null, // { tests, points }
    score: null, // { stars, time, space, timeMeets, spaceMeets }
    errorMessage: null,
  }),

  getters: {
    allSlotsFilled(state) {
      if (!state.level) return false
      return state.level.slots.every((s) => !!state.slotValues[s.id])
    },
  },

  actions: {
    loadLevel(level) {
      this.level = level
      this.slotValues = {}
      this.status = 'idle'
      this.result = null
      this.score = null
      this.errorMessage = null
    },

    selectCandidate(slotId, candidateId) {
      this.slotValues = { ...this.slotValues, [slotId]: candidateId }
    },

    candidateCode(slotId, candidateId) {
      const slot = this.level?.slots.find((s) => s.id === slotId)
      const candidate = slot?.candidates.find((c) => c.id === candidateId)
      return candidate?.code || ''
    },

    async run() {
      if (!this.level || !this.allSlotsFilled) return
      this.status = 'running'
      this.errorMessage = null

      const level = toRaw(this.level)
      const slotCode = {}
      for (const slotId of Object.keys(toRaw(this.slotValues))) {
        slotCode[slotId] = this.candidateCode(slotId, this.slotValues[slotId])
      }
      const source = substitute(level.skeleton, slotCode)
      const pyodide = usePyodide()

      try {
        const result = await pyodide.run(source, toRaw(level.tests), toRaw(level.scaling))
        this.result = result
        this.score = result.tests.passed
          ? scoreRun(result.points, this.level.par)
          : { stars: 0 }
        this.status = 'result'
      } catch (err) {
        this.errorMessage = err.message
        this.status = 'error'
      }
    },

    reset() {
      if (!this.level) return
      this.loadLevel(this.level)
    },
  },
})
