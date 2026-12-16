// scratch: split the simulated paw's slip (sim frame, world z = end z + integral of sim speed) into
// landing (touching while the clock is in late swing), stance, lift-off (touching in early swing)
import { Vector3 } from '/home/user/glitchcan-minigam/lucidleangoose/node_modules/three/build/three.module.js'
import { createFoxBody, FOX_SOLVE } from '/home/user/glitchcan-minigam/lucidleangoose/src/worlds/fox-body.js'
const [size, simSpeed] = (process.argv[2] || '1:3').split(':').map(Number)
const over = JSON.parse(process.argv[3] || '{}')
const speed = simSpeed * Math.sqrt(size)
const FPS = +(process.env.FPS || 60)
const acc = { land: 0, stance: 0, lift: 0, total: 0, n: 0, early: 0, late: 0, rev: 0 }
for (const seed of [1, 2, 3]) {
  const actor = { position: new Vector3(), velocity: new Vector3(), speed, size, yaw: 0, look: 0 }
  const fb = createFoxBody(actor, { seed, plant: false, solve: { ...FOX_SOLVE, ...over } })
  const L = fb.sim.limbs
  let gz = 0
  const cyc = L.map(() => null), last = L.map((l) => l.phase), ext = L.map(() => ({ y: 0, dir: 0 }))
  for (let f = 0; f < 12 * FPS; f++) {
    actor.position.z += speed / FPS
    fb.step(1 / FPS)
    gz += simSpeed / FPS / Math.sqrt(size)  // the ground's travel in the sim frame (sim speed)
    const D = fb.body.gait.duty, mid = (1 + D) / 2
    L.forEach((l, i) => {
      if ((l.phase - mid + 1) % 1 < (last[i] - mid + 1) % 1 - 0.5) {
        const c = cyc[i]
        if (c && f > 2 * FPS && c.all.length > 1) {
          const ext = (a) => (a.length ? Math.max(...a) - Math.min(...a) : 0)
          acc.total += ext(c.all); acc.land += ext(c.land); acc.stance += ext(c.st); acc.lift += ext(c.lift); acc.n++
          if (c.land.length) acc.early++
        }
        cyc[i] = { all: [], land: [], st: [], lift: [] }
      }
      last[i] = l.phase
      if (f > 2 * FPS && l.phase >= D) {
        const e = ext[i], y = l.end[1]
        if (e.dir >= 0) { if (y > e.y) e.y = y; else if (e.y - y > 0.003) { if (e.dir > 0) acc.rev++; e.dir = -1; e.y = y } }
        else { if (y < e.y) e.y = y; else if (y - e.y > 0.003) { acc.rev++; e.dir = 1; e.y = y } }
      } else ext[i].dir = 0, ext[i].y = l.end[1]
      const gy = (l.radius ?? 0.6) + l.support
      if (l.end[1] - gy > 0.005) return
      const c = (cyc[i] ??= { all: [], land: [], st: [], lift: [] })
      const z = l.end[2] + gz
      c.all.push(z)
      if (l.phase < D) c.st.push(z)
      else if ((l.phase - D) / (1 - D) > 0.5) c.land.push(z)
      else c.lift.push(z)
    })
  }
  const stride = fb.body.gait.stride
  acc.stride = stride
}
const k = (x) => (x / acc.n / acc.stride).toFixed(3)
console.log(process.argv[2], JSON.stringify(over), 'slip', k(acc.total), 'landing', k(acc.land), 'stance', k(acc.stance), 'lift-off', k(acc.lift), 'early landings', (acc.early / acc.n).toFixed(2), 'swing reversals a cycle', (acc.rev / acc.n).toFixed(2))
