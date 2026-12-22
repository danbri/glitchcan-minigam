// Current capability check. Run with node scripts/claudio-travel.mjs.
// The visibility oracle and the stationary floor are test inputs only.
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { deck, waterfront, wildlife } from '../docs/studies/titan-atlas/wharf-layout.js'
import { createClaudioBody } from '../src/worlds/claudio-body.js'
import { pierDog } from '../src/worlds/claudio.js'

// Use both rendered eyes and the actual timber triangles. Omit the city map,
// water and moving boat. Exclude surfaces beyond the cue and backface-test
// neither side so a change to mesh winding cannot affect this measurement.
const { points, indices } = waterfront({ land: [], parks: [], roads: [] })
const timber = []
for (let i = 0; i < indices.length; i += 3) {
  const k = points[4 * indices[i] + 3]
  if (k === 7 || k === 8)
    timber.push([0, 1, 2].map(j => new Vector3().fromArray(points, 4 * indices[i + j])))
}
const hit = new Vector3()
function blocked(eye, target) {
  const ray = new Ray(eye, target.clone().sub(eye).normalize())
  return timber.some(([a, b, c]) =>
    ray.intersectTriangle(a, b, c, false, hit) && eye.distanceToSquared(hit) < eye.distanceToSquared(target))
}

function sight(z) {
  const actors = wildlife()
  const dog = pierDog(actors, deck, false)
  const actor = actors.at(-1)
  const eyes = dog.program.groups.flatMap(g => g.shapes).filter(s => /^eye[LR]$/.test(s.id))
  assert.equal(eyes.length, 2)
  const frames = 120
  let hidden = 0, trackedHidden = 0, trackedVisible = 0
  for (let i = 0; i < frames; i++) {
    const target = new Vector3(-929.3, 4.34 + 0.13 * Math.sin(i / 6), z)
    // Before integration, when attention samples the world.
    const obscured = eyes.every(s => blocked(s.center.clone().applyMatrix4(actor.matrix), target))
    if (obscured) hidden++
    const frame = { eye: target.toArray() }
    for (const a of actors) a.pose(0.9 + i / 60, frame)
    if (dog.stats.target === 'viewer') {
      if (obscured) trackedHidden++
      else trackedVisible++
    }
  }
  return { z, frames, hidden, trackedHidden, trackedVisible }
}

function travel(hz, request) {
  const { sim } = createClaudioBody()
  const t = sim.trunk
  const { x, z } = t
  let elapsed = 0, tilt = 0, fewestLoaded = 4
  for (let i = 0; i < 4 * hz; i++) {
    const speed = request * Math.min(1, i / hz)
    // Speed clocks the existing walk and normally moves the ground at
    // -speed. Cancel that belt with drift. No world move or trunk force.
    sim.step(1 / hz, { free: true, speed, drift: [0, -speed] })
    elapsed = (i + 1) / hz
    tilt = Math.max(tilt, Math.abs(t.pitch), Math.abs(t.roll))
    fewestLoaded = Math.min(fewestLoaded, sim.limbs.filter(p => p.force[1] > 1).length)
    assert.ok([t.x, t.y, t.z, tilt, ...sim.limbs.map(p => p.force[1])].every(Number.isFinite))
    if (tilt > 0.6 || t.y < 0.16) break
  }
  const round = v => +v.toFixed(4)
  return { hz, request, seconds: round(elapsed), forwardM: round(t.z - z), lateralM: round(t.x - x),
    maxTiltDeg: round(tilt * 180 / Math.PI), fewestLoaded }
}

const visible = sight(20.8)
const behindPost = sight(21.49)
assert.equal(visible.hidden, 0, 'clear sightline fixture moved')
assert.equal(behindPost.hidden, behindPost.frames, 'pier no longer blocks both eyes')
console.table([visible, behindPost])
console.table([60, 72, 90, 120].flatMap(hz => [0, 0.5, 2].map(speed => travel(hz, speed))))
