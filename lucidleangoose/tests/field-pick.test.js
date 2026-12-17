// The long press and tap on the fields the GPU draws (engine/field-pick.js; navigation.js pickAt and holdPick;
// the browser check is scripts/pick-characters-browser.mjs): the targets are what the renderer draws, the hit
// follows the posed channels, the pick march steps over no surface, the nearest field wins, the tolerance and the
// owner chain.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Ray, Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { fleetObject } from '../src/engine/field-fleet.js'
import { intersectField, sampleField } from '../src/engine/field-sample.js'
import { fieldTargets, marchRegions, pickFields, pickOwner, slab } from '../src/engine/field-pick.js'

const ball = (r = 1, at = { var: 'at' }) => compileField({ fieldVersion: 1, channels: { at: [0, 0, 0] }, root: { type: 'sphere', params: { r }, transform: { translate: at } } })
const actor = (program, name = 'actor') => {
  const o = new Group()
  o.name = name
  o.program = program
  return o
}
const ray = (o, d) => new Ray(new Vector3(...o), new Vector3(...d).normalize())

// Scheduler delays during the broad phase can exceed an interactive frame's
// budget. Check geometry independently and test that deadline with a clock.
const pickGeometry = (targets, ray, options) => pickFields(targets, ray, { ...options, budgetMs: Infinity })

test('the default 4 ms picking budget includes the broad phase', t => {
  const scene = new Group()
  scene.add(actor(ball(1)))
  scene.updateMatrixWorld(true)
  const targets = fieldTargets(scene), r = ray([0, 0, -10], [0, 0, 1])
  let now = 0
  t.mock.method(performance, 'now', () => now)
  // Charge the traversal once, independently of how many clock reads follow.
  function* candidates(elapsed) {
    now += elapsed
    yield* targets
  }
  assert.ok(pickFields(candidates(3.9), r))
  const stats = {}
  assert.equal(pickFields(candidates(4.1), r, { stats }), null)
  assert.equal(stats.marched, 0)
})

test('a field is hit at its surface, through its world matrix (scale and place)', () => {
  const scene = new Group()
  const a = actor(ball(1))
  a.position.set(10, 0, 0)
  a.scale.setScalar(0.1) // a character in a world of 0.1 units a metre
  scene.add(a)
  scene.updateMatrixWorld(true)
  const hit = pickGeometry(fieldTargets(scene), ray([0, 0, 0], [1, 0, 0]))
  assert.ok(hit, 'hit')
  assert.equal(hit.object, a)
  assert.ok(Math.abs(hit.distance - 9.9) < 5e-4, 'surface at 9.9: ' + hit.distance)
  assert.ok(hit.point.distanceTo(new Vector3(9.9, 0, 0)) < 5e-4)
  assert.equal(pickGeometry(fieldTargets(scene), ray([0, 0, 0], [1, 0.2, 0])), null, 'a ray that passes by misses')
})

test('the hit follows the posed channels (program.update), as the GPU draws them', () => {
  const scene = new Group()
  const p = ball(1)
  const a = actor(p)
  scene.add(a)
  scene.updateMatrixWorld(true)
  const r = ray([0, 0, -10], [0, 0, 1])
  assert.ok(Math.abs(pickGeometry(fieldTargets(scene), r).distance - 9) < 5e-3)
  // the body steps 3 to the side: the old place is empty, the new one is hit
  p.update({ at: [3, 0, 0] })
  assert.equal(pickGeometry(fieldTargets(scene), r), null, 'nothing where it stood')
  const moved = pickGeometry(fieldTargets(scene), ray([3, 0, -10], [0, 0, 1]))
  assert.ok(moved && Math.abs(moved.distance - 9) < 5e-3)
})

test('only what the renderer draws: hidden up the chain, an empty program, a fleet by its count, water', () => {
  const scene = new Group()
  const hidden = new Group()
  hidden.visible = false
  hidden.add(actor(ball(1), 'under a hidden group'))
  scene.add(hidden)
  const empty = actor(ball(1), 'nothing visible')
  empty.program.visibleGroups = []
  scene.add(empty)
  const fleet = fleetObject(ball(1, [0, 0, 0]), 4, 'fleet')
  fleet.fieldFleet.count = 2
  fleet.fieldFleet.matrices[0].makeTranslation(0, 0, 5)
  fleet.fieldFleet.matrices[1].makeTranslation(0, 0, 20)
  fleet.fieldFleet.matrices[2].makeTranslation(0, 0, 2) // past the count: not drawn
  scene.add(fleet)
  const pond = new Group()
  pond.userData.fieldWater = { surface: 0 }
  pond.add(actor(ball(1), 'jelly'))
  pond.children[0].position.set(0, -5, 0)
  scene.add(pond)
  scene.updateMatrixWorld(true)
  const targets = fieldTargets(scene)
  assert.deepEqual(targets.map((t) => [t.object.name, t.instance, t.water]), [['fleet', 0, false], ['fleet', 1, false], ['jelly', -1, true]])
  // the nearest instance of the fleet wins; the one past the count is not there
  const hit = pickGeometry(targets, ray([0, 0, -10], [0, 0, 1]))
  assert.equal(hit.instance, 0)
  assert.ok(Math.abs(hit.distance - 14) < 5e-3)
  assert.equal(pickGeometry(targets, ray([0, -5, -10], [0, 0, 1])).water, true)
})

test('nearest first, and the far limit (a building in front) cuts what is behind it', () => {
  const scene = new Group()
  const near = actor(ball(0.5), 'near')
  near.position.set(0, 0, 4)
  const far = actor(ball(2), 'far')
  far.position.set(0, 0, 8)
  scene.add(far, near)
  scene.updateMatrixWorld(true)
  const r = ray([0, 0, 0], [0, 0, 1])
  assert.equal(pickGeometry(fieldTargets(scene), r).object.name, 'near')
  assert.equal(pickGeometry(fieldTargets(scene), r, { far: 3 }), null)
  const stats = {}
  pickGeometry(fieldTargets(scene), r, { stats })
  assert.equal(stats.marched, 1, 'the far field, whose box starts past the near hit, is not marched')
})

test('the tolerance: a ray within pixel x distance of the surface hits it (a finger), past it misses', () => {
  const scene = new Group()
  scene.add(actor(ball(1)))
  scene.updateMatrixWorld(true)
  // passes 0.1 beside the sphere at about 10 along the ray
  const r = ray([1.1, 0, -10], [0, 0, 1])
  assert.equal(pickGeometry(fieldTargets(scene), r), null)
  assert.ok(pickGeometry(fieldTargets(scene), r, { pixel: 0.02 }), '0.02 x 10 = 0.2 > 0.1')
  assert.equal(pickGeometry(fieldTargets(scene), r, { pixel: 0.005 }), null, '0.05 < 0.1')
})

test('the pick march steps over no surface: the same first hit as intersectField on random scenes', () => {
  let a = 11
  const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)
  let hits = 0
  for (let n = 0; n < 300; n++) {
    const children = []
    for (let i = 0; i < 1 + Math.floor(r() * 5); i++) {
      const at = [(r() - 0.5) * 6, (r() - 0.5) * 6, (r() - 0.5) * 6]
      const s = [0.05 + r() * 1.5, 0.05 + r() * 1.5, 0.05 + r() * 1.5]
      const type = r() < 0.5 ? 'ellipsoid' : 'box'
      children.push({ type, params: type === 'box' ? { size: s } : { radii: s }, transform: { translate: at, rotate: [r() * 360, r() * 360, r() * 360] } })
    }
    const program = compileField({ fieldVersion: 1, root: { type: 'union', children } })
    const origin = new Vector3((r() - 0.5) * 20, (r() - 0.5) * 20, (r() - 0.5) * 20)
    const dir = new Vector3().subVectors(new Vector3((r() - 0.5) * 3, (r() - 0.5) * 3, (r() - 0.5) * 3), origin).normalize()
    const ref = intersectField(program, new Ray(origin, dir), { far: 60, epsilon: 1e-5, steps: 2000 })
    const scene = new Group()
    scene.add(actor(program))
    scene.updateMatrixWorld(true)
    const got = pickGeometry(fieldTargets(scene), new Ray(origin, dir), { far: 60, steps: 400 })
    if (!ref) {
      // a miss may still be a graze within the 1/1000 tolerance
      if (got) assert.ok(Math.abs(sampleField(program, got.point)) < 0.02, 'case ' + n + ': a hit where intersectField found none (' + sampleField(program, got.point) + ')')
      continue
    }
    hits++
    assert.ok(got, 'case ' + n + ': missed a surface at ' + ref.distance)
    assert.ok(got.distance <= ref.distance + 0.02, 'case ' + n + ': stepped over the first surface (' + got.distance + ' > ' + ref.distance + ')')
    assert.ok(got.distance >= ref.distance - 0.05, 'case ' + n + ': a hit before the surface (' + got.distance + ' < ' + ref.distance + ')')
  }
  assert.ok(hits > 50, 'enough hits to mean something: ' + hits)
})

test('slab: the span of a ray in a box', () => {
  const g = { min: new Vector3(-1, -1, -1), max: new Vector3(1, 1, 1) }
  assert.deepEqual(slab(g, new Vector3(-5, 0, 0), new Vector3(1, 0, 0)), [4, 6])
  assert.deepEqual(slab(g, new Vector3(0, 0, 0), new Vector3(0, 1, 0)), [0, 1])
  assert.equal(slab(g, new Vector3(-5, 2, 0), new Vector3(1, 0, 0)), null)
  assert.equal(slab(g, new Vector3(5, 0, 0), new Vector3(1, 0, 0)), null, 'behind the ray')
})

test('marchRegions gives up past its deadline (a field too costly for a press is a miss, not a stall)', () => {
  const p = ball(1)
  const g = p.groups[0]
  const regions = [{ g, near: 0, far: 100 }]
  assert.ok(marchRegions(regions, new Vector3(0, 0, -10), new Vector3(0, 0, 1), 0, 100, () => 1e-4, 64) != null)
  assert.equal(marchRegions(regions, new Vector3(0, 0, -10), new Vector3(0, 0, 1), 0, 100, () => 1e-4, 64, performance.now() - 1), null)
})

test('pickOwner: a fleet names its unit frame (Parkie, the crowd); otherwise the object itself', () => {
  const root = new Group()
  const frame = new Group()
  const skin = fleetObject(ball(1), 1, 'unit · SDF near')
  skin.userData.pickOwner = frame
  root.add(frame, skin)
  const part = new Group()
  skin.add(part)
  assert.equal(pickOwner(skin), frame)
  assert.equal(pickOwner(part), frame)
  assert.equal(pickOwner(root), root)
  // a world matrix with no inverse is skipped, not a crash
  const scene = new Group()
  const flat = actor(ball(1))
  flat.scale.set(1, 0, 1)
  scene.add(flat)
  scene.updateMatrixWorld(true)
  assert.equal(pickGeometry(fieldTargets(scene), ray([0, 5, 0], [0, -1, 0])), null)
})
