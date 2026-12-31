import assert from 'node:assert/strict'
import test from 'node:test'
import { who } from '../scripts/garments/figure-node.mjs'

const { controller, connect } = await import('../src/engine/ana/controller.js')
async function start(runtime, name, respond = false) {
  const skill = (await import('../src/engine/ana/' + name + '.js'))[name]
  return connect(runtime, name, await skill(who, { runtime }), { respond })
}
const tick = (t, n) => t.advance(n * Math.sqrt(who.len) / 240)
const setting = (t, id) => t.settings.find(x => x.id === id)

test('one runtime can switch skills, retaining motor history without stale lights', async () => {
  const w = await controller()
  let memory
  for (const name of ['push', 'dance', 'bin', 'pick', 'hands', 'face', 'push']) {
    const t = await start(w, name)
    if (memory) {
      for (const k of ['ticks', 'command', 'effort']) assert.equal(t.motor[k], memory[k], name + ' ' + k)
    }
    assert.deepEqual(t.motor.seen, [0, 0])
    assert.equal(t.motor.active, 0)
    const count = t.things.length
    if (name !== 'hands') {
      setting(t, 'react').set('1')
      assert.equal(t.things.length, count + 2)
    } else assert.equal(setting(t, 'react'), undefined)
    if (name === 'bin' || name === 'pick') setting(t, 'highlight').set(true)
    const first = t.motor.ticks
    for (let i = 0; i < 20; ++i) tick(t, 8)
    assert.equal(t.links.length, 49 * 12)
    assert.ok(t.links.every(Number.isFinite))
    assert.ok(t.motor.ticks > first && t.motor.effort > 0, name)
    memory = t.motor
    t.leaveMotor()
    t.close?.()
  }
})

test('each arm responds to its delayed pixels and masking leaves the control motion intact', async () => {
  const active = await start(await controller(), 'push', true)
  const masked = await start(await controller(), 'push', true)
  const baseline = await start(await controller(), 'push')
  assert.equal(active.from.whole[0], 0)
  setting(masked, 'react').set('2')
  const forward = (t, side) => t.links[[4, 33][side]*12] - t.links[[2, 8][side]*12]
  const sides = new Set()
  for (let i = 0; i < 8 && sides.size < 2; ++i) {
    let onset, side, detected, peak = 0
    for (let k = 0; k < 520; ++k) {
      for (const t of [active, masked, baseline]) tick(t, 1)
      const m = active.motor
      if (m.active && onset == null) { onset = k; side = m.active - 1 }
      assert.equal(masked.motor.active, m.active)
      if (onset != null && k - onset < 136) {
        if (m.seen[side] && detected == null) detected = k - onset
        peak = Math.max(peak, forward(active, side) - forward(masked, side))
      }
      if (k % 16 === 0) {
        assert.deepEqual(masked.motor.response, [0, 0])
        assert.deepEqual(masked.links, baseline.links)
        assert.ok(!active.fallen)
      }
    }
    assert.ok(detected >= 12 && detected <= 15, String(detected))
    assert.ok(peak > 0.1, String(peak))
    sides.add(side)
  }
  assert.equal(sides.size, 2)
})

test('response is independent of display frame batching', async () => {
  const a = await start(await controller(), 'push', true)
  const b = await start(await controller(), 'push', true)
  for (let i = 0; i < 30; ++i) { tick(a, 8); tick(b, 3); tick(b, 5) }
  assert.deepEqual(a.motor, b.motor)
  assert.deepEqual(a.links, b.links)
})

test('additional feedback uses prior visual input and cannot act through a mask', async () => {
  const drive = async masked => {
    const w = await controller()
    const t = await start(w, 'push', true)
    if (masked) setting(t, 'react').set('2')
    const ptr = w.motor_config(0, masked ? 2 : 1, 38, 0)
    assert.equal(w.motor_weights(), 21)
    new Float64Array(w.memory.buffer, ptr, 20).set([0, 0, -0.25, -0.2, 0, 0, 6, 0.5], 12)
    return t
  }
  const releasing = await drive(false)
  const hidden = await drive(true)
  const original = await start(await controller(), 'push', true)
  const quiet = await start(await controller(), 'push')
  let active = false
  for (let i = 0; i < 65; i++) {
    for (const t of [releasing, hidden, original, quiet]) tick(t, 8)
    assert.deepEqual(hidden.links, quiet.links)
    if (!active) assert.deepEqual(releasing.links, original.links)
    active ||= !!original.motor.active
  }
  assert.ok(active && !releasing.motor.active && !releasing.fallen)
  assert.notDeepEqual(releasing.links, original.links)
})

test('historical CPU replay still completes both reaches within the original response times', async () => {
  const active = await start(await controller(), 'push', 'trained')
  const hidden = await start(await controller(), 'push', 'trained')
  setting(hidden, 'react').set('2')
  const forward = task => task.links[4 * 12] - task.links[2 * 12]
  const times = []
  for (let round = 0; round < 2; round++) {
    let onset, initial, move
    for (let i = 0; i < 520; ++i) {
      tick(active, 1)
      tick(hidden, 1)
      if (!active.motor.active) continue
      assert.equal(active.motor.active, 1)
      onset ??= i
      const d = forward(active) - forward(hidden)
      initial ??= d
      if (d - initial > .05) move ??= i - onset
    }
    times.push(move)
  }
  // Preserve the latency ceilings from 25424c667. Passive stiffness can
  // move the 5 cm crossing earlier. This measures only the CPU fixture.
  for(const [i,ceiling] of [42,50].entries()){
    assert.ok(times[i]>0 && times[i]<=ceiling, 'reach '+(i+1)+' took '+times[i]+' ticks')
  }
})
