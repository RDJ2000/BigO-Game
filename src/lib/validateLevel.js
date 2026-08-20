import Ajv from 'ajv'
import { manifestSchema, levelSchema } from './levelSchema'
import { MODELS } from './classify'

const ajv = new Ajv({ allErrors: true })
const validateManifestSchema = ajv.compile(manifestSchema)
const validateLevelSchema = ajv.compile(levelSchema)

const CANONICAL_COMPLEXITIES = new Set(MODELS.map((m) => m.name))

export class LevelValidationError extends Error {}

function fail(message) {
  const err = new LevelValidationError(message)
  // eslint-disable-next-line no-console
  console.error('[level validation]', message)
  throw err
}

export function checkSemantics(level) {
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

export function validateLevel(level) {
  if (!validateLevelSchema(level)) {
    fail(`Level ${level.id || '?'} failed schema validation: ${ajv.errorsText(validateLevelSchema.errors)}`)
  }
  checkSemantics(level)
  return level
}

export function validateManifest(data) {
  if (!validateManifestSchema(data)) {
    fail(`manifest.json failed schema validation: ${ajv.errorsText(validateManifestSchema.errors)}`)
  }
  return data
}
