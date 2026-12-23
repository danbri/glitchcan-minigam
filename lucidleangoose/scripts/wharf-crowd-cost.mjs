import { PerspectiveCamera } from 'three'
import { wharfDetail } from '../src/worlds/wharf-detail.js'
import { stepSurface } from '../src/engine/step-surface.js'
import { readFileSync } from 'node:fs'
import { moglobStatics } from '../src/worlds/moglob-contact.js'
import { patrolRoute } from '../src/worlds/patrol-route.js'
import { loopOf, loopPlaces, loopRouteOf, streetTier } from '../src/worlds/street-crowd.js'
import { createCharacters } from '../src/engine/characters/system.js'
import { createBodies } from '../src/engine/characters/body.js'
// CPU-only. From lucidleangoose run node scripts/wharf-crowd-cost.mjs [--camera] [--compact]
// Same no-cull control as crowds-cpu.mjs. The optional camera uses the normal frustum test.
// London data © OpenStreetMap contributors. See public/london/credits.txt.
const map = JSON.parse(readFileSync('./public/london/map.json')),
  surf = stepSurface()
const group = wharfDetail(map, false, null, surf)
const field = moglobStatics({
  londonMap: { data: map, context: JSON.parse(readFileSync('./public/london/context.json')) },
  scene: group,
  scale: 1,
})
const loop = loopOf(
  patrolRoute
    .getSpacedPoints(240)
    .slice(0, -1)
    .map((p) => [10 * p.x, 10 * p.z]),
)
const eye = [142, 5.7, 171],
  places = loopPlaces(loop, { seed: 37 }),
  route = loopRouteOf(loop)
// Hold desktop population rules fixed. Change only the live field tier.
const compact = process.argv.includes('--compact')
const camera = process.argv.includes('--camera')
if (camera) {
  const cam = new PerspectiveCamera(45, 16 / 9, 0.1, 1500)
  cam.position.fromArray(eye)
  cam.lookAt(eye[0] + 7.2, eye[1], eye[2] - 43.1)
  globalThis.player = { camera: cam }
}
for (const count of [500, 1000, 2000]) {
  const sim = createCharacters({
    count,
    places,
    route,
    seed: 37,
    statics: field,
    groundAt: (x, z) => surf.heightAt(x, z, 0, 3.95),
    startHour: 13,
    hoursPerSecond: 1 / 60,
    lod: streetTier('desktop').lod,
  })
  const bodies = createBodies(sim, { tier: compact ? 'quest' : 'desktop' }),
    ms = [],
    mind = [],
    pose = []
  let c
  for (let f = 0; f < 720; f++) {
    const a = performance.now()
    sim.update(1 / 72, { eye })
    const b = performance.now()
    c = bodies.update()
    const t = performance.now()
    if (f >= 144) {
      ms.push(t - a)
      mind.push(b - a)
      pose.push(t - b)
    }
  }
  const q = (a) => {
    a.sort((a, b) => a - b)
    return [0.5, 0.95].map((p) => +a[Math.floor(p * a.length)].toFixed(3))
  }
  const r = sim.stats
  console.log(
    JSON.stringify({
      camera,
      compact,
      count,
      total: q(ms),
      simulation: q(mind),
      bodies: q(pose),
      bands: [r.near, r.mid, r.far, r.dot, r.hidden, r.indoors],
      submitted: c.people,
      live: [c.near, c.mid],
      caps: bodies.slots,
      draws: c.draws,
    }),
  )
  bodies.dispose()
  sim.dispose()
}
