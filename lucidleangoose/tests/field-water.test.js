import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Object3D, PerspectiveCamera, Scene, Vector3 } from 'three'
import { fieldActors, actorFieldState } from '../src/engine/field-actors.js'
import { waterSettings } from '../src/engine/looks.js'

test('a field in a group marked as in water draws with the water light (env 7)', () => {
  const scene = new Scene()
  // an anchor on the water, 10 world units per metre as Moglob's frame
  const anchor = new Group()
  anchor.position.set(5, 0.4, -3)
  anchor.scale.setScalar(0.1)
  anchor.userData.fieldWater = { surface: 0 }
  const jelly = new Object3D()
  jelly.program = { groups: [{}] }
  jelly.position.set(0, -1.5, 0)
  anchor.add(jelly)
  scene.add(anchor)
  scene.updateMatrixWorld(true)
  const camera = new PerspectiveCamera()
  const world = { water: waterSettings('dock', 'day'), preset: { sun: [0, 1, 0] } }
  const view = { scene, camera, programs: [], world, eye: new Vector3() }
  const [actor] = fieldActors(view)
  assert.ok(actor.water, 'the actor knows its water')
  const out = actorFieldState(new Float32Array(36), new Float32Array(36), actor, { world, eye: new Vector3(), camera, height: 844 })
  assert.equal(out[32], 7)
  // the surface 1.5 m over the actor's origin, in its frame (metres)
  assert.ok(Math.abs(out[23] - 1.5) < 1e-5, out[23])
  // sigma per actor unit: per metre times 0.1 world units a metre and no globe (a world unit is a metre)
  const s = waterSettings('dock', 'day').sigma
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(out[20 + i] - s[i] * 0.1) < 1e-6)
  assert.ok(Math.abs(Math.hypot(out[24], out[25], out[26]) - 1) < 1e-5, 'the sun is a direction')
  assert.ok(out[35] < 0.01, 'no glow by day')
  world.preset = { night: true }
  assert.ok(actorFieldState(new Float32Array(36), new Float32Array(36), actor, { world, eye: new Vector3(), camera, height: 844 })[35] > 0.99, 'glows at night')
})
