// node scripts/carriers/measure-fit.mjs > docs/studies/05-figures/arm-clearance.json
import { readFileSync } from 'node:fs'
import { measureFreeClearance } from './free-clearance.mjs'

const cast = JSON.parse(readFileSync(new URL('../../docs/studies/05-figures/walk/cast.json', import.meta.url)))
const rows = []
let regionOrder
function summary({ regions }) {
  return regions.map(r => [
    r.vertices,
    r.minLateralMm == null ? null : +r.minLateralMm.toFixed(3),
    r.framesWithOverlap,
    r.frame,
  ])
}

for (const speed of [.9, 1.15, 1.4]) for (const shape of cast) {
  const options = { speed, compliance: 1.65, frameStride: 1, vertexStride: 1 }
  const before = measureFreeClearance({ ...shape, swingFit: null }, options)
  const after = shape.swingFit ? measureFreeClearance(shape, options) : before
  regionOrder ??= before.regions.map(r => r.side + ' ' + r.part)
  rows.push({ id: shape.name, speed, triangles: after.torsoTriangles, original: summary(before), fitted: summary(after) })
}
console.log(JSON.stringify({
  units: 'Metres per second and millimetres. One four-second walk per condition, 288 frames at 72 Hz. Soft tissue, compliance 1.65.',
  regionOrder,
  columns: ['arm vertices per frame', 'minimum signed lateral clearance in mm', 'frames below -0.05 mm', 'frame of minimum, starting at zero'],
  rows,
}, null, 2))
