import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const svg = readFileSync(new URL('./icon-source.svg', import.meta.url))

const targets = [
  { file: '../public/icons/icon-192.png', size: 192 },
  { file: '../public/icons/icon-512.png', size: 512 },
  { file: '../public/icons/maskable-512.png', size: 512, maskable: true },
  { file: '../public/apple-touch-icon.png', size: 180 },
]

for (const t of targets) {
  const out = fileURLToPath(new URL(t.file, import.meta.url))
  let pipeline = sharp(svg, { density: 384 }).resize(t.size, t.size)

  if (t.maskable) {
    // Maskable icons need safe-zone padding (~20%) since OS masks can crop to a circle.
    const inner = Math.round(t.size * 0.7)
    pipeline = sharp(svg, { density: 384 })
      .resize(inner, inner)
      .extend({
        top: Math.round((t.size - inner) / 2),
        bottom: Math.round((t.size - inner) / 2),
        left: Math.round((t.size - inner) / 2),
        right: Math.round((t.size - inner) / 2),
        background: '#0F1115',
      })
  }

  await pipeline.png().toFile(out)
  console.log('wrote', t.file)
}
