// A reach in free mode. The controller can change the drive, never hand position.
// node scripts/ape-reach.mjs > docs/studies/05-figures/ape-reach.json
import { supportMargin, hull } from '../src/engine/characters/whole-body.js'
import { createApeReach } from '../src/worlds/crumb-ape-reach.js'

// Keep the ground contact solve. Compare which controller sets the joint
// targets on supporting limbs. A third arm adjusts for residual task error.
export function reachTrial({ hz, mode, point, side, base, inclusive, pace = 0.44, lean, releaseLean, limit }) {
  const reach = createApeReach({ hz, mode, side, point, base, inclusive, lean, releaseLean, limit })
  const { sim, wb, name, pad, weight: W } = reach
  wb.goals.reach[name].time = pace
  const support = observeSupport(reach)
  let firstLift = null, minMargin = Infinity, lateMargin = Infinity, unsupported = 0, bad = 0, minY = Infinity
  let endGap = 0, maxGap = 0, sumGap = 0, count = 0, share = 0
  const trace = []
  for (let i = 1; i <= 3 * hz; i++) {
    reach.tick()
    const t = i / hz
    const loaded = sim.limbs.filter(reach.loaded)
    const isFree = !loaded.some(l => l.name === name)
    if (isFree && firstLift == null) firstLift = t
    const c = wb.centreOfMass()
    const poly = hull(loaded.map(l => [l.end[0], l.end[2]]))
    const margin = supportMargin(poly, [c[0], c[2]])
    if (!loaded.length) unsupported++
    else if (isFree) minMargin = Math.min(minMargin, margin)
    minY = Math.min(minY, sim.trunk.y)
    endGap = reach.error()
    if (t > 2.5) {
      maxGap = Math.max(maxGap, endGap)
      sumGap += endGap
      if (loaded.length < 3 || !isFree) bad++
      if (loaded.length) lateMargin = Math.min(lateMargin, margin)
      share += sim.limb(side > 0 ? 'foreR' : 'foreL').force[1] / W
      count++
    }
    if (i % hz === 0) trace.push({ t, pad: pad.slice(), loaded: loaded.map(l => l.name), margin })
  }
  return { hz, mode, name, point, firstLift, minY, minMargin, lateMargin, unsupported, bad, endGap, maxGap, support,
    meanGap: sumGap / count, oppositeHandBW: share / count, trace }
}

// The command can span 8–12 solves. Inspect each reaction at the pose that
// produced it. This observer only runs on the bench, never in the viewer.
function observeSupport({ sim, wb, loaded, name, weight }) {
  const s = { mass: wb.mass, steps: 0, lostMs: 0, longestMs: 0, lateLostMs: 0,
    peakBW: 0, impulseNs: 0, lateImpulseNs: 0, minMargin: null, firstLoss: null }
  let run = 0, elapsed = 0
  sim.solve.onContactStep = h => {
    s.steps++
    elapsed += h
    let total = 0
    for (const l of sim.limbs) total += l.force[1]
    s.peakBW = Math.max(s.peakBW, total / weight)
    s.impulseNs += total * h
    const late = elapsed > 2.5 + 1e-9
    if (late) s.lateImpulseNs += total * h
    const limbs = sim.limbs.filter(loaded)
    const free = !limbs.some(l => l.name === name)
    let lost = !free && late
    if (free) {
      const c = wb.centreOfMass()
      const margin = supportMargin(hull(limbs.map(l => [l.end[0], l.end[2]])), [c[0], c[2]])
      if (Number.isFinite(margin)) s.minMargin = Math.min(s.minMargin ?? Infinity, margin)
      lost = !(margin > 0)
    }
    if (lost) {
      s.firstLoss ??= { time: elapsed, loaded: limbs.map(l => l.name) }
      run += 1000 * h
      s.lostMs += 1000 * h
      s.longestMs = Math.max(run, s.longestMs)
      if (late) s.lateLostMs += 1000 * h
    } else run = 0
  }
  return s
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const rows = []
  for (const hz of [60, 72, 90]) for (const side of [-1, 1]) {
    for (const point of [[side * 0.36, 0.6, 0.8], [side * 0.44, 0.35, 0.69], [side * 0.29, 0.82, 0.94]]) {
      for (const mode of ['stance', 'whole', 'feedback']) rows.push(reachTrial({ hz, mode, point, side }))
    }
  }
  console.log(JSON.stringify(rows, (_, v) => typeof v === 'number' ? +v.toFixed(5) : v, 2))
}
