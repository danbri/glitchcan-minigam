// Six-seed fox stance measure (simulated paws): mean slip, touchdowns, swing ringing. Run from lucidleangoose/:
//   SEEDS=1,2,3,4,5,6 SECS=12 node docs/fox-body/stance/evalone.mjs '{}'   (JSON argument: FOX_SOLVE overrides)
// Record and method: docs/fox-body-20261216.md section 10; skill whole-body, "The gait clock and the swing".
import { stanceSlip } from '../../../scripts/fox-slip.mjs'
import { FOX_SOLVE, createFoxBody } from '../../../src/worlds/fox-body.js'
import { Vector3 } from 'three'
const over = JSON.parse(process.argv[2]); for (const k of Object.keys(over)) if (over[k] === null) over[k] = undefined
const FPS = +(process.env.FPS || 120)
const cases = process.env.CASES ? JSON.parse(process.env.CASES) : [[1, 0.5, 0], [1, 1.2, 0], [1, 3, 0], [1, 4.5, 0], [4, 1, 0], [4, 2.4, 0], [4, 6, 0], [4, 9, 0], [1, 0.5, 0.8], [4, 1, 0.8]]
const rows = []
for (const [size, simSpeed, turn] of cases) {
  let s = 0, t = 0, n = 0, worst = 0
  for (const seed of (process.env.SEEDS || '1,2,3').split(',').map(Number)) {
    const r = stanceSlip({ size, simSpeed, seconds: +(process.env.SECS || 8), seed, turn, dt: 1 / FPS, opts: { plant: false, solve: { ...FOX_SOLVE, ...over } } })
    s += r.slip; t += r.touchdowns; n++; worst = Math.max(worst, r.slip)
  }
  rows.push({ c: `${size}/${simSpeed}${turn ? 't' : ''}`, slip: +(s / n).toFixed(3), td: +(t / n).toFixed(2), worst: +worst.toFixed(3) })
}
// swing ringing: reversals of the end height (3 mm hysteresis) per limb cycle, sim size 1
function ringing(simSpeed) {
  const actor = { position: new Vector3(), velocity: new Vector3(), speed: simSpeed, size: 1, yaw: 0, look: 0 }
  const fb = createFoxBody(actor, { seed: 1, plant: false, solve: { ...FOX_SOLVE, ...over } })
  const L = fb.sim.limbs, ext = L.map(() => ({ y: 0, dir: 0 }))
  let rev = 0, cyc = 0
  const last = L.map((l) => l.phase)
  for (let f = 0; f < 8 * 240; f++) {
    actor.position.z += simSpeed / 240
    fb.step(1 / 240)
    const D = fb.body.gait.duty
    L.forEach((l, i) => {
      if (f > 480 && l.phase < last[i] - 0.5) cyc++
      last[i] = l.phase
      const e = ext[i], y = l.end[1]
      if (f > 480 && l.phase >= D) {
        if (e.dir >= 0) { if (y > e.y) e.y = y; else if (e.y - y > 0.003) { if (e.dir > 0) rev++; e.dir = -1; e.y = y } }
        else { if (y < e.y) e.y = y; else if (y - e.y > 0.003) { rev++; e.dir = 1; e.y = y } }
      } else (e.dir = 0), (e.y = y)
    })
  }
  return rev / Math.max(1, cyc)
}
const ring = [0.5, 1.2, 4.5].map(ringing)
const score = 0.01 * ring.reduce((a, b) => a + b, 0) + rows.reduce((a, r) => a + r.slip + 0.05 * (r.td - 1) + 0.3 * Math.max(0, r.worst - 0.2), 0) / rows.length
console.log(JSON.stringify({ over, score: +score.toFixed(4), ring: ring.map((x) => +x.toFixed(2)), rows }))
