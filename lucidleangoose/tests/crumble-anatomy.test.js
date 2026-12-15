import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compileField } from '../src/engine/field-program.js'
import { sexprToScene } from '../src/engine/lucid-sexpr.js'
import { createAnatomy, hill, forceLength, forceVelocity, eulerFromAxes } from '../src/engine/characters/anatomy.js'
import { crumbleBody, createCrumbleC, crumbleChannels, crumbleSignals, CRUMBLE_SIZE as L } from '../src/worlds/crumble-c-body.js'
import { Euler, Quaternion, Vector3 } from 'three'

const read = (name) => readFileSync(new URL('../public/wildlife/' + name, import.meta.url), 'utf8')

test('Hill muscle: peak at the optimal length, weaker when shortening fast, stronger when lengthening', () => {
  assert.equal(forceLength(1), 1)
  assert.ok(forceLength(0.6) < 0.5 && forceLength(1.4) < 0.5)
  assert.equal(forceVelocity(0), 1)
  assert.equal(forceVelocity(-1), 0)
  assert.ok(forceVelocity(-0.2) < 0.5 && forceVelocity(0.3) > 1.3)
  assert.equal(hill(0, 1, 0), 0)
  assert.ok(hill(0, 1.3, 0) > 0) // the passive element
})

test('eulerFromAxes turns +Y onto the axis in the field compiler’s YXZ order', () => {
  for (const axis of [[0.3, -0.9, 0.2], [1, 0, 0], [0, 0, -1], [0, 1, 0]]) {
    const [x, y, z] = eulerFromAxes(axis, [1, 0, 0]).map((d) => (d * Math.PI) / 180)
    const v = new Vector3(0, 1, 0).applyQuaternion(new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ')))
    const a = new Vector3(...axis).normalize()
    assert.ok(v.distanceTo(a) < 1e-6, axis.join())
  }
})

test('Crumble stands on four limbs held up only by contact forces and muscle torques', () => {
  const sim = createCrumbleC({ settle: 3 })
  const y = sim.trunk.y
  for (let i = 0; i < 120; i++) sim.step(1 / 60)
  // 12.5 to 14.5 m at the first build's 19 m; the body is now CRUMBLE_SIZE of that
  assert.ok(Math.abs(sim.trunk.y - y) < 0.1 * L && y > 12.5 * L && y < 14.5 * L)
  assert.ok(Math.abs(sim.trunk.pitch) < 0.15)
  const load = sim.limbs.reduce((s, l) => s + l.force[1], 0)
  assert.ok(Math.abs(load / (crumbleBody.trunk.mass * 9.81) - 1) < 0.1, 'contacts carry the weight')
  // with no muscle force at all the same body falls: movement and support come from the muscles
  const limp = createAnatomy({ ...crumbleBody, muscles: crumbleBody.muscles.map((m) => ({ ...m, fmax: 0 })) })
  for (let i = 0; i < 240; i++) limp.step(1 / 60)
  assert.ok(limp.trunk.y < y - L, 'only the passive joint limits catch a limp body')
})

test('the walk comes from the CPG: limbs alternate, the trunk stays up, muscles bulge, fat lags', () => {
  const sim = createCrumbleC({ settle: 2 })
  const ys = [],
    swing = new Set(),
    thick = [],
    lag = []
  const bic = sim.muscles.find((m) => m.name === 'bicL')
  const belly = sim.fat.find((f) => f.name === 'belly')
  for (let i = 0; i < 600; i++) {
    sim.step(1 / 60, { speed: 3.8 * Math.sqrt(L) })
    if (i < 240) continue
    ys.push(sim.trunk.y)
    for (const l of sim.limbs) if (!l.contact) swing.add(l.name)
    thick.push(bic.thick)
    lag.push(Math.hypot(belly.p[0] - belly.home[0], belly.p[1] - belly.home[1], belly.p[2] - belly.home[2]))
  }
  assert.ok(Math.min(...ys) > 12 * L && Math.max(...ys) < 15 * L)
  assert.equal(swing.size, 4, 'every limb lifts off in the walk')
  assert.ok(Math.max(...thick) / Math.min(...thick) > 1.03, 'the biceps changes thickness')
  assert.ok(Math.max(...lag) > 0.05 * L && Math.max(...lag) < 2 * L, 'the fat sways behind its anchor')
  assert.ok(sim.stats.ms < 20)
})

test('the near and far fields are portable and every channel comes from the body', () => {
  const near = JSON.parse(read('crumble.json')),
    far = JSON.parse(read('crumble-far.json'))
  assert.deepEqual(sexprToScene(read('crumble.sexpr')), near)
  assert.equal(near.meridianWorld, 'crumble')
  const sim = createCrumbleC({ settle: 1 })
  const ch = crumbleChannels(sim)
  for (const name of Object.keys(near.channels)) assert.ok(name in ch, name)
  const a = compileField(near),
    b = compileField(far)
  a.update(ch)
  b.update(ch)
  assert.ok(b.count < 0.45 * a.count && a.count <= 70)
  const s = crumbleSignals(sim)
  for (const k of ['leftFoot', 'rightHand', 'pelvis', 'chest', 'head', 'leftShoulder']) assert.equal(s[k].length, 3)
})
