// Extra muscle effort for a supporting limb. The previous contact solve
// reports the normal in N. The next motor command asks for the shortfall.
// A single pad on level ground. A rolling sole needs its own point selection.
import { createSegmentLoad } from './segment-load.js'

export function createPadPress(sim, limb, targetN) {
  const arm = sim.limb(limb)
  if (!arm?.segments.length || arm.sole?.length > 1) throw RangeError('Expected a single support pad')
  if (!(Number.isFinite(targetN) && targetN >= 0)) throw RangeError('Invalid pad force')
  const segment = arm.segments.length - 1
  const sole = arm.sole?.[0]
  // solePoint in anatomy.js measures from the final joint. In segment
  // coordinates +Y points back toward the joint and +Z points forward.
  const site = sole ? { limb, segment, t: 0, offset: [
    0, -sole.length * Math.cos(sole.offset), sole.length * Math.sin(sole.offset)
  ] } : { limb, segment }
  const point = createSegmentLoad(sim, site)
  const extra = {}
  const press = { limb, targetN, requestN: 0, addTo }
  function addTo(effort) {
    const measured = arm.contact ? Math.max(0, arm.force[1]) : 0
    press.requestN = Math.max(0, targetN - measured)
    if (!press.requestN) return
    // counterWeight normally lifts. Reverse its sign to press down.
    // This point never enters solve.loads. Only the muscles can respond.
    point.counterWeight(-press.requestN, extra)
    for (const key in extra) effort[key] = (effort[key] ?? 0) + extra[key]
  }
  return press
}
