import { defineStore } from 'pinia'
import { toRaw } from 'vue'
import { get, set } from 'idb-keyval'

const STORAGE_KEY = 'bigo-progress'

export const useProgressStore = defineStore('progress', {
  state: () => ({
    stars: {}, // levelId -> 0-3
    loaded: false,
  }),

  getters: {
    starsFor: (state) => (levelId) => state.stars[levelId] ?? 0,

    isUnlocked: (state) => (level, allLevelsInPack) => {
      const index = allLevelsInPack.findIndex((l) => l.id === level.id)
      if (index <= 0) return true
      const prev = allLevelsInPack[index - 1]
      return (state.stars[prev.id] ?? 0) > 0
    },

    totalStars: (state) => Object.values(state.stars).reduce((a, b) => a + b, 0),
  },

  actions: {
    async load() {
      if (this.loaded) return
      const saved = await get(STORAGE_KEY)
      if (saved) this.stars = saved
      this.loaded = true
    },

    async recordStars(levelId, stars) {
      const best = Math.max(this.stars[levelId] ?? 0, stars)
      this.stars = { ...this.stars, [levelId]: best }
      await set(STORAGE_KEY, toRaw(this.stars))
    },
  },
})
