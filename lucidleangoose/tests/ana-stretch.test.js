import assert from 'node:assert/strict'
import test from 'node:test'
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
    assert.equal(joints.length, 46)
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
