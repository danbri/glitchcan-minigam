// Vehicles: the cab and robotaxi models, the fleet's levels of detail, lamps,
// the robotaxi. The driving is tests/traffic.test.js.
// docs/vehicles-20261215.md.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Quaternion, Vector3 } from 'three'
import { CAB, ROBOTAXI, buildVehicle, wheelCentres } from '../src/engine/vehicle-model.js'
import { LOD_DISTANCES, createFleet, lampLevel, lodAt } from '../src/engine/vehicles.js'
import { SOURCES } from '../src/engine/sources.js'

const finite = (g) => [...g.attributes.position.array].every(Number.isFinite) && [...g.attributes.normal.array].every(Number.isFinite)

test('Vehicles: three levels of detail, each simpler than the one before', () => {
  for (const spec of [CAB, ROBOTAXI]) {
    const [near, mid, far] = [0, 1, 2].map((l) => buildVehicle(spec, l))
    assert.ok(near.triangles > 3 * mid.triangles, spec.id + ' near ' + near.triangles + ' mid ' + mid.triangles)
    assert.ok(mid.triangles > 10 * far.triangles, spec.id + ' mid ' + mid.triangles + ' far ' + far.triangles)
    assert.ok(near.triangles < 14000, spec.id + ' near under 14k: ' + near.triangles)
    assert.ok(mid.triangles < 3500, spec.id + ' mid under 3.5k: ' + mid.triangles)
    assert.ok(far.triangles <= 64, spec.id + ' far: ' + far.triangles)
    for (const v of [near, mid, far]) for (const g of Object.values(v.parts)) assert.ok(finite(g), spec.id + ' ' + g.name)
    assert.deepEqual(Object.keys(far.parts).sort(), ['body', 'lights'])
    assert.ok(mid.parts.body && mid.parts.lights && mid.parts.beam)
  }
  const cab = buildVehicle(CAB, 0)
  for (const k of ['paint', 'trim', 'glass', 'lights', 'wheel', 'beam']) assert.ok(cab.parts[k], 'cab part ' + k)
  // the cab stands on its wheels, about 5.1 m long and 1.5 m high with its roof light
  const box = cab.parts.paint.boundingSphere
  assert.ok(box.radius > 2.4 && box.radius < 2.9, 'radius ' + box.radius)
  cab.parts.paint.computeBoundingBox()
  const b = cab.parts.paint.boundingBox
  assert.ok(Math.abs(b.max.z - b.min.z - CAB.length) < 0.1 && b.max.y < 1.55 && b.min.y >= 0.19, JSON.stringify(b))
  assert.equal(wheelCentres(CAB)[0][1], CAB.wheelR)
})

test('Vehicles: the robotaxi is the cab with a sealed canopy, no driver and no exposed wheels', () => {
  assert.equal(ROBOTAXI.length, CAB.length)
  assert.equal(ROBOTAXI.wheelbase, CAB.wheelbase)
  assert.equal(ROBOTAXI.width, CAB.width)
  const r = buildVehicle(ROBOTAXI, 0)
  assert.equal(r.parts.wheel, undefined)
  assert.equal(r.wheel[0][1], ROBOTAXI.wheelR + ROBOTAXI.hover)
  // hovering: nothing below the skirt's light band
  r.parts.paint.computeBoundingBox()
  assert.ok(r.parts.paint.boundingBox.min.y > ROBOTAXI.hover, 'clear of the ground')
  // the canopy is one piece of glass taller than the cab's cabin
  r.parts.glass.computeBoundingBox()
  assert.ok(r.parts.glass.boundingBox.max.y > CAB.roof)
})

test('Vehicles: level of detail by distance, lamps by the sun', () => {
  assert.equal(lodAt(5), 0)
  assert.equal(lodAt(LOD_DISTANCES[0] + 1), 1)
  assert.equal(lodAt(LOD_DISTANCES[1] + 1), 2)
  assert.equal(lodAt(LOD_DISTANCES[2] + 1), -1)
  const day = lampLevel(0.5),
    night = lampLevel(-0.3)
  assert.equal(day.beam, 0)
  assert.equal(night.beam, 1)
  assert.ok(night.lens > 3 * day.lens)
})

test('Vehicles: a fleet draws one instanced mesh a part and level, wheels four a car', () => {
  const fleet = createFleet({ max: 5 })
  const q = new Quaternion()
  fleet.place(0, new Vector3(0, 0, 0), q, { steer: 0.3, spin: 1 })
  fleet.place(1, new Vector3(60, 0, 0), q)
  fleet.place(2, new Vector3(300, 0, 0), q)
  fleet.place(3, new Vector3(5000, 0, 0), q)
  fleet.place(4, new Vector3(1, 0, 8), q, { hidden: true })
  let s = fleet.update(new Vector3(0, 2, 10), 0.5)
  assert.deepEqual(s.lod, [1, 1, 1])
  assert.equal(s.hidden, 2)
  const near = fleet.meshes[0]
  assert.equal(near.wheel.count, 4)
  assert.equal(near.paint.count, 1)
  assert.equal(near.beam.count, 0, 'no beams by day')
  const day = s.draws
  s = fleet.update(new Vector3(0, 2, 10), -0.4)
  assert.equal(near.beam.count, 1, 'beams at night')
  assert.equal(s.draws, day + 2, 'near and mid beams')
  // the front wheels are steered: their matrices differ from the rear ones' turn
  const e = near.wheel.instanceMatrix.array
  assert.notDeepEqual([...e.slice(0, 3)], [...e.slice(32, 35)])
  fleet.dispose()
})


test('Vehicles: the source is in the registry and the renderer has the clear coat', () => {
  const s = SOURCES['goose-vehicles']
  assert.ok(s.name && s.provides && s.licence.name && s.attribution && s.homepage)
  const mesh = readFileSync(new URL('../src/engine/gpu-mesh.js', import.meta.url), 'utf8')
  assert.match(mesh, /fn coatOver/)
  assert.match(mesh, /values\[79\] = kind === 0 \? \(m\.userData\?\.coat \?\? 0\) : 0/)
})
