import { nextTick, watch, onBeforeUnmount } from 'vue'

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Traps focus within `containerRef` while `isOpen` is true: moves focus in on
 * open, cycles Tab/Shift+Tab between the first and last focusable elements,
 * closes on Escape, and restores focus to whatever was focused before open.
 */
export function useFocusTrap(containerRef, isOpen, onClose) {
  let previouslyFocused = null

  function getFocusable() {
    if (!containerRef.value) return []
    return Array.from(containerRef.value.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      (el) => el.offsetParent !== null
    )
  }

  function handleKeydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key !== 'Tab') return

    const focusable = getFocusable()
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  watch(
    isOpen,
    async (open) => {
      if (open) {
        previouslyFocused = document.activeElement
        document.addEventListener('keydown', handleKeydown)
        await nextTick()
        const focusable = getFocusable()
        ;(focusable[0] || containerRef.value)?.focus()
      } else {
        document.removeEventListener('keydown', handleKeydown)
        if (previouslyFocused && document.contains(previouslyFocused)) {
          previouslyFocused.focus()
        }
        previouslyFocused = null
      }
    },
    { immediate: true }
  )

  onBeforeUnmount(() => {
    document.removeEventListener('keydown', handleKeydown)
    // Covers components a parent conditionally mounts with v-if instead of
    // toggling `isOpen` internally (isOpen just stays true for their whole
    // lifetime) — the watcher's close branch never runs, so restore here too.
    if (previouslyFocused && document.contains(previouslyFocused)) {
      previouslyFocused.focus()
    }
    previouslyFocused = null
  })
}
