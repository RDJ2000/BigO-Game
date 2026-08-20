import { ref } from 'vue'

const STORAGE_KEY = 'bigo-glass'

const glass = ref(document.documentElement.getAttribute('data-style') === 'glass')

function apply(on) {
  if (on) document.documentElement.setAttribute('data-style', 'glass')
  else document.documentElement.removeAttribute('data-style')
}

function setGlass(on) {
  glass.value = on
  apply(on)
  localStorage.setItem(STORAGE_KEY, on ? 'glass' : 'flat')
}

function toggle() {
  setGlass(!glass.value)
}

export function useGlass() {
  return { glass, setGlass, toggle }
}
