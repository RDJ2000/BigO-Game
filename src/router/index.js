import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import LevelSelectView from '../views/LevelSelectView.vue'
import LevelView from '../views/LevelView.vue'
import { loadAllLevels } from '../composables/useLevel'
import { useProgressStore } from '../stores/progress'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/levels', name: 'levels', component: LevelSelectView },
    { path: '/level/:id', name: 'level', component: LevelView, props: true },
  ],
})

// Deep-linking to a level is still allowed to reach LevelView's own
// "not found" state for a bad id — this guard only enforces the
// progression lock, redirecting back to the level's category if the
// player hasn't actually earned their way there yet.
router.beforeEach(async (to) => {
  if (to.name !== 'level') return true

  try {
    const progress = useProgressStore()
    await progress.load()
    const levels = await loadAllLevels()
    const level = levels.find((l) => l.id === to.params.id)
    if (!level) return true

    const categoryLevels = levels.filter((l) => l.family === level.family)
    if (progress.isUnlocked(level, categoryLevels)) return true

    return { path: '/levels', hash: `#${level.family}` }
  } catch {
    return true
  }
})

export default router
