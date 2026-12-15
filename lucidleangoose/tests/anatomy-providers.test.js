// The anatomy providers beyond Crumble (docs/anatomy-panel-20261215.md, "More characters"): the jellyfish,
// Parkie and the near person of a crowd; and the ruffled membrane of the jellyfish's oral arms.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createJellyfish, JELLY_LABELS } from '../src/worlds/jellyfish.js'
import { parkieAnatomy } from '../src/worlds/parkie-anatomy.js'
import { createParkieMind } from '../src/worlds/parkie-mind.js'
import { JOINT_LIMITS } from '../src/worlds/parkie-pose.js'
import { rateMemo } from '../src/engine/characters/anatomy-rig.js'
import { anatomySummary, layerName, layersOfState, partsOf } from '../src/engine/characters/anatomy-view.js'
import { personAnatomy } from '../src/engine/characters/person-anatomy.js'
import { bodyParams, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { createCharacters, placeIndex } from '../src/engine/characters/system.js'
import { createBodies } from '../src/engine/characters/body.js'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'

const within = (j, eps = 1e-6) => j.socket === 'fixed' || (j.angle >= j.lo - eps && j.angle <= j.hi + eps)

test('jellyfish: ring muscle with direction, mesoglea sectors, two volumes, chains and sockets', () => {
  const jelly = createJellyfish()
  for (let i = 0; i < 125; i++) jelly.step(1 / 60) // into the second pulse
  const s = jelly.anatomy()
  assert.equal(s.character, 'jellyfish')
  assert.equal(s.muscles.length, 32, 'the coronal ring: 32 segments')
  for (const m of s.muscles) {
    assert.ok(m.activation >= 0 && m.activation <= 1, m.id)
    assert.ok(m.fmax > 0 && m.length > 0 && m.rest_length > 0, m.id)
    // the direction of contraction: a unit vector along the ring (tangent, horizontal in the bell's frame)
    assert.equal(m.direction.length, 3)
    assert.ok(Math.abs(Math.hypot(...m.direction) - 1) < 1e-3, m.id)
  }
  assert.ok(s.muscles.some((m) => m.activation > 0.05), 'the ring contracts in a pulse')
  assert.equal(s.fat.length, 4, 'four mesoglea sectors (the shape-matching clusters)')
  assert.deepEqual(s.volumes.map((v) => v.id).sort(), ['volume.cavity', 'volume.mesoglea'])
  for (const v of s.volumes) assert.ok(v.rest_volume > 0 && v.volume > 0 && Math.abs(v.ratio - 1) < 0.5, v.id)
  assert.ok(s.bones.filter((b) => /^t\d/.test(b.id)).length >= 24, 'tentacle chain links')
  assert.ok(s.bones.some((b) => /^a\d/.test(b.id)), 'oral arm axes')
  assert.equal(s.joints.length, 24, 'one socket at each tentacle root')
  for (const j of s.joints) assert.ok(j.hi > 0 && j.hi < Math.PI, j.id)
  assert.deepEqual(layersOfState(s), ['bones', 'fat', 'muscles', 'joints'])
  assert.equal(layerName(s, 'muscles'), JELLY_LABELS.muscles)
  assert.equal(layerName(s, 'fat'), 'Mesoglea')
  const sum = anatomySummary(s, { kinds: ['muscles', 'fat'] })
  assert.ok(sum.volumes && sum.volumes.length === 2, 'the summary lists the volume constraints')
  assert.ok(sum.layer_names && sum.extra && sum.extra.pulse_hz > 0)
  assert.ok(partsOf(s).some((p) => p.kind === 'volume'))
})

test('Parkie: joints with limits that contain every pose of both tempers, actuators with state, the limp', () => {
  for (const temper of ['cranky', 'deranged']) {
    const mind = createParkieMind({ home: { x: 0, z: 0, yaw: 0 }, seed: 7, temper })
    const memo = rateMemo()
    let t = 0
    for (let i = 0; i < 60 * 40; i++) {
      t += 1 / 60
      mind.step(1 / 60, { arrivals: i % 600 === 0 ? [{ id: 'cab' }] : [], passing: [], people: i % 900 < 300 ? [{ x: 1.5, z: 1 }] : [] })
      if (i % 400 === 0) mind.steer({ cue: ['whack', 'wave', 'block', 'grumble'][(i / 400) % 4] }, 3)
      if (i % 6) continue
      const s = parkieAnatomy(mind.pose(t), { time: t, memo })
      for (const j of s.joints) assert.ok(within(j, 1e-3), `${temper} ${j.id} ${j.angle} in [${j.lo}, ${j.hi}]`)
      for (const m of s.muscles) {
        assert.ok(m.activation >= 0 && m.activation <= 1, m.id)
        assert.equal(m.drive, 'actuator')
      }
    }
  }
  // walking: the cabinet lurches onto the strut while the good foot swings, once a stride
  let lurched = 0
  for (let d = 0; d < 2 * 0.64; d += 0.02) if (parkieAnatomy({ distance: d, speed: 0.6 }).extra.limp.lurch > 0.2) lurched++
  assert.ok(lurched > 4 && lurched < 50, String(lurched))
  const s = parkieAnatomy({ distance: 0.64 * 0.8, speed: 0.6 }, { time: 1 })
  assert.equal(layerName(s, 'muscles'), 'Actuators')
  assert.deepEqual(layersOfState(s), ['bones', 'muscles', 'joints'])
  assert.ok(s.muscles.some((m) => m.drawn === false), 'the rotary drives are listed, not drawn')
  assert.equal(s.extra.limp.good_foot, 'swinging')
  assert.ok(s.extra.limp.lurch > 0)
  assert.deepEqual(Object.keys(JOINT_LIMITS).sort(), ['caster', 'elbow', 'hip', 'knee', 'roll', 'shoulder'])
})

test('people: the near person has a skeleton, and walk, sit, talk and browse poses stay in the joint limits', () => {
  const b = bodyParams(3)
  const pose = new Float32Array(JOINT_COUNT * 3)
  const memo = rateMemo()
  const states = []
  for (let i = 0; i < 120; i++) {
    const t = i / 30
    for (const s of [{ walk: 1, speed: 1.6, phase: t * 0.9 }, { sit: 1, seat: 0.46 }, { talk: 1, gesture: 0.8, t }, { browse: 1, t }, { walk: 1, speed: 1, phase: t * 0.6, carry: 1 }]) {
      poseInto(pose, b, { t, ...s })
      states.push(personAnatomy({ pose, body: b, id: 7, lod: 'near' }, { memo, time: t }))
    }
  }
  for (const s of states) for (const j of s.joints) assert.ok(within(j, 1e-3), `${j.id} ${((j.angle * 180) / Math.PI).toFixed(1)}`)
  const s = states[0]
  assert.equal(s.character, 'crowd')
  assert.ok(s.bones.length >= 12 && s.joints.length === 11)
  assert.deepEqual(layersOfState(s), ['bones', 'joints'])
  assert.equal(s.extra.level, 'near')
})

test('the crowd provider follows a near person and costs nothing while the panel is off', () => {
  const world = {}
  const list = [{ id: 'home:a', kind: 'home', x: -300, z: 0, door: true }]
  for (let i = 0; i < 40; i++) list.push({ id: 'spot:' + i, kind: 'spot', x: i * 5, z: 0 })
  const sys = createCharacters({ count: 60, seed: 8, places: placeIndex(list, { x0: -10, z0: -10, x1: 210, z1: 10 }), startHour: 13, hoursPerSecond: 0 })
  for (let f = 0; f < 10; f++) sys.update(1 / 60, { eye: [0, 1.7, -3], pxPerM: 1600 })
  const bodies = createBodies(sys, { world })
  const prov = world.anatomy.get('crowd')
  assert.ok(prov, 'registered as crowd')
  assert.equal(prov.clock.fixed, true, 'on the crowd’s clock')
  let reads = 0
  const read = prov.read
  // panel off: frame() returns before any read and no inner field is built
  const before = prov.state
  for (let i = 0; i < 5; i++) bodies.update({ dt: 1 / 60 })
  assert.equal(prov.state, before)
  assert.equal(prov.inner, null)
  // panel on: the near person largest on screen, ghosted through its slot flag
  const s = read()
  reads++
  assert.ok(reads === 1 && s.joints.length === 11)
  const near = sys.people.filter((p) => p.lod === 'near' && !p.indoors)
  assert.ok(near.length > 0, 'someone near')
  const big = near.reduce((a, p) => (p.px > a.px ? p : a))
  assert.equal(s.extra.person, big.id)
  prov.apply({ skin: 'ghost', layers: [] })
  assert.equal(big.ghost, true)
  prov.apply({ skin: 'off', layers: [] })
  assert.equal(big.skinOff, true)
  prov.apply({ skin: 'solid', layers: [] })
  assert.ok(!big.ghost && !big.skinOff)
  bodies.dispose()
  assert.equal(world.anatomy.has('crowd'), false)
})

test('the ruffled membrane: a thick folded sheet, its CPU distance consistent and inside its bound', () => {
  const doc = (ruffle) => ({
    fieldVersion: 1,
    root: { type: 'membrane', id: 'm', params: { a: [0, 0, 0], b: [0, 1, 0], c: [0.6, 0.5, 0], thickness: 0.02, ruffle, folds: 5 } },
  })
  const flat = compileField(doc(0))
  const ruffled = compileField(doc(0.08))
  // a fold leaves the plane: points off the flat sheet that lie on the ruffled one
  let differ = 0
  for (let i = 0; i < 200; i++) {
    const p = new Vector3(Math.random() * 0.6, Math.random(), (Math.random() - 0.5) * 0.3)
    const a = sampleField(flat, p),
      b = sampleField(ruffled, p)
    if (Math.abs(a - b) > 0.01) differ++
    // the bound: the ruffled distance never exceeds the flat one by more than the amplitude
    assert.ok(b >= a - 0.08 - 1e-4, `${b} vs ${a}`)
  }
  assert.ok(differ > 20, 'the edge is ruffled')
  // a safe march: within the distance the field reports at a point there is no surface (a lower bound; the outer
  // slab is a cheaper, smaller bound far from the sheet, so the value may jump, but never over the true distance)
  let rnd = 1
  const r = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (let i = 0; i < 300; i++) {
    const p = new Vector3(Math.random() * 0.6, Math.random(), (Math.random() - 0.5) * 0.4)
    const d = sampleField(ruffled, p)
    if (d <= 0.002) continue
    for (let k = 0; k < 20; k++) {
      const q = new Vector3(r(), r(), r()).normalize().multiplyScalar(0.97 * d * Math.abs(r())).add(p)
      assert.ok(sampleField(ruffled, q) > -1e-4, `inside at ${q.toArray()} within ${d} of ${p.toArray()}`)
    }
  }
})
