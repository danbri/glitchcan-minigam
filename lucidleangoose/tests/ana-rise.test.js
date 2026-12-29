import test from 'node:test'
import assert from 'node:assert/strict'
import { who } from '../scripts/garments/figure-node.mjs'
const { push } = await import('../src/engine/ana/push.js')
const { controller } = await import('../src/engine/ana/controller.js')
const task = runtime => push(who, { walk: true, drill: 'rise', runtime })
const ticks = (body, n) => body.advance(n * Math.sqrt(who.len) / 240)

test('a real fall leads to a supported seat without a body or motor reset', async () => {
  const w = await controller(), body = await task(w)
  const phases = new Set()
  let low = Infinity, last = body.links[1]
  for (let i = 0; i < 300; i++) {
    ticks(body, 8)
    const hip = body.links[1]
    assert.ok(Math.abs(hip - last) < 0.18)
    last = hip
    assert.equal(w.motor_read(0, 0), (i + 1) * 8)
    assert.ok(body.links.every(Number.isFinite))
    phases.add(body.recovery)
    low = Math.min(low, body.links[16 * 12 + 1])
  }
  assert.deepEqual([...phases], [0, 1, 2, 4])
  assert.ok(low < 0.15 && body.links[16 * 12 + 1] > 0.45)
  assert.ok(body.fallen)
  assert.match(body.says, /Sitting/)
  assert.doesNotMatch(body.says, /Back on her feet/)
})

test('protection remains available on its own and muscles off cancels a rise', async () => {
  const t = await task()
  const setting = id => t.settings.find(s => s.id === id)
  setting('recovery').set(false)
  ticks(t, 1200)
  assert.equal(t.recovery, 0)
  assert.ok(t.fallen && t.links[193] < 0.2)
  setting('recovery').set(true)
  ticks(t, 200)
  assert.equal(t.recovery, 2)
  setting('limp').run()
  ticks(t, 360)
  assert.equal(t.recovery, 0)
  assert.ok(t.fallen)
  assert.equal(t.says, 'Muscles off')
})

test('CPU and GPU cannot consume the same solver tick, invalid commands do not move the body', async () => {
  const w = await controller()
  await task(w)
  assert.ok(w.gpu_supported())
  assert.ok(w.gpu_begin(true))
  assert.equal(w.gpu_begin(false), 0)
  assert.equal(w.ana_tick(1), 0)
  const u = new Float32Array(w.memory.buffer, w.gpu_output(), 146)
  u[2] = NaN
  assert.equal(w.gpu_commit(), -1)
  assert.equal(w.motor_read(0, 0), 0)
  u.fill(0.02)
  assert.ok(w.gpu_commit() >= 0)
  assert.equal(w.gpu_commit(), -1)
  assert.equal(w.motor_read(0, 0), 1)
})
