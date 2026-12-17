// node scripts/ape-posture.mjs > docs/studies/05-figures/ape-posture.json
import { holdTrial } from './ape-hold.mjs'
import { highPosture } from '../src/worlds/crumb-ape-hold.js'
import { hull, supportMargin } from '../src/engine/characters/whole-body.js'

// Include the approach and the first second after opening. During the
// hold, holdTrial already inspects the combined body and parcel centre.
export function postureTrial(options, observe, stance) {
  const phases = {}
  for (const name of ['reach', 'release']) phases[name] = { steps: 0, free: 0, bad: 0, minMargin: Infinity }
  let transfer
  const r = holdTrial(options, (ape, phase, h) => {
    observe?.(ape, phase, h)
    const { sim, wb, name, loaded } = ape
    if (phase === 'loaded') {
      // The observer runs before integration. The first loaded step
      // samples the pose at transfer, exactly three seconds in.
      transfer ??= { x: sim.trunk.x, z: sim.trunk.z, pitch: sim.trunk.pitch }
      return
    }
    const part = phases[phase]
    part.steps++
    const planted = sim.limbs.filter(loaded)
    if (planted.some(l => l.name === name)) {
      if (phase === 'release' || part.steps > 2.5 * 720) part.bad++
      return
    }
    part.free++
    const c = wb.centreOfMass()
    const margin = supportMargin(hull(planted.map(l => [l.end[0], l.end[2]])), [c[0], c[2]])
    if (Number.isFinite(margin)) part.minMargin = Math.min(part.minMargin, margin)
    if (planted.length !== 3 || !(margin > 0)) part.bad++
  }, stance)
  const { side, hz, point, mass, held, bad, limited, peakPad, latePad, initialPad, peak, minMargin, effort, releaseError, landingTime } = r
  const support = !bad && !phases.reach.bad && !phases.release.bad && phases.reach.free > 0
  const pass = support && held && !limited && initialPad <= 0.025 && peakPad <= 0.025 &&
    releaseError !== null && releaseError < 1e-8 && landingTime !== null
  return { side, hz, point, mass, transfer, phases, held, bad, limited, peakPad, latePad, initialPad,
    peak, minMargin, effort, releaseError, landingTime, pass }
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const postures = {
    neutral: null,
    back: { ...highPosture, back: 0.08, pitch: 0 },
    lower: highPosture,
    earlier: { ...highPosture, start: 1.2, duration: 1.25 },
  }
  const rows = []
  for (const [x, y, z] of [
    [0.27, 0.8, 0.88], [0.36, 0.6, 0.74], [0.36, 0.6, 0.91], [0.41, 0.68, 0.95],
    [0.26, 0.77, 0.84], [0.31, 0.75, 0.85], [0.34, 0.8, 0.87],
    // Kept out of the tuning sweep.
    [0.3, 0.79, 0.9], [0.29, 0.81, 0.86],
  ]) {
    const high = x === 0.27
    for (const series of high ? Object.keys(postures) : ['neutral', 'lower']) {
      for (const side of [-1, 1]) for (const hz of [60, 72, 90]) {
        const row = postureTrial({ side, point: [side * x, y, z], hz, mass: 35.5, posture: postures[series] })
        rows.push({ series, ...row })
      }
    }
  }
  console.log(JSON.stringify({ postures, rows }, (_, v) => typeof v === 'number' ? +v.toFixed(8) : v, 2))
}
