// Bind the same ground check as a human to a gull's landing pose. Gull +Z
// is forward and +X left. Locations here refer to the centre of the pair
// of feet under the bird, with the proposed sole plane at landing.y.
import { bipedFooting } from '../engine/biped-footing.js'
import { gullPerchHeight } from './gull-pose.js'

/** Use the folded standing field, including both mirrored instances.
 * A flight pose or an incompatible edit cannot silently drop a toe. */
export function gullPerch(standing) {
  const feet = [[], []]
  for (const group of standing.groups) {
    for (const shape of group.shapes) {
      if (shape.layerId !== '/Feet/Palm' || shape.type !== 'taper') continue
      const { a, b, size } = shape
      if (!(Math.abs(gullPerchHeight + b.y - size.z) <= 0.001)) throw Error('Expected standing toes')
      feet[a.x < 0 ? 0 : 1].push([b.z, -b.x])
    }
  }
  if (!feet.every((foot) => foot.length === 3)) throw Error('Expected three toes per gull foot')
  const supported = bipedFooting(feet)
  return (sample, landing) => supported(sample, { ...landing, leg: 0 }) && supported(sample, { ...landing, leg: 1 })
}
