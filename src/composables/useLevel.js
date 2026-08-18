import Ajv from 'ajv'
import { manifestSchema, levelSchema } from '../lib/levelSchema'
import { MODELS } from '../lib/classify'

const ajv = new Ajv({ allErrors: true })
const validateManifestSchema = ajv.compile(manifestSchema)
const validateLevelSchema = ajv.compile(levelSchema)

const CANONICAL_COMPLEXITIES = new Set(MODELS.map((m) => m.name))

class LevelValidationError extends Error {}

function fail(message) {
  const err = new LevelValidationError(message)
  // eslint-disable-next-line no-console
  console.error('[level validation]', message)
  throw err
}

function checkSemantics(level) {
  const slotIds = new Set(level.slots.map((s) => s.id))

  for (const slot of level.slots) {
    const marker = `{{${slot.id}}}`
    if (!level.skeleton.includes(marker)) {
      fail(`Level ${level.id}: skeleton is missing marker ${marker} for slot "${slot.id}".`)
    }

    const candidateIds = new Set(slot.candidates.map((c) => c.id))
    for (const cid of slot.correct) {
      if (!candidateIds.has(cid)) {
        fail(`Level ${level.id}, slot "${slot.id}": correct references unknown candidate "${cid}".`)
      }
    }
    if (!candidateIds.has(slot.optimal)) {
      fail(`Level ${level.id}, slot "${slot.id}": optimal "${slot.optimal}" is not a candidate.`)
    }
    if (!slot.correct.includes(slot.optimal)) {
      fail(`Level ${level.id}, slot "${slot.id}": optimal "${slot.optimal}" must be in correct.`)
    }
  }

  const markerPattern = /\{\{(\w+)\}\}/g
  let match
  while ((match = markerPattern.exec(level.skeleton))) {
    if (!slotIds.has(match[1])) {
      fail(`Level ${level.id}: skeleton marker {{${match[1]}}} has no matching slot.`)
    }
  }

  if (!CANONICAL_COMPLEXITIES.has(level.par.time)) {
    fail(`Level ${level.id}: par.time "${level.par.time}" is not a canonical complexity.`)
  }
  if (!CANONICAL_COMPLEXITIES.has(level.par.space)) {
    fail(`Level ${level.id}: par.space "${level.par.space}" is not a canonical complexity.`)
  }
}

function validateLevel(level) {
  if (!validateLevelSchema(level)) {
    fail(`Level ${level.id || '?'} failed schema validation: ${ajv.errorsText(validateLevelSchema.errors)}`)
  }
  checkSemantics(level)
  return level
}

let manifestPromise = null
const packCache = new Map()

export async function loadManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch('/levels/manifest.json')
      .then((r) => r.json())
      .then((data) => {
        if (!validateManifestSchema(data)) {
          fail(`manifest.json failed schema validation: ${ajv.errorsText(validateManifestSchema.errors)}`)
        }
        return [...data.packs].sort((a, b) => a.order - b.order)
      })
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
