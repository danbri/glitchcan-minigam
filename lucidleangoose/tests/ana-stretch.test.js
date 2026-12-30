import assert from 'node:assert/strict'
import test from 'node:test'
import contact from '../src/engine/characters/muscle-body/scapular-contact.json' with { type: 'json' }
import { who } from '../scripts/garments/figure-node.mjs'

const { push } = await import('../src/engine/ana/push.js')
const { connect, controller } = await import('../src/engine/ana/controller.js')
const lesson = (options) => push(who, { walk: true, drill: 'flow', ...options })
const tick = (t, n) => t.advance((n * Math.sqrt(who.len)) / 240)

test('one unbroken flow moves both arms, bends both legs and earns the next level', async () => {
  const t = await lesson({ level: 5 })
  const height = t.links[1]
  const seen = new Set()
  for (let i = 0; i < 460 && t.lesson.reps < 3; i++) {
    tick(t, 8)
    assert.ok(!t.fallen && t.links.every(Number.isFinite))
    const { joints } = t.handAnatomy((b) => t.links.slice(12 * b, 12 * b + 3))
    // Two 23-axis hands, six carpal/arch axes and two axes per girdle.
    assert.equal(joints.length, 56)
    const angles = new Map(joints.map(joint => [joint.id, joint.angle]))
    for (const [side, planes] of contact.sides.entries()) {
      const elevation = angles.get('hinge' + (78 + side))
      const upward = angles.get('hinge' + (80 + side))
      for (const [slope, intercept] of planes)
        assert.ok(elevation + slope * upward >= intercept - 5e-5)
    }
    for (const base of [0, 23])
      assert.ok(Math.hypot(joints[base + 1].angle, joints[base + 2].angle) < 0.57)
    const { phase, name } = t.lesson
    if (phase !== 'Hold') continue
    const at = (b, axis) => t.links[12 * b + axis]
    const star = name === 'Star stretch'
    const axis = star ? 2 : 0
    const right = at(4, axis) - at(2, axis)
    const left = (at(33, axis) - at(8, axis)) * (star ? -1 : 1)
    if (Math.min(right, left) > 0.45 && (name !== 'Chair squat' || height - t.links[1] > 0.03))
      seen.add(name)
  }
  assert.deepEqual([...seen], ['Star stretch', 'Forward reach', 'Chair squat'])
  assert.equal(t.lesson.passed, 3)
  assert.equal(t.lesson.level, 1)
  assert.match(t.says, /3\/3 passed/)
  t.actions.find((a) => a.id === 'walk').run()
  assert.equal(t.lesson, null)
  tick(t, 240)
  assert.ok(!t.fallen)
})

test('a seeded shove replays independently of the display rate and stops with muscle control', async () => {
  const t = await lesson({ drill: 'reach', level: 4, seed: 26, sensed: false })
  for (let i = 0; i < 123; i++) tick(t, 8)
  assert.equal(t.lesson.reps, 1)
  const reference = t.links.slice()
  t.again()
  for (let i = 0; i < 246; i++) tick(t, 4)
  assert.deepEqual(t.links, reference)
  t.settings.find((s) => s.id === 'gust').set('0')
  tick(t, 984)
  assert.notDeepEqual(t.links, reference)
  t.settings.find((s) => s.id === 'limp').run()
  tick(t, 240)
  assert.equal(t.lesson, null)
  assert.equal(t.says, 'Muscles off')
})

test('extra time earns credit only when the body actually steadies', async () => {
  for (const [drill, sensed, expected] of [
    ['reach', false, 0],
    ['reach', true, 1],
    ['chair', true, 0],
  ]) {
    const t = await lesson({ drill, sensed, level: 4, seed: 304000 })
    tick(t, 1200)
    assert.equal(t.lesson.reps, 1)
    assert.equal(t.lesson.passed, expected)
    assert.ok(!t.fallen)
  }
})

test('paced flow senses its tempo before moving and works under a changed load', async () => {
  const a = await lesson({ drill: 'paced', seed: 38, level: 3 })
  const change = (id, value) => a.settings.find(s => s.id === id).set(value)
  assert.equal(a.lesson.phase, 'Sense pace')
  assert.equal(a.lesson.cue, 'No cue')
  tick(a, 168)
  const cue = a.lesson.cue
  assert.notEqual(cue, 'No cue')
  assert.equal(a.lesson.phase, 'Lift')
  assert.ok(a.lesson.rise >= 0.875 && a.lesson.rise <= 1.625)
  tick(a, 140)
  const reference = a.links.slice()
  a.again()
  for (let i = 0; i < 77; i++) tick(a, 4)
  assert.deepEqual(a.links, reference)
  change('cue', '3')
  tick(a, 168)
  assert.equal(a.lesson.cue, 'No cue')
  assert.equal(a.lesson.rise, 1.25)
  change('cue', '0')
  change('sleeves', 0.75)
  tick(a, 308)
  assert.equal(a.lesson.cue, cue)
  assert.notDeepEqual(a.links, reference)
  const durations = new Set()
  for (let i = 0; i < 450 && a.lesson && a.lesson.reps < 3; i++) {
    tick(a, 12)
    if (a.lesson?.phase === 'Hold') durations.add(a.lesson.rise)
    if (a.lesson && a.lesson.reps > 0) assert.ok(a.lesson.lastTimingError <= 0.05)
  }
  assert.ok(!a.fallen && a.lesson.reps === 3 && durations.size > 1)
  change('drill', 'flow')
  assert.equal(a.lesson.phase, 'Lift')
})

test('paced exercise responds to the sensed pair before timeout and grades both wrists', async () => {
  const runtime = await controller()
  const t = connect(runtime, 'push', await lesson({ runtime, drill: 'paced', quick: true, seed: 38, level: 3 }))
  const run = () => {
    let i = 0
    while (i < 168 && t.lesson.phase === 'Sense pace') {
      tick(t, 1)
      i++
    }
    return i
  }
  assert.ok(run() < 168)
  assert.notEqual(t.lesson.cue, 'No cue')
  assert.equal(t.lesson.lastResponse, null)
  for (let i = 0; i < 220 && !t.lesson.reps; i++) tick(t, 8)
  assert.equal(t.lesson.reps, 1)
  assert.ok(t.lesson.lastResponse > 0 && t.lesson.lastResponse < t.lesson.lastReach)
  assert.ok(t.motor.ticks > 0 && t.motor.effort > 0)
  assert.match(t.says, /5 cm in [0-9]+ ms/)
  const quick = t.lesson.lastResponse
  t.settings.find(s => s.id === 'cue').set('3')
  assert.equal(run(), 168)
  assert.equal(t.lesson.cue, 'No cue')
  for (let i = 0; i < 220 && !t.lesson.reps; i++) tick(t, 8)
  assert.ok(t.lesson.lastResponse > quick)
  t.settings.find(s => s.id === 'cue').set('0')
  t.settings.find(s => s.id === 'quick').set(false)
  assert.equal(run(), 168)
  assert.notEqual(t.lesson.cue, 'No cue')
  t.leaveMotor()
  t.close()
})

test('one motor carries both transfers, dance, shadowboxing and steps through a circuit', async () => {
  const runtime = await controller()
  const t = connect(runtime, 'push', await lesson({ runtime, drill: 'circuit', seed: 38 }))
  const stages = []
  const at = (body, axis) => t.links[12 * body + axis]
  const bilateral = [0, 0]
  let previous = t.motor.ticks
  for (let n = 0; n < 1900 && stages.length < 8; n++) {
    const id = t.lesson.id
    tick(t, 8)
    assert.ok(!t.fallen && t.links.every(Number.isFinite))
    assert.equal(t.motor.ticks - previous, 8)
    previous = t.motor.ticks
    if (id === 3 || id === 4) {
      // Independent link samples, outward on the loaded side and forward on the other.
      const r = id === 3 ? at(4, 2) - at(2, 2) : at(4, 0) - at(2, 0)
      const l = id === 4 ? at(8, 2) - at(33, 2) : at(33, 0) - at(8, 0)
      bilateral[id - 3] = Math.max(bilateral[id - 3], Math.min(r, l))
    }
    if (t.lesson.reps > stages.length) stages.push({ ...t.lesson, completedId: id })
  }
  assert.deepEqual(stages.map(r => r.completedId), [0, 1, 2, 3, 4, 5, 6, 7])
  assert.ok(bilateral.every(distance => distance >= 0.45))
  for (const i of [0, 1]) {
    assert.ok(stages[i + 3].lastRecovery >= 0.25 && stages[i + 3].lastRecovery <= 1.2)
    assert.ok(stages[i + 3].lastSupport[i] >= 0.57)
    for (const k of [5, 6, 7]) assert.ok(stages[k].lastCycles[i] >= 1)
  }
  assert.ok(stages[7].lastDistance > 0.1)
  assert.equal(t.lesson.id, 0)
  t.leaveMotor()
  t.close()
})

test('queueing a different skill waits for the hold, without restarting the body', async () => {
  const t = await lesson({ drill: 'circuit', seed: 38 })
  const next = t.settings.find(s => s.id === 'nextMove')
  tick(t, 360)
  const before = t.links.slice()
  next.set('7')
  assert.equal(next.get(), '7')
  assert.deepEqual(t.links, before)
  assert.equal(t.lesson.id, 0)
  for (let i = 0; i < 220 && !t.lesson.reps; i++) tick(t, 8)
  assert.equal(t.lesson.reps, 1)
  assert.equal(t.lesson.name, 'Shadowbox')
  assert.equal(next.get(), '0')
  assert.equal(t.lesson.phase, 'Sense pace')
  t.close()
})
