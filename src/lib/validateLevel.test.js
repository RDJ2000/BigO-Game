import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { validateLevel, validateManifest, LevelValidationError } from './validateLevel'

const levelsDir = fileURLToPath(new URL('../../public/levels', import.meta.url))

function readJson(name) {
  return JSON.parse(readFileSync(`${levelsDir}/${name}`, 'utf8'))
}

describe('real level content', () => {
  const manifest = readJson('manifest.json')

  it('manifest.json matches the schema', () => {
    expect(() => validateManifest(manifest)).not.toThrow()
  })

  it('every pack file referenced by the manifest exists', () => {
    const files = readdirSync(levelsDir)
    for (const pack of manifest.packs) {
      expect(files).toContain(pack.file)
    }
  })

  for (const pack of manifest.packs) {
    describe(`pack: ${pack.id}`, () => {
      const levels = readJson(pack.file)

      it('is a non-empty array', () => {
        expect(Array.isArray(levels)).toBe(true)
        expect(levels.length).toBeGreaterThan(0)
      })

      it.each(levels.map((l) => [l.id, l]))('%s validates against schema and semantics', (_id, level) => {
        expect(() => validateLevel(level)).not.toThrow()
      })

      it.each(levels.map((l) => [l.id, l]))('%s declares pack "%s" matching the manifest entry', (_id, level) => {
        expect(level.pack).toBe(pack.id)
      })
    })
  }

  it('every level id across all packs is unique', () => {
    const ids = manifest.packs.flatMap((p) => readJson(p.file).map((l) => l.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('rejects a level with a marker that has no matching slot', () => {
    const bad = {
      ...readJson(manifest.packs[0].file)[0],
      skeleton: 'def solve():\n    {{ghost}}',
    }
    expect(() => validateLevel(bad)).toThrow(LevelValidationError)
  })

  it('rejects a level whose optimal candidate is not listed as correct', () => {
    const base = readJson(manifest.packs[0].file)[0]
    const bad = {
      ...base,
      slots: base.slots.map((s, i) =>
        i === 0 ? { ...s, correct: [s.candidates[1]?.id ?? s.candidates[0].id] } : s
      ),
    }
    // Only meaningful if the first slot actually has >1 candidate to break.
    if (base.slots[0].candidates.length > 1) {
      expect(() => validateLevel(bad)).toThrow(LevelValidationError)
    }
  })
})
