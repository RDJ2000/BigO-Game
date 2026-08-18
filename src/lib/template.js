/**
 * Substitutes {{slot_id}} markers with candidate code. Candidate code is
 * authored pre-indented to the marker's column, so this is a plain
 * string replacement — no re-indentation logic.
 */
export function substitute(skeleton, slotValues) {
  let source = skeleton
  for (const [slotId, code] of Object.entries(slotValues)) {
    source = source.split(`{{${slotId}}}`).join(code)
  }
  return source
}
