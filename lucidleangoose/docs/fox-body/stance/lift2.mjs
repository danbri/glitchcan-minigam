import { Vector3 } from '/home/user/glitchcan-minigam/lucidleangoose/node_modules/three/build/three.module.js'
import { createFoxBody, FOX_SOLVE } from '/home/user/glitchcan-minigam/lucidleangoose/src/worlds/fox-body.js'
const simSpeed = +(process.argv[2] || 4.5), over = JSON.parse(process.argv[3] || '{}'), li = +(process.argv[4] || 0)
const FPS = 600
const actor = { position: new Vector3(), velocity: new Vector3(), speed: simSpeed, size: 1, yaw: 0, look: 0 }
const fb = createFoxBody(actor, { seed: 1, plant: false, solve: { ...FOX_SOLVE, ...over } })
const l = fb.sim.limbs[li]
let prevSt = false, shown = 0, pz = 0
for (let f = 0; f < 4 * FPS && shown < 1; f++) {
  actor.position.z += simSpeed / FPS
  fb.step(1 / FPS)
  if (f > 2 * FPS && prevSt && !l.stanceOn) {
    shown++
    for (let k = 0; k < 60; k++) {
      actor.position.z += simSpeed / FPS; fb.step(1 / FPS)
      const gy = (l.radius ?? 0.6) + l.support, e = l.end
      if (k % 3 == 0) console.log(`ph ${l.phase.toFixed(3)} c ${l.contact ? 1 : 0} endY ${((e[1] - gy) * 1000).toFixed(1)}mm endZ ${(e[2]*1000).toFixed(0)} | tgtY ${(l.DBG[0]*1000).toFixed(1)} tgtZ ${(l.DBG[1]*1000).toFixed(0)} u ${l.DBG[2].toFixed(2)} dx(trunk) ${(l.DBG[3]*1000).toFixed(0)},${(l.DBG[4]*1000).toFixed(0)} | set ${l.joints.map(j => j.stance.toFixed(2))} ang ${l.joints.map(j => j.angle.toFixed(2))} trunk y ${fb.sim.trunk.y.toFixed(3)} pitch ${fb.sim.trunk.pitch.toFixed(3)}`)
    }
  }
  prevSt = l.stanceOn
}
