import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import map from '../public/london/map.json' with { type: 'json' }
import { World } from '../src/engine/world.js'
import { sampleFlight, period } from '../src/worlds/sky-route.js'
import { flightCamera } from '../src/worlds/flight-camera.js'
import { turnStep } from '../src/worlds/flight-pose.js'
import { patrolContent } from '../src/worlds/moglob-patrol.js'

// Squibb's patrol in a bare world (as #moglob's placed scene builds it, worlds/moglob-patrol.js), at a chapter.
function startPatrol(world, _graph, chapter = 'trees') {
  const hooks = patrolContent(world, { host: world })
  world.patrol.seek(chapter)
  return hooks
}


// Project each building into the same local metric coordinates as the route.
// Conservative full-height prism for the pyramid, including its new deck.
const district = map.buildings.flatMap(([height, base, , , raw], id) => {
  const xs = [],
    zs = []
  for (let i = 0; i < raw.length; i += 2) {
    xs.push(raw[i] / 10)
    zs.push(raw[i + 1] / 10)
  }
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  if (x1 < -90 || x0 > 225 || z1 < -100 || z0 > 295) return []
  return [{ id, top: height + 3.8, base: base + 3.8, xs, zs, x0, x1, z0, z1 }]
})
function inside(b, x, z) {
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false
  let parity = false
  const { xs, zs } = b
  for (let j = xs.length - 1, i = 0; i < xs.length; j = i++) {
    if (zs[i] > z !== zs[j] > z && x < xs[i] + ((xs[j] - xs[i]) * (z - zs[i])) / (zs[j] - zs[i]))
      parity = !parity
  }
  return parity
}
test('Pavilion, high roof and summit are actual map contacts, with grounded recoveries', () => {
  for (const [t, id] of [
    [11, 147],
    [20.45, 147],
    [36.1, 248],
    [45.5, 1457],
  ]) {
    const b = district.find((b) => b.id === id),
      f = sampleFlight(t)
    assert.ok(inside(b, f.x, f.z))
    assert.ok(Math.abs(f.y - b.top - 0.01) < 1e-6)
    assert.ok(Math.abs(f.floor - b.top) < 1e-6)
    assert.ok(f.air < 1e-8 && f.impact > 0.99)
    assert.ok(sampleFlight(t + 0.11).crouch > 0.99)
  }
  assert.ok(Math.abs(sampleFlight(15.8).y - 3.98) < 1e-9)
  assert.equal(sampleFlight(49).display, 1)
  assert.equal(sampleFlight(49).fire, 1)
  assert.deepEqual(sampleFlight(0), sampleFlight(period))
  for (const t of [13.5, 14.2, 18.7, 19.4]) {
    const accel = (sampleFlight(t + 0.05).y - 2 * sampleFlight(t).y + sampleFlight(t - 0.05).y) / 0.0025
    assert.ok(Math.abs(accel + 9.81) < 0.00001)
  }
})
test('On a grounded turn the supporting pair holds its positions as the opposite pair steps', () => {
  let advancing = 0
  for (const fore of [true, false])
    for (const sign of [-1, 1]) {
      let prior = null
      for (let i = 0; i <= 250; i++) {
        const f = sampleFlight(15.71 + i * 0.0076)
        const foot = [0.06, 0, 0.1]
        turnStep(f.pivot, sign, fore, foot)
        if (foot[1] > 1e-8) {
          prior = null
          advancing++
          continue
        }
        const point = new Vector3(
          sign * ((fore ? 1.91 : 1.643) + foot[0]),
          0,
          (fore ? 2.07 : -2.389) + foot[2],
        ).applyAxisAngle(new Vector3(0, 1, 0), f.yaw)
        if (prior) assert.ok(prior.distanceTo(point) < 1e-7)
        prior = point
      }
    }
  assert.ok(advancing > 400)
})
test('All three camera paths keep a clear line of sight through the city across the flight loop', () => {
  const camera = { position: new Vector3() },
    controls = { target: new Vector3() },
    v = new Vector3()
  for (const mode of [0, 1, 2]) {
    const follow = flightCamera()
    for (let i = 0; i < period * 20; i++) {
      const f = sampleFlight(i / 20)
      follow(camera, controls, f, mode, i === 0)
      const x = camera.position.x * 10,
        z = camera.position.z * 10
      const nearby = district.filter(
        (b) =>
          b.x1 >= Math.min(x, f.x) - 3 &&
          b.x0 <= Math.max(x, f.x) + 3 &&
          b.z1 >= Math.min(z, f.z) - 3 &&
          b.z0 <= Math.max(z, f.z) + 3,
      )
      for (let j = 0; j <= 48; j++) {
        v.lerpVectors(camera.position, controls.target, j / 48).multiplyScalar(10)
        for (const b of nearby)
          if (b.base < v.y && b.top > v.y && inside(b, v.x, v.z))
            assert.fail('Camera ' + mode + ' obstructed at ' + f.time + ' s by ' + b.id)
      }
    }
  }
})
test('Chapter changes keep the SDF alive, support manual breath and preserve the street patrol', () => {
  const w = new World()
  try {
    startPatrol(w, undefined, 'summit')
    const a = w.character.anatomy
    w.step(0.12)
    // in the air the muscle wing writes airfoil from its fold (squibb-body.js; 1 at no fold)
    assert.ok(a.program.signals.airfoil > 0.9, 'airfoil ' + a.program.signals.airfoil)
    const time = w.patrol.flight.time
    w.step(0)
    assert.equal(time, w.patrol.flight.time)
    w.patrol.roar()
    for (let i = 0; i < 8; i++) w.step(0.1)
    const { pose, mouth } = w.fieldView()
    assert.ok(pose.fire > 0.9 && pose.jaw > 0.9 && mouth.distanceTo(pose.head) > 1.7)
    assert.ok(w.patrol.seek('walk'))
    w.step(0)
    assert.equal(w.patrol.flight, null)
    assert.equal(w.character.anatomy, a)
    assert.equal(a.program.signals.foldWings, 1)
    assert.equal(a.program.signals.airfoil, 0)
    assert.equal(w.fieldView().pose.fire, 0)
  } finally {
    w.dispose()
  }
})
