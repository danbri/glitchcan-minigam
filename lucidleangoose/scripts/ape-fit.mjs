// Controlled geometry experiments only. Run from lucidleangoose.
// node scripts/ape-fit.mjs > docs/studies/05-figures/ape-fit.json
import { pathToFileURL } from 'node:url'
import { apePace, streetApeBody } from '../src/worlds/crumb-ape-body.js'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { observeSteps } from './observe-steps.mjs'
import { limbIndex } from './ape-bones.mjs'
import { reachTrial } from './ape-reach.mjs'

const reference = 116
export function trialBody(mode) {
  const body = streetApeBody()
  if (mode === 'current') return body
  if (!['arms', 'share', 'roots'].includes(mode)) throw Error('Unknown fit')
  const { upper, forearm, thigh, shin } = limbIndex(body)
  const arm = upper + forearm,
    leg = thigh + shin
  // Hold the sum of the two chains constant in the two shared trials.
  const newLeg = mode === 'arms' ? leg : (arm + leg) / (1 + reference / 100)
  const newArm = (newLeg * reference) / 100
  for (const limb of body.limbs) {
    const before = limb.fore ? arm : leg,
      after = limb.fore ? newArm : newLeg
    for (const segment of limb.segments.slice(0, 2)) segment.length *= after / before
    // Preserve the lowest point each straight chain could reach. A bent
    // knee means this alone gives no guarantee of contact under gravity.
    if (mode === 'roots') limb.attach[1] += after - before
  }
  return body
}

export function fitTrial(mode, speed = 0, hz = 72) {
  const body = trialBody(mode)
  const sim = createCrumbleC({ body, settle: 3 })
  if (speed) {
    apePace(body.gait, speed)
    for (let i = 0; i < 3 * hz; i++) sim.step(1 / hz, { speed })
  }
  let samples = 0,
    handsLoaded = 0,
    bothHands = 0,
    total = 0,
    hands = 0,
    peak = 0,
    minY = Infinity
  observeSteps(sim, () => {
    let force = 0,
      front = 0,
      count = 0
    for (const limb of sim.limbs)
      if (limb.contact && limb.force[1] > 0) {
        force += limb.force[1]
        if (limb.fore) {
          front += limb.force[1]
          count++
        }
      }
    total += force
    hands += front
    peak = Math.max(peak, force)
    minY = Math.min(minY, sim.trunk.y)
    if (count) handsLoaded++
    if (count === 2) bothHands++
    samples++
  })
  const seconds = speed ? 4 : 1
  for (let i = 0; i < hz * seconds; i++) sim.step(1 / hz, { speed })
  const weight = body.trunk.mass * 9.81
  if (samples !== 720 * seconds || !Number.isFinite(total) || !(total > 0)) throw Error('Invalid support trial')
  return {
    mode,
    speed,
    hz,
    samples,
    handsLoaded,
    bothHands,
    meanHandN: hands / samples,
    handShare: hands / total,
    meanBW: total / samples / weight,
    peakBW: peak / weight,
    minY,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const modes = ['current', 'arms', 'share', 'roots']
  const geometry = modes.map((mode) => {
    const body = trialBody(mode)
    return {
      mode,
      ...limbIndex(body),
      shoulderY: body.limbs.find((l) => l.fore).attach[1],
      hipY: body.limbs.find((l) => !l.fore).attach[1],
    }
  })
  const support = [],
    reaches = []
  for (const hz of [60, 72, 90]) {
    for (const mode of modes) support.push(fitTrial(mode, 0, hz))
    for (const speed of [1, 1.5, 2, 2.4, 3.1]) {
      for (const mode of ['current', 'roots']) support.push(fitTrial(mode, speed, hz))
    }
    for (const side of [-1, 1])
      for (const mode of ['current', 'roots']) {
        for (const point of [
          [side * 0.36, 0.6, 0.8],
          [side * 0.44, 0.35, 0.69],
          [side * 0.29, 0.82, 0.94],
        ]) {
          const { support, maxGap, lateMargin, bad } = reachTrial({
            hz,
            mode: 'feedback',
            side,
            point,
            base: trialBody(mode),
          })
          reaches.push({
            mode,
            hz,
            point,
            lostMs: support.lostMs,
            lateLostMs: support.lateLostMs,
            peakBW: support.peakBW,
            maxGap,
            lateMargin,
            bad,
          })
        }
      }
  }
  console.log(JSON.stringify({ geometry, support, reaches }, (_, v) => (typeof v === 'number' ? +v.toFixed(6) : v), 2))
}
