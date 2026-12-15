// SDF vehicles: the cab and robotaxi scenes (scripts/fields/cab.mjs), their
// parameters, the levels (live near, live mid, baked), instancing (field-fleet.js)
// and the rounded box and hard-surface finishes they use. docs/vehicles-20261215.md, section 8.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Matrix4, Quaternion, Vector3 } from 'three'
import cab from '../public/vehicles/cab.json' with { type: 'json' }
import robotaxi from '../public/vehicles/robotaxi.json' with { type: 'json' }
import { CAB_PARTS, ROBOTAXI_PARTS, cabDocument, robotaxiDocument } from '../scripts/fields/cab.mjs'
import { compileField, finishIndex, SURFACE_FINISH } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { FLEET_HEADER, fleetObject, fleetState, packFleet, poseFloats } from '../src/engine/field-fleet.js'
import { fieldShader, portableFieldShader } from '../src/engine/field-shader.js'
import { LIVE_PIXELS, createSdfFleet, fleetLight, screenPixels, selectParts, vehiclePrograms, wheelCentres } from '../src/engine/vehicle-sdf.js'
import { trafficOptions } from '../src/worlds/moglob-traffic.js'

const bounds = (program, filter = () => true) => {
  const b = new Box3()
  for (const g of program.visibleGroups) if (filter(g)) b.union(g.bounds)
  return b
}
const withParams = (doc, values) => {
  const d = structuredClone(doc)
  for (const [k, v] of Object.entries(values)) d.params[k].value = v
  return d
}

test('SDF vehicles: the files are the generator output (node scripts/fields/cab.mjs)', () => {
  assert.deepEqual(cab, cabDocument())
  assert.deepEqual(robotaxi, robotaxiDocument())
  assert.equal(cab.fieldVersion, 1)
  for (const k of ['length', 'wheelbase', 'roofHeight', 'rideHeight', 'roofSign']) {
    const p = cab.params[k]
    assert.equal(p.type, 'scalar', k)
    assert.ok(p.min < p.value && p.value <= p.max, k)
  }
  for (const k of ['paint', 'glassTint']) assert.equal(cab.params[k].type, 'color3', k)
  // no lettering anywhere: no text in the scene but descriptions and comments
  assert.ok(!/text|glyph|letter/i.test(JSON.stringify(cab.defs)))
})

test('SDF vehicles: the robotaxi is the cab scene with parts swapped, not a second model', () => {
  for (const k of ['Body', 'Front', 'Rear', 'Lamps']) assert.ok(robotaxi.defs[k], k)
  for (const k of ['Greenhouse', 'Pillars', 'Mirrors', 'Wheel', 'Wheels', 'RoofSign']) assert.equal(robotaxi.defs[k], undefined, k)
  for (const k of ['Canopy', 'Sensors', 'Stripes', 'Skirt']) assert.ok(robotaxi.defs[k], k)
  assert.deepEqual(Object.keys(robotaxi.params).filter((k) => !(k in cab.params)), ['glow'])
  // the same parts list idea: shared parts are byte-identical except the nose panel and the closed arches
  assert.deepEqual(robotaxi.defs.Rear, cab.defs.Rear)
  assert.deepEqual(robotaxi.defs.Lamps, cab.defs.Lamps)
  assert.equal(robotaxi.defs.Body.children.length, cab.defs.Body.children.length - 2)
  assert.deepEqual(ROBOTAXI_PARTS.filter((p) => CAB_PARTS.includes(p)), ['Body', 'Front', 'Rear', 'Lamps'])
  // hovering: nothing below the skirt
  const p = vehiclePrograms(robotaxi)
  assert.ok(bounds(p.near).min.y > 0.08, 'clear of the ground: ' + bounds(p.near).min.y)
})

test('SDF vehicles: levels have fewer regions further away; the wheel is its own program', () => {
  const p = vehiclePrograms(cab)
  assert.ok(p.near.groups.length <= 32, 'near regions ' + p.near.groups.length)
  assert.ok(p.mid.groups.length < p.near.groups.length - 5, 'mid ' + p.mid.groups.length)
  assert.equal(p.wheel.groups.length, 7)
  // the car stands on its wheels: about 5.1 m long, 1.88 m wide, the sign on the roof
  const b = bounds(p.far)
  assert.ok(Math.abs(b.max.z - b.min.z - 5.1) < 0.2, JSON.stringify(b))
  const n = bounds(p.near)
  assert.ok(Math.abs(n.max.x - n.min.x - 2.22) < 0.1, 'mirrors to mirrors ' + (n.max.x - n.min.x))
  assert.ok(b.min.y < 0.02 && b.max.y > 1.55 && b.max.y < 1.7, JSON.stringify(b))
  // a cut region is bounded by its first operand, not the cutters
  const body = p.near.groups.find((g) => g.op === 'smoothSubtract' && g.shapes[0].type === 'box' && g.shapes.length === 5)
  assert.ok(body.bounds.max.y < 1.05 && body.bounds.max.x < 0.96, JSON.stringify(body.bounds))
  assert.equal(selectParts(cab, (x) => x === 'Wheels').root.type, 'union')
})

test('SDF vehicles: the parameters change the shape', () => {
  const base = vehiclePrograms(cab)
  const long = vehiclePrograms(withParams(cab, { length: 5.6, wheelbase: 3.2 }))
  assert.ok(bounds(long.near).max.z - bounds(base.near).max.z > 0.2)
  assert.equal(wheelCentres(long.near)[0][2], 1.6)
  // the arches follow the wheelbase: the body is open over the moved front wheel
  const arch = new Vector3(0.94, 0.62, 1.6)
  assert.ok(sampleField(long.near, arch) > 0, 'open arch at the new axle')
  const high = vehiclePrograms(withParams(cab, { rideHeight: 0.32, roofHeight: 1.6 }))
  assert.ok(bounds(high.mid).max.y - bounds(base.mid).max.y > 0.2)
  const plain = vehiclePrograms(withParams(cab, { roofSign: 0 }))
  assert.ok(bounds(plain.near).max.y < bounds(base.near).max.y - 0.1, 'no roof light')
})

test('SDF vehicles: rounded box and hard-surface finishes', () => {
  const p = compileField({ fieldVersion: 1, root: { type: 'box', params: { size: [1, 1, 1], round: 0.25 }, material: { finish: 'paint' } } })
  // a corner of a rounded box: sqrt(3) * 0.75 - 0.75 + 0.25 outside the inner corner's sphere
  const d = sampleField(p, new Vector3(1, 1, 1))
  assert.ok(Math.abs(d - (Math.sqrt(3) * 0.25 - 0.25)) < 1e-6, String(d))
  assert.ok(Math.abs(sampleField(p, new Vector3(1.5, 0, 0)) - 0.5) < 1e-6)
  assert.equal(p.groups[0].shapes[0].finish, SURFACE_FINISH)
  assert.equal(finishIndex('lamp'), SURFACE_FINISH + 4)
  assert.equal(finishIndex('toasted'), 8)
  for (const code of [fieldShader, portableFieldShader]) {
    assert.match(code, /fn m_shadeHard/)
    assert.match(code, /binding\(5\) var<storage,read> fleet:Fleet/)
    assert.match(code, /m\.w|profile\.x/)
  }
  for (const e of ['proxyMany', 'marchMany']) assert.match(fieldShader, new RegExp('fn ' + e + '\\('))
  for (const e of ['quadMany', 'traceMany']) assert.match(portableFieldShader, new RegExp('fn ' + e + '\\('))
})

test('SDF vehicles: instancing packs one pose an instance in its own frame', () => {
  const program = compileField(cab)
  const object = fleetObject(program, 3)
  const f = object.fieldFleet
  f.count = 2
  f.matrices[0].makeTranslation(10, 0, 0)
  f.matrices[1].compose(new Vector3(0, 0, -5), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2), new Vector3(0.1, 0.1, 0.1))
  f.lights[4] = 1.5
  const vp = new Matrix4().makePerspective(-1, 1, 1, -1, 0.1, 100)
  f.view(vp, new Vector3(0, 0, 10))
  for (const portable of [false, true]) {
    const out = new Float32Array(FLEET_HEADER + 3 * poseFloats(portable))
    assert.equal(packFleet(out, f, portable), 2)
    const s = poseFloats(portable)
    // eye in each instance's frame: (-10, 0, 10); and for the turned, scaled one (z 15 -> x -150 m)
    assert.deepEqual([...out.slice(FLEET_HEADER + 16, FLEET_HEADER + 19)].map(Math.round), [-10, 0, 10])
    const e = [...out.slice(FLEET_HEADER + s + 16, FLEET_HEADER + s + 19)].map(Math.round)
    assert.deepEqual(e, [-150, 0, 0])
    assert.ok(Math.abs(out[FLEET_HEADER + s + 21] - Math.SQRT1_2) < 1e-6, 'turn')
    assert.equal(out[FLEET_HEADER + s + 24], 1.5)
  }
  const state = fleetState(new Float32Array(36), new Float32Array(36).fill(7), fleetLight(null, 0.5))
  assert.equal(state[32], 5)
  assert.equal(state[33], 7)
  assert.ok(state[24] > 0 && state[25] > 0.5, 'a sun')
  const night = fleetLight({ preset: { sun: [0, 1, 0], top: [0.1, 0.3, 0.5] } }, -0.4)
  assert.ok(night.key[0] < 0.1 && night.ambient === 0.1)
})

test('SDF vehicles: live near, live mid, baked by screen size and budget, on both stages', () => {
  const world = {}
  const fleet = createSdfFleet({ doc: cab, world, max: 12, budget: { near: 2, mid: 3 } })
  const q = new Quaternion()
  const eye = new Vector3(0, 1.6, 0)
  const near = (LIVE_PIXELS.near > screenPixels(1.57, 6) ? 3 : 6)
  for (let i = 0; i < 12; i++) fleet.place(i, new Vector3(0, 0, -(near + 4 * i)), q, { spin: i, steer: i % 2 ? 0.3 : 0 })
  let s = fleet.update(eye, 0.5)
  assert.deepEqual(s.live, [2, 3])
  assert.equal(s.baked, 7)
  assert.equal(s.wheels, 20, 'four wheels a live car')
  assert.equal(fleet.near.fieldFleet.count, 2)
  assert.equal(fleet.wheels.fieldFleet.count, 20)
  assert.equal(s.draws, 5, 'near, mid, wheels, baked body, baked lamps')
  assert.equal(s.beams, 0)
  // the front wheels steer, the rear do not: compare the second car's front-left and rear-left wheel turns
  const turn = (m) => new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(m))
  const fl = turn(fleet.wheels.fieldFleet.matrices[4]),
    rl = turn(fleet.wheels.fieldFleet.matrices[6])
  assert.ok(fl.angleTo(rl) > 0.2)
  // night: lamps up, beams on the road
  s = fleet.update(eye, -0.4)
  assert.ok(s.beams >= 5)
  assert.ok(fleet.near.fieldFleet.lights[0] > 1.5)
  // the WebGL2 stage draws the live fleets too (a bake of each program, instanced: field-material-gl.js)
  world.renderedBy = 'webgl2'
  s = fleet.update(eye, 0.5)
  assert.deepEqual(s.live, [2, 3])
  assert.equal(s.baked, 7)
  // edits recompile every level and bake again
  const before = fleet.programs.near
  fleet.setDocument(withParams(cab, { wheelbase: 3.2 }))
  assert.notEqual(fleet.near.program, before)
  assert.equal(fleet.anatomy.program, fleet.programs.near)
  assert.ok(fleet.baked.body.geometry.index.count / 3 < 5000, 'baked under 5k triangles')
  fleet.dispose()
})

test('SDF vehicles: a pixel floor of 0 draws every car live (for measuring)', () => {
  const fleet = createSdfFleet({ doc: cab, world: {}, max: 4, budget: { near: 4, mid: 0, pixels: 0 } })
  for (let i = 0; i < 4; i++) fleet.place(i, new Vector3(0, 0, -(60 + 5 * i)), new Quaternion())
  assert.deepEqual(fleet.update(new Vector3(0, 1.6, 0), 0.5).live, [4, 0])
  fleet.dispose()
})

test('SDF vehicles: route options', () => {
  const o = trafficOptions('#moglob?cablive=1,0&rank=11&traffic=0')
  assert.deepEqual(o.budget, { near: 1, mid: 0 })
  assert.equal(o.on, true)
  assert.equal(o.count, 0)
  assert.equal(o.rank, 11)
  // ?vehicles=mesh (the triangle cab) was removed on 2026-12-15: no legacy switches
  assert.equal('mesh' in trafficOptions('#moglob?vehicles=mesh'), false)
  assert.equal(trafficOptions('#moglob?edit=cab').edit, 'cab')
  assert.deepEqual(trafficOptions('#moglob', 'quest').budget, { near: 2, mid: 2 })
  assert.deepEqual(trafficOptions('#moglob', 'quest').distances, [20, 90, 360])
  assert.equal(trafficOptions('#moglob?traffic=0&rank=0').on, false)
  assert.equal(trafficOptions('#moglob').rank, 3)
  assert.deepEqual(trafficOptions('#moglob?cablive=11,0,0').budget, { near: 11, mid: 0, pixels: 0 })
})
