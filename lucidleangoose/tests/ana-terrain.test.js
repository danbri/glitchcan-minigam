import assert from 'node:assert/strict'
import test from 'node:test'
import { who } from '../scripts/garments/figure-node.mjs'
import { groundStrip } from '../src/worlds/place-studio.js'

const { push } = await import('../src/engine/ana/push.js')
const start = (drill, seed = 38) => push(who, { walk: true, drill, seed })
const tick = (t, n) => t.advance(n * Math.sqrt(who.len) / 240)
const setting = (t, id) => t.settings.find(s => s.id === id)

test('studio strip follows every solver slope and the loaded soles meet it', async () => {
  const t = await start('trail')
  const profile = t.terrain, strip = groundStrip(profile)
  assert.ok(profile.some(([, h]) => h < -0.01) && profile.some(([, h]) => h > 0.01))
  for (let i = 1; i < profile.length; i++) {
    const [x, y] = profile[i - 1], [nx, ny] = profile[i], j = i * 24
    assert.ok(Math.abs(strip[j] - x) < 1e-6 && Math.abs(strip[j + 1] - y) < 1e-6)
    assert.ok(Math.abs(strip[j + 3] + (ny - y) / (nx - x)) < 1e-6)
    assert.equal(strip[j + 5], 1)
  }
  let high = 0, low = 0, before = 0, fast = 0
  for (let i = 1; i <= 330; i++) {
    tick(t, 8)
    assert.ok(!t.fallen && t.links.every(Number.isFinite))
    if (i === 90) {
      assert.ok(t.trail.walkSteps >= 3)
      before = t.trail.distance / 3
    }
    if (i === 120) fast = t.trail.distance
    if (i === 270) assert.ok((t.trail.distance - fast) / 5 > before * 1.3)
    for (const [x, h] of t.contacts) {
      if (x < 0) continue
      const f = x * who.len / profile[1][0], j = Math.floor(f)
      const y = profile[j][1] + (f - j) * (profile[j + 1][1] - profile[j][1])
      assert.ok(Math.abs(h * who.len - y) < 0.00001)
      high = Math.max(high, h); low = Math.min(low, h)
    }
  }
  assert.ok(high > 0.003 && low < -0.003)
  assert.equal(t.trail.phase, 4)
  assert.ok(Math.abs(t.trail.speed) < 0.08)
  t.actions.find(a => a.id === 'walk').run()
  assert.equal(t.terrain, profile)
  assert.equal(t.trail, null)
  setting(t, 'drill').set('walk')
  assert.equal(t.terrain, null)
  assert.equal(groundStrip(null).length, 24)
})

test('walk to run keeps its footholds across the cue independent of display rate', async () => {
  const t = await start('sprint')
  tick(t, 699)
  const x = t.links[0]
  assert.equal(t.trail.phase, 0)
  assert.ok(t.trail.walkSteps >= 3)
  tick(t, 1)
  assert.equal(t.trail.phase, 1)
  assert.ok(Math.abs(t.links[0] - x) < 0.01)
  tick(t, 200)
  const body = t.links.slice(), ground = t.terrain
  assert.equal(t.trail.phase, 2)
  t.again()
  for (let i = 0; i < 150; i++) tick(t, 6)
  assert.deepEqual(t.links, body)
  assert.deepEqual(t.terrain, ground)
  setting(t, 'course').run()
  assert.notDeepEqual(t.terrain, ground)
  assert.equal(setting(t, 'drill').get(), 'sprint')
  assert.equal(t.trail.phase, 0)
  const flat = await push(who, { walk: true, drill: 'sprint', rollingGround: false })
  assert.equal(flat.terrain, null)
  assert.ok(!setting(flat, 'drill').choices.some(([id]) => id === 'sprint' || id === 'trail'))
})

test('the linked course shows airborne changes of support and ends on her feet', async () => {
  const t = await push(who, { walk: true, drill: 'sprint', course: 3000021 })
  let fastest = 0
  for (let i = 0; i < 200; i++) {
    tick(t, 8)
    assert.ok(!t.fallen && t.trail.tilt < 20)
    fastest = Math.max(fastest, t.trail.speed)
  }
  assert.ok(fastest > 0.35 && t.trail.walkSteps >= 3)
  assert.equal(t.trail.flights, 2)
  assert.equal(t.trail.phase, 4)
  assert.ok(Math.abs(t.trail.speed) < 0.10)
  tick(t, 720)
  assert.ok(!t.fallen)
})
