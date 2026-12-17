// Repeat the loaded hold with independent settle and reach rates.
// node scripts/ape-balance.mjs > docs/studies/05-figures/ape-balance.json
import { pathToFileURL } from 'node:url'
import { trialBody } from './ape-fit.mjs'
import { postureTrial } from './ape-posture.mjs'
import { highPosture } from '../src/worlds/crumb-ape-hold.js'
import { hull, supportMargin } from '../src/engine/characters/whole-body.js'

const high = [0.27, 0.8, 0.88]
export const other = [
  [0.36, 0.6, 0.74], [0.36, 0.6, 0.91], [0.41, 0.68, 0.95],
  [0.26, 0.77, 0.84], [0.31, 0.75, 0.85], [0.34, 0.8, 0.87],
  [0.3, 0.79, 0.9], [0.29, 0.81, 0.86],
]

export function balanceTrial({ side, hz, settleHz = hz, goal = high, method, trace = false, base = trialBody('roots') }, observe) {
  const [x, y, z] = goal
  const point = [side * x, y, z]
  const posture = { ...highPosture }
  if (method === 'short') posture.back = 0.04
  else if (!['original', 'pressure', 'grounded'].includes(method)) throw Error('Unknown balance trial')
  const mass = 35.5
  let samples = 0, run = 0, longest = 0, missing = 0, low = 0, zero = 0, relief = 0
  let start, minN = Infinity, minTriangle = Infinity, minShare = Infinity
  const force = trace ? [] : undefined
  const grounded = method === 'grounded'
  const result = postureTrial({ hz, side, settleHz, base, point, mass, posture, grounded }, (a, phase, h) => {
    observe?.(a, phase, h)
    const { sim, name, loaded, wb, weight, parcel } = a
    const brace = sim.limb(side > 0 ? 'foreR' : 'foreL')
    start ??= { handZ: brace.end[2], trunkZ: sim.trunk.z }
    samples++
    const n = brace.force[1]
    // Rejected alternative. The previous command has already run. Ease off
    // the next heel shift by up to half as the other hand loses pressure.
    if (method === 'pressure' && samples % (720 / hz) === 0) {
      const deficit = Math.max(0, 1 - n / (0.1 * weight))
      relief += (deficit - relief) * -Math.expm1(-1 / (0.15 * hz))
      posture.back = highPosture.back * (1 - 0.5 * relief)
    }
    // Minima per 1/60 s preserve short dips. The verdict uses every solve.
    if (trace) {
      const bin = Math.floor((samples - 1) / 12)
      force[bin] = Math.min(force[bin] ?? Infinity, Math.round(n * 10) / 10)
    }
    if (phase === 'reach' && loaded(sim.limb(name))) {
      run = 0
      return
    }
    minN = Math.min(minN, n)
    if (loaded(brace)) {
      run = 0
      return
    }
    low++
    if (!brace.contact) missing++
    if (n === 0) zero++
    minShare = Math.min(minShare, wb.state.shares[brace.name] ?? 0)
    run += h
    longest = Math.max(longest, run)
    // Would the centre still lie over the intended triangle? Only the
    // ordinary force-filtered polygon decides whether the trial passes.
    const c = wb.centreOfMass()
    if (parcel.state === 'held') {
      for (const k of [0, 2]) c[k] += (parcel.position[k] - c[k]) * mass / (mass + wb.mass)
    }
    const triangle = sim.limbs.filter(l => l.name !== name).map(l => [l.end[0], l.end[2]])
    minTriangle = Math.min(minTriangle, supportMargin(hull(triangle), [c[0], c[2]]))
  })
  if (samples !== 5040) throw Error('Expected seven seconds at 720 Hz')
  return { method, settleHz, start, samples, low, missing, zero, longest, minN,
    minTriangle: low ? minTriangle : null, minShare: low ? minShare : null,
    ...result, force }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const rows = []
  for (const side of [-1, 1]) for (const hz of [60, 72, 90]) {
    rows.push(balanceTrial({ side, hz, method: 'pressure' }))
    for (const method of ['original', 'short', 'grounded']) {
      for (const settleHz of [60, 72, 90]) {
        rows.push(balanceTrial({ side, hz, method, settleHz, trace: settleHz === hz }))
      }
      for (const goal of other) rows.push(balanceTrial({ side, hz, method, goal }))
    }
  }
  console.log(JSON.stringify({ high, other, rows }, (_, v) => typeof v === 'number' ? +v.toFixed(8) : v))
}
