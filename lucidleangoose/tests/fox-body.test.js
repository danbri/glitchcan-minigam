// The fox on the shared tetrapod (src/worlds/fox-body.js): its species table against the drawn field, its stance
// and gaits, the fight's moves as goals, the channels it gives the field in the duel and the encounter, and the
// anatomy panel read from the simulation. docs/fox-body-20261216.md; skill: skills/tetrapods/SKILL.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createMelee, createSparring, packRoster } from '../src/worlds/spar-physics.js'
import { sparDocument } from '../src/worlds/spar-body.js'
import { createFoxBody, FOX_REST, RED_FOX } from '../src/worlds/fox-body.js'

const still = (over = {}) => ({ position: new Vector3(), velocity: new Vector3(), speed: 0, size: 1, yaw: 0, look: 0, ...over })
const len = (v) => Math.hypot(v[0], v[1], v[2])
const run = (fb, seconds) => {
  for (let f = 0; f < seconds * 60; f++) fb.step(1 / 60)
}

test('the bones are the drawn fox: segment lengths from the field, paws under the joints when standing', () => {
  const fb = createFoxBody(still(), { seed: 2 })
  run(fb, 1)
  const fore = fb.sim.limbs.find((l) => l.name === 'foreL'),
    hind = fb.sim.limbs.find((l) => l.name === 'hindL')
  const d = (a, b) => Math.hypot(FOX_REST[a][1] - FOX_REST[b][1], FOX_REST[a][2] - FOX_REST[b][2])
  assert.ok(Math.abs(fore.segments[0].length - d('Shoulder', 'Elbow')) < 1e-3)
  assert.ok(Math.abs(hind.segments[1].length - d('Knee', 'Hock')) < 1e-3)
  // standing: the trunk near its rest height (0.337 m) and every drawn joint within 3 cm of the field's rest point
  assert.ok(fb.sim.trunk.y > 0.32 && fb.sim.trunk.y < 0.345, 'trunk ' + fb.sim.trunk.y)
  const c = fb.channels(Object.fromEntries(Object.entries(sparDocument(0).params).map(([k, v]) => [k, v.value])))
  for (const side of ['left', 'right'])
    for (const k of Object.keys(FOX_REST)) assert.ok(len(c[side + k]) < 0.03, `${side}${k} ${len(c[side + k]).toFixed(3)} m from rest`)
  // digitigrade: the third segment is the metacarpus or metatarsus, the paw's pad on the ground
  assert.equal(RED_FOX.fore.radius, FOX_REST.ForePaw[1])
})

test('stands and moves at the walk, trot and gallop without sinking or tipping', () => {
  const seen = new Set()
  for (const v of [0, 0.5, 1.2, 3]) {
    const fb = createFoxBody(still({ speed: v }), { seed: 3 })
    let ymin = 9,
      tilt = 0
    for (let f = 0; f < 360; f++) {
      fb.step(1 / 60)
      if (f < 120) continue
      ymin = Math.min(ymin, fb.sim.trunk.y)
      tilt = Math.max(tilt, Math.abs(fb.sim.trunk.pitch), Math.abs(fb.sim.trunk.roll))
    }
    seen.add(fb.goals.gait)
    assert.ok(ymin > 0.27, `v ${v}: trunk down to ${ymin.toFixed(3)} m`)
    assert.ok(tilt < 0.25, `v ${v}: tilt ${tilt.toFixed(2)} rad`)
  }
  assert.deepEqual([...seen].sort(), ['gallop', 'trot', 'walk'])
})

test('the moves are goals: crouch, the pounce in the air, rearing, a held paw, limp when flung', () => {
  const rest = createFoxBody(still(), { seed: 4 })
  run(rest, 1)
  const crouch = createFoxBody(still({ crouch: 1 }), { seed: 4 })
  run(crouch, 1)
  assert.ok(crouch.sim.trunk.y < rest.sim.trunk.y - 0.04, `crouch ${crouch.sim.trunk.y.toFixed(3)} vs ${rest.sim.trunk.y.toFixed(3)}`)
  const leap = createFoxBody(still({ leap: 1, position: new Vector3(0, 0.3, 0) }), { seed: 4 })
  run(leap, 0.5)
  assert.ok(leap.goals.airborne && leap.goals.stretch > 0.9)
  const fore0 = leap.sim.joints.find((j) => j.name === 'foreL0')
  assert.ok(fore0.angle > fore0.rest + 0.6, 'the fore limbs reach forward in the pounce: ' + fore0.angle.toFixed(2))
  const rear = createFoxBody(still({ rear: 1 }), { seed: 4 })
  run(rear, 1.5)
  assert.ok(rear.sim.trunk.pitch < -0.15, 'rearing lifts the front: pitch ' + rear.sim.trunk.pitch.toFixed(2))
  const held = createFoxBody(still({ mode: 'held', caught: 1, grabSide: 1, size: 4 }), { seed: 4 })
  run(held, 1.5)
  const paw = held.sim.limbs.find((l) => l.name === 'foreL').end
  assert.ok(paw[1] > 0.15 && paw[2] > 0.25, 'the held paw is up and forward: ' + paw.map((x) => x.toFixed(2)))
  const flung = createFoxBody(still({ mode: 'thrown', tumble: 1, position: new Vector3(0, 2, 0) }), { seed: 4 })
  run(flung, 0.5)
  assert.ok(flung.goals.limp > 0.7 && flung.body.reflex < 0.5 * 40)
})

function fight(duel, seconds) {
  const sim = duel ? createSparring() : createMelee(packRoster(7))
  const foxes = duel ? sim.actors : sim.foxes
  const params = foxes.map((_, i) => Object.fromEntries(Object.entries(sparDocument(i % 3 === 1 ? 1 : 0).params).map(([k, v]) => [k, v.value])))
  foxes.forEach((_, i) => sim.setParams?.(i, params[i]))
  const bodies = foxes.map((f, i) => createFoxBody(f, { seed: i + 1 }))
  const worst = {},
    gaits = new Set()
  let sunk = 0,
    n = 0
  for (let f = 0; f < seconds * 60; f++) {
    sim.step(1 / 60)
    foxes.forEach((fox, i) => {
      bodies[i].step(1 / 60)
      const c = bodies[i].channels(params[i])
      for (const side of ['left', 'right'])
        for (const k of ['ForePaw', 'Wrist', 'Elbow', 'HindPaw', 'Hock', 'Knee']) {
          const v = len(c[side + k])
          assert.ok(Number.isFinite(v), k)
          worst[k] = Math.max(worst[k] ?? 0, v)
          if ((k === 'ForePaw' || k === 'HindPaw') && !bodies[i].goals.airborne && c[side + k][1] + FOX_REST[k][1] < -0.008) sunk++
        }
      for (const k of ['pelvis', 'chest', 'neck']) worst[k] = Math.max(worst[k] ?? 0, len(c[k]))
      gaits.add(bodies[i].goals.gait)
      n++
    })
  }
  return { worst, sunk: sunk / n, gaits, bodies }
}
// the limits of tests/fox-pack-anatomy.test.js (the sparring fox's metres)
const LIMITS = { pelvis: 0.3, chest: 0.3, neck: 0.85, ForePaw: 0.5, Wrist: 0.5, Elbow: 0.45, HindPaw: 0.5, Hock: 0.5, Knee: 0.45 }

test('the duel and the encounter: the bones drive the field, in bounds, paws on the ground', () => {
  for (const duel of [true, false]) {
    const { worst, sunk, gaits, bodies } = fight(duel, 30)
    for (const [k, limit] of Object.entries(LIMITS)) assert.ok(worst[k] < limit, `${duel ? 'duel' : 'pack'} ${k} ${worst[k].toFixed(3)} (limit ${limit})`)
    assert.ok(sunk < 0.01, `paws below the ground ${(100 * sunk).toFixed(2)} % of frames`)
    assert.ok(gaits.size >= 2, [...gaits].join())
    // the anatomy panel: the simulation's own parts (not an adapter)
    const s = bodies[0].anatomy({ id: 'redFox', name: 'Fox 1', size: duel ? 1 : 4 })
    assert.equal(s.muscles.length, 4 * 8 + 5, 'eight muscles a limb (six on the hinges, an abductor and an adductor) and five of the neck')
    assert.ok(s.bones.some((b) => b.name === 'Left upper arm') && s.bones.some((b) => b.id === 'skull'))
    assert.ok(s.joints.every((j) => j.angle >= j.lo - 0.3 && j.angle <= j.hi + 0.3), 'joints near their limits')
    assert.ok(s.muscles.some((m) => m.activation > 0.1), 'muscles work')
    assert.equal(s.extra.size, duel ? 1 : 4)
  }
})
