import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import gull from '../public/wildlife/gull.json' with { type: 'json' }
import { gullPose } from '../src/worlds/gull-pose.js'
import { gullPerch } from '../src/worlds/gull-footing.js'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { bipedFooting, chooseStep, runnerFooting } from '../src/engine/biped-footing.js'
import {
  humanFooting, humanRunnerFooting, lucidSupports, requestFooting, roomField,
} from '../src/engine/muscle-footing.js'
import { LINK, person } from '../src/engine/characters/muscle-body/model.js'
import { createPerson, createRoom, PHASE } from '../src/engine/characters/muscle-body/solve.js'

const deck = (end, round = 0) => compileField({
  fieldVersion: 1, channels: { edge: end - 1 },
  root: { type: 'box', params: { size: [1, 0.1, 1], round }, transform: { translate: ['edge', -0.1, 0] } },
})
const step = (x) => ({ leg: 0, x, y: 0, z: 0.09, next: { leg: 1, x: 2 * x, y: 0, z: -0.09 } })

test('A running preview composes with different foot plans and never waives a missing pad', () => {
  const tiny = bipedFooting([[[0, 0]], [[0, 0]]]), fast = runnerFooting(tiny)
  const sample = roomField(lucidSupports(deck(0.48)))
  const options = [0.4, 0.3, 0.2, 0.15].map(step)
  assert.deepEqual([tiny, humanFooting, fast, humanRunnerFooting].map(
    (skill) => chooseStep(skill, sample, options)?.x), [0.4, 0.3, 0.2, 0.15])
  for (const [base, trained] of [[tiny, fast], [humanFooting, humanRunnerFooting]]) {
    assert.equal(trained(sample, { ...step(0.1), next: null }), false)
    assert.equal(trained(sample, { ...step(0.1), next: step(0.1) }), false)
    for (const candidate of options) if (trained(sample, candidate)) {
      assert.ok(base(sample, candidate))
      assert.ok(base(sample, candidate.next))
    }
  }
  assert.throws(() => bipedFooting([[], []]))
  assert.equal(chooseStep(fast, sample, []), null)
})

test('Signed distance and the outward normal matter, including at walls and undersides', () => {
  const floor = { kind: 'ground' }
  const wall = { kind: 'box', half: [0.2, 1, 1], at: [0.2, 0, 0] }
  const centre = bipedFooting([[[0, 0]], [[0, 0]]])
  for (const shapes of [[wall], [floor, wall], [wall, floor], [], [{ ...wall, at: [0, 1, 0] }]])
    assert.equal(centre(roomField(shapes), step(0)), false)
  for (const y of [NaN, 0.01, -0.01]) assert.equal(centre(roomField([floor]), { ...step(0), y }), false)
  // With a quarter turn, one side of the foot extends beyond the ledge.
  for (const hit of [null, { distance: null, ny: 1 }, { distance: 0, ny: '1' }])
    assert.equal(centre(() => hit, step(0)), false)
  const ledge = roomField(lucidSupports(deck(0.02)))
  assert.ok(centre(ledge, { ...step(0), yaw: Math.PI / 2 }))
  assert.ok(!humanFooting(ledge, { ...step(0), yaw: Math.PI / 2 }))
})

test('The room and Lucid read the same rounded, rotated geometry. Edits change support', () => {
  const p = deck(0.48, 0.025)
  const before = lucidSupports(p)
  p.update({ edge: -0.8 })
  assert.ok(humanFooting(roomField(before), step(0.15)))
  assert.ok(!humanFooting(roomField(lucidSupports(p)), step(0.15)))
  const turned = compileField({ fieldVersion: 1, root: {
    type: 'box', params: { size: [0.5, 0.1, 0.6], round: 0.04 },
    transform: { rotate: [0, 33, 0], translate: [0.1, -0.1, -0.12] },
  } })
  assert.notEqual(turned.groups[0].shapes[0].quat.y, 0)
  for (const field of [p, turned]) {
    const query = roomField(lucidSupports(field))
    for (const x of [-0.4, 0, 0.19, 0.2, 0.6])
      for (const y of [-0.1, -0.01, 0, 0.15])
        for (const z of [-0.7, 0, 0.4, 1.1])
          assert.ok(Math.abs(query(x, y, z).distance - sampleField(field, new Vector3(x, y, z))) < 1e-10)
  }
  assert.throws(() => lucidSupports(compileField({ fieldVersion: 1, root: { type: 'sphere' } })))
  assert.throws(() => lucidSupports({ groups: [{ op: 'subtract', shapes: [] }] }), /subtract/)
})

test('Both feet use the same choice. No support, no request. The muscles produce touchdown', (t) => {
  const model = person()
  for (const [leg, end, stride] of [[0, 1, 0.22], [0, 0.48, 0.15], [1, 0.35, 0.085], [1, 0.23, null]]) {
    const actor = createPerson(model)
    const room = createRoom({ people: [actor], shapes: lucidSupports(deck(end)) })
    const ask = () => requestFooting(room, actor, { leg, strides: [3, 0.22, 0.15, 0.085], preview: true })
    assert.equal(ask(), null) // no pressure data yet
    for (let i = 0; i < 80; i++) room.step()
    const before = actor.q.slice(), chosen = ask()
    assert.equal(chosen?.stride ?? null, stride)
    assert.deepEqual(actor.q, before)
    if (!stride) {
      assert.equal(actor.stepper.phase, PHASE.quiet)
      continue
    }
    assert.equal(ask(), null) // already shifting weight
    const foot = leg ? LINK.footLeft : LINK.foot
    let airborne = false, firstLoad = null, peak = 0
    for (let tick = 1; tick <= 240; tick++) {
      room.step()
      const ankle = actor.kin.p[foot]
      const load = actor.touch.reduce((a, c) => a + (c.foot === leg ? c.load : 0), 0)
      if (load === 0 && ankle[1] > 0.1) airborne = true
      if (airborne && load > 30 && Math.abs(ankle[0] - chosen.x) < 0.025) {
        firstLoad ??= { tick, x: ankle[0] }
        peak = Math.max(peak, load)
      }
    }
    assert.ok(firstLoad && !actor.tumble)
    // Record retraction without making the current recovery reflex a requirement.
    t.diagnostic(`edge ${end} m, first load tick ${firstLoad.tick} at x ${firstLoad.x.toFixed(4)} m, peak ${peak.toFixed(1)} N, x at 1 s ${actor.kin.p[foot][0].toFixed(4)} m`)
  }
})

test('The Wharf gull inherits the same test with the six toe tips of its Lucid model', () => {
  const bird = compileField(gull)
  bird.update(gullPose({ fold: 1 }))
  const perch = gullPerch(bird)
  const sample = roomField(lucidSupports(deck(0.48)))
  const options = [0.48, 0.46, 0.3, 0.15].map(step)
  assert.deepEqual([perch, humanFooting, humanRunnerFooting].map(
    (skill) => chooseStep(skill, sample, options)?.x), [0.46, 0.3, 0.15])
  // Rotate the bird so its left or right toes alone overhang the edge.
  for (const yaw of [-Math.PI / 2, Math.PI / 2]) {
    assert.ok(!perch(sample, { ...step(0.46), yaw }))
    assert.ok(perch(sample, { ...step(0.4), yaw }))
  }
  bird.update(gullPose({ fold: 0 }))
  assert.throws(() => gullPerch(bird), /standing toes/)
})

test('A preview grants no future contact when the deck vanishes during swing', () => {
  const actor = createPerson(person())
  const room = createRoom({ people: [actor], shapes: lucidSupports(deck(0.48)) })
  const sample = roomField(room.shapes)
  for (let i = 0; i < 80; i++) room.step()
  const choice = requestFooting(room, actor, { leg: 0, strides: [0.15], preview: true })
  assert.ok(choice && humanRunnerFooting(sample, choice))
  for (let i = 0; i < 74; i++) room.step()
  assert.equal(actor.stepper.phase, PHASE.swing)
  assert.ok(actor.touch.some((c) => c.foot === 1 && c.load > 0))
  const height = actor.kin.com[1]
  room.shapes.splice(0)
  assert.ok(!humanRunnerFooting(sample, choice))
  for (let i = 0; i < 120; i++) {
    room.step()
    assert.equal(actor.touch.length, 0)
  }
  assert.ok(actor.kin.com[1] < height - 0.8)
})
