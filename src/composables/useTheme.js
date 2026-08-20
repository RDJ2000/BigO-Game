import { ref } from 'vue'

const STORAGE_KEY = 'bigo-theme'
const THEME_COLOR = { dark: '#0B0D11', light: '#F3F4F7' }

// The inline script in index.html already stamped data-theme onto <html>
// before first paint, so this just mirrors that into reactive state.
const theme = ref(document.documentElement.getAttribute('data-theme') || 'dark')

function apply(t) {
  document.documentElement.setAttribute('data-theme', t)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_COLOR[t])
}

function setTheme(t) {
  theme.value = t
  apply(t)
  localStorage.setItem(STORAGE_KEY, t)
}

function toggle() {
  setTheme(theme.value === 'dark' ? 'light' : 'dark')
}

// Sync the meta tag to whatever the inline script already resolved, since
// that ran before this module was ever imported.
apply(theme.value)

export function useTheme() {
  return { theme, setTheme, toggle }
}
