import { validateLevel, validateManifest } from '../lib/validateLevel'

let manifestPromise = null
const packCache = new Map()

export async function loadManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch('/levels/manifest.json')
      .then((r) => r.json())
      .then(validateManifest)
      .then((data) => [...data.packs].sort((a, b) => a.order - b.order))
  }
  return manifestPromise
}

export async function loadPack(fileName) {
  if (packCache.has(fileName)) return packCache.get(fileName)
  const promise = fetch(`/levels/${fileName}`)
    .then((r) => r.json())
    .then((levels) => {
      const validated = levels.map(validateLevel)
      validated.sort((a, b) => a.order - b.order)
      return validated
    })
  packCache.set(fileName, promise)
  return promise
}

export async function loadAllLevels() {
  const packs = await loadManifest()
  const levelLists = await Promise.all(packs.map((p) => loadPack(p.file)))
  return levelLists.flat()
}

export async function getLevelById(id) {
  const levels = await loadAllLevels()
  return levels.find((l) => l.id === id) || null
}

export function useLevel() {
  return { loadManifest, loadPack, loadAllLevels, getLevelById }
}
