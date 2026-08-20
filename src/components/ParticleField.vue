<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref(null)
let ctx = null
let particles = []
let rafId = null
let width = 0
let height = 0

const DENSITY = 14000 // one particle per this many px^2, capped below

// Particles store a color *index*, not a literal color, so a theme toggle
// updates them on the next frame without needing to recreate the field.
let colors = ['#4DA3FF', '#8B929F']

function refreshColors() {
  const style = getComputedStyle(document.documentElement)
  const accent = style.getPropertyValue('--color-accent').trim()
  const dim = style.getPropertyValue('--color-text-dim').trim()
  colors = [accent || '#4DA3FF', dim || '#8B929F']
}

function makeParticle() {
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.15,
    vy: (Math.random() - 0.5) * 0.15,
    r: Math.random() * 1.4 + 0.6,
    colorIndex: Math.random() < 0.75 ? 0 : 1,
    alpha: Math.random() * 0.35 + 0.15,
  }
}

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = canvas.clientWidth
  height = canvas.clientHeight
  canvas.width = width * dpr
  canvas.height = height * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const count = Math.min(70, Math.max(24, Math.floor((width * height) / DENSITY)))
  particles = Array.from({ length: count }, makeParticle)
}

function step() {
  ctx.clearRect(0, 0, width, height)
  for (const p of particles) {
    p.x += p.vx
    p.y += p.vy
    if (p.x < -5) p.x = width + 5
    if (p.x > width + 5) p.x = -5
    if (p.y < -5) p.y = height + 5
    if (p.y > height + 5) p.y = -5

    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fillStyle = colors[p.colorIndex]
    ctx.globalAlpha = p.alpha
    ctx.fill()
  }
  ctx.globalAlpha = 1
  rafId = requestAnimationFrame(step)
}

let resizeObserver = null
let themeObserver = null

onMounted(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) return

  const canvas = canvasRef.value
  ctx = canvas.getContext('2d')
  refreshColors()
  resize()
  step()

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)

  themeObserver = new MutationObserver(refreshColors)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  if (resizeObserver) resizeObserver.disconnect()
  if (themeObserver) themeObserver.disconnect()
})
</script>

<template>
  <canvas ref="canvasRef" class="pointer-events-none fixed inset-0 -z-10 h-full w-full" aria-hidden="true" />
</template>
