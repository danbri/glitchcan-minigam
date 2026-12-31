// Replay the shipped controller, with the same solver clock as push.js.
// node scripts/ana-trail-check.mjs sprint 38 1
import { who } from './garments/figure-node.mjs'
const { push } = await import('../src/engine/ana/push.js')
const [drill = 'trail', first = '38', count = '1'] = process.argv.slice(2)
if (!['trail', 'sprint'].includes(drill)) throw Error('Expected trail or sprint')
const sprint = drill === 'sprint'
const cue = sprint ? 700 : 720, fast = sprint ? 700 : 960, brake = sprint ? 1000 : 2160
const finish = sprint ? 1600 : 2640
const dt = Math.sqrt(who.len) / 240
for (let seed = +first; seed < +first + Number(count); seed++) {
  const t = await push(who, { walk: true, drill, seed })
  let start = t.trail.distance, walk = 0, at = 0, speed = 0, tilt = 0, stop = 0, fall = false
  for (let tick = 4; tick <= finish; tick += 4) {
    t.advance(4 * dt)
    if (!t.links.every(Number.isFinite)) throw Error('Nonfinite simulation')
    const r = t.trail
    if (tick === cue) walk = (r.distance - start) / (cue * dt)
    if (tick === fast) at = r.distance
    if (tick === brake) speed = (r.distance - at) / ((brake - fast) * dt)
    tilt = Math.max(tilt, r.tilt)
    if (tick > finish - 120) stop = Math.max(stop, Math.abs(r.speed))
    if (t.fallen) { fall = true; break }
  }
  const { flights, walkSteps, fasterSteps } = t.trail
  console.log(JSON.stringify({ seed, fall, walk, speed, tilt, stop, walkSteps, fasterSteps, flights }))
}
