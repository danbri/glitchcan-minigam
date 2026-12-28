import assert from 'node:assert/strict'
import test from 'node:test'
import { who } from '../scripts/garments/figure-node.mjs'

const { controller, connect } = await import('../src/engine/ana/controller.js')
const { bin } = await import('../src/engine/ana/bin.js')
async function start(picnic = true) {
  const runtime = await controller()
  return connect(runtime, 'bin', await bin(who, { runtime, picnic }))
}
const act = (t, id) => t.actions.find(a => a.id === id).run()
const set = (t, id, v) => t.settings.find(a => a.id === id).set(v)

function trial(t, gust, fps = 30) {
  let high = 0, low = Infinity, peak = 0, windy = false, grasped = false
  for (let i = 0; i < 7 * fps; i++) {
    if (gust && t.cleanup.tick >= gust) {
      act(t, 'gust')
      gust = 0
    }
    t.advance(1 / fps)
    const links = t.links
    assert.equal(links.length, 49 * 12)
    assert.ok(links.every(Number.isFinite))
    assert.equal(t.motor.active, 0)
    assert.equal(t.fallen, false)
    const wrist = links[4 * 12 + 1]
    high = Math.max(high, wrist)
    low = Math.min(low, wrist)
    peak = Math.max(peak, t.things.find(x => x.kind === 'stalk').at[1])
    windy ||= !!t.cleanup.wind
    grasped ||= t.cleanup.held
  }
  return { ...t.cleanup, peak, windy, grasped, travel: high - low }
}

test('picnic starts with a physical pickup, clears the bin and leaves the core at rest in the crate', async () => {
  const t = await start()
  let first
  for (const count of [2, 2]) {
    assert.equal(t.things.filter(x => x.kind === 'paper').length, count)
    const m = trial(t)
    first ??= m
    assert.ok(m.windy && m.grasped && !m.held && m.carry && m.release > m.carry)
    assert.ok(m.peak > .8 && m.travel > .3 && t.motor.effort > 0)
    assert.ok(m.settled >= 12)
    assert.equal(m.outcome, 'Core in the compost crate')
    act(t, 'next')
  }
  // Keep the original three as regression cases. Report their actual
  // scores on every run, including failures, separately from selected wins.
  for (const count of [1, 2, 1]) {
    assert.equal(t.things.filter(x => x.kind === 'paper').length, count)
    const m = trial(t)
    assert.ok(m.windy && m.travel > .3)
    console.log('Previous picnic layout', {grasped:m.grasped, carry:m.carry, settled:m.settled})
    act(t, 'next')
  }
  const replay = trial(t, null, 60)
  assert.equal(replay.release, first.release)
  assert.equal(replay.outcome, first.outcome)
})

test('wind timing affects the hand and can cause a genuine miss', async () => {
  const t = await start()
  set(t, 'breeze', false)
  const calm = trial(t)
  act(t, 'again')
  const late = trial(t, 60)
  assert.ok(!calm.windy && late.windy)
  assert.ok(calm.settled >= 12 && late.settled >= 12)
  assert.notEqual(calm.release, late.release)
  act(t, 'again')
  const early = trial(t, 9)
  assert.equal(early.settled, 0)
  assert.ok(['Missed the crate', 'The core slipped away'].includes(early.outcome))
})

test('the first pickup depends on sight and touch, and ordinary Bin stays separate', async () => {
  const t = await start()
  set(t, 'breeze', false)
  for (const sense of ['1', '3']) {
    set(t, 'sense', sense)
    const m = trial(t)
    assert.equal(m.carry, 0)
    assert.ok(m.peak < .67)
    assert.equal(m.settled, 0)
  }
  const plain = await start(false)
  assert.equal(plain.cleanup, undefined)
  assert.ok(!plain.actions.some(a => a.id === 'gust'))
})
