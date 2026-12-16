// Hold the high weight on each body through approach, transfer and release.
// node scripts/ape-fit-hold.mjs > docs/studies/05-figures/ape-fit-hold.json
import { trialBody } from './ape-fit.mjs'
import { postureTrial } from './ape-posture.mjs'
import { highPosture } from '../src/worlds/crumb-ape-hold.js'

const rows = []
for (const mode of ['current', 'roots']) for (const pose of ['neutral', 'adjusted']) {
  for (const side of [-1, 1]) for (const hz of [60, 72, 90]) {
    const point = [side * 0.27, 0.8, 0.88]
    const row = postureTrial({ base: trialBody(mode), point, side, hz, mass: 35.5,
      posture: pose === 'neutral' ? null : highPosture })
    rows.push({ mode, pose, ...row })
  }
}
console.log(JSON.stringify(rows, (_, v) => typeof v === 'number' ? +v.toFixed(8) : v, 2))
