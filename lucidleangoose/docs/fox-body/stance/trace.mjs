import { Vector3 } from '/home/user/glitchcan-minigam/lucidleangoose/node_modules/three/build/three.module.js'
import { createFoxBody, FOX_SOLVE } from '/home/user/glitchcan-minigam/lucidleangoose/src/worlds/fox-body.js'
const [size, simSpeed] = (process.argv[2] || '1:3').split(':').map(Number)
const over = JSON.parse(process.argv[3] || '{}')
const li = +(process.argv[4] || 0)
const speed = simSpeed * Math.sqrt(size)
const actor = { position: new Vector3(), velocity: new Vector3(), speed, size, yaw: 0, look: 0 }
const fb = createFoxBody(actor, { seed: 1, plant: false, solve: { ...FOX_SOLVE, ...over } })
const sim = fb.sim, l = sim.limbs[li]
// wrap sim.step to sample every substep? sample each frame
let prevZ = null
for (let f = 0; f < 4 * 60; f++) {
  actor.position.z += speed / 60
  fb.step(1 / 60)
  if (f < 180) continue
  const e = l.end, gy = (l.radius ?? 0.6) + l.support
  const vz = prevZ == null ? 0 : (e[2] - prevZ) * 60 + speed / Math.sqrt(size)
  prevZ = e[2]
  console.log(f, 'ph', l.phase.toFixed(3), 'c', l.contact ? 1 : 0, 'st', l.stanceOn ? 1 : 0, 'y', ((e[1] - gy) * 1000).toFixed(1), 'mm vzRelGround', vz.toFixed(2), 'share', l.share.toFixed(2), 'lam', l.lam ? l.lam.map(x => x.toFixed(2)).join(',') : '', 'trunkY', sim.trunk.y.toFixed(3))
}
