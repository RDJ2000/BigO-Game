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

    // `levelGroup` is whatever chain this level gates against — typically all
    // levels in the same category, in order. The first level of any group is
    // always open; each later one needs the previous to have any star.
    isUnlocked: (state) => (level, levelGroup) => {
      const index = levelGroup.findIndex((l) => l.id === level.id)
      if (index <= 0) return true
      const prev = levelGroup[index - 1]
      return (state.stars[prev.id] ?? 0) > 0
    },

    totalStars: (state) => Object.values(state.stars).reduce((a, b) => a + b, 0),

    starsForLevels: (state) => (levels) =>
      levels.reduce((sum, l) => sum + (state.stars[l.id] ?? 0), 0),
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
