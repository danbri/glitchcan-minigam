import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  createFlight,
  roof,
  roosts,
  squads,
  liteSquads,
  birdsPerSquad,
} from '../src/worlds/rook-flight.js'
import { rookFrames } from '../src/engine/gpu-rooks.js'

function advance(f, n) {
  for (let i = 0; i < n; i++) f.step(f.time + 1 / 60, 1 / 60)
}
test('The facing staff positions are inside two separate mapped tower roofs', () => {
  const map = JSON.parse(readFileSync(new URL('../public/london/map.json', import.meta.url)))
  for (const [i, k] of [126, 118].entries()) {
    const [height, , , , polygon] = map.buildings[k]
    const { x, z } = roosts[i]
    assert.ok(Math.abs((height + 3.8) / 10 - roof) < 1e-6)
    let inside = false
    for (let a = 0, b = polygon.length - 2; a < polygon.length; b = a, a += 2) {
      const x0 = polygon[a] * 0.01,
        z0 = polygon[a + 1] * 0.01,
        x1 = polygon[b] * 0.01,
        z1 = polygon[b + 1] * 0.01
      if (z0 > z !== z1 > z && x < x0 + ((x1 - x0) * (z - z0)) / (z1 - z0)) inside = !inside
    }
    assert.ok(inside)
  }
})
test('Both volleys reach their targets repeatedly at independent intervals', () => {
  const f = createFlight()
  const hits = [0, 0],
    release = [0, 0]
  let concurrent = 0
  for (let tick = 0; tick < 1100; tick++) {
    f.step((tick + 1) / 30, 1 / 30)
    for (const [i, c] of f.clouds.entries()) {
      if (c.hit > 0.96 && Math.abs(c.center.x - roosts[1 - i].x) < 1.5) hits[i]++
      if (c.cast > 0.95 && Math.abs(c.center.x - roosts[i].x) < 1.7) release[i]++
    }
    if (f.clouds.every((c) => c.cast > 0.95)) concurrent++
    for (let j = 1; j < f.guides.length; j += 8) assert.ok(f.guides[j] >= roof + 0.48)
  }
  assert.ok(hits.every((n) => n > 10) && release.every((n) => n > 7))
  assert.ok(concurrent < Math.min(...release))
})
test('Calling a clash preserves continuity and converges, splits and re-arms', () => {
  const f = createFlight()
  advance(f, 126)
  const start = f.guides.slice()
  assert.ok(f.clash())
  assert.ok(!f.clash())
  f.step(f.time, 0)
  for (let k = 0; k < start.length; k += 8)
    for (let j = 0; j < 3; j++) assert.equal(f.guides[k + j], start[k + j])
  advance(f, 151)
  assert.ok(f.flash > 0.98)
  assert.ok(f.clouds[0].center.distanceTo(f.clouds[1].center) < 0.7)
  advance(f, 62)
  assert.ok(f.clouds[0].center.distanceTo(f.clouds[1].center) > 4)
  assert.ok(f.clouds.every((c) => c.hit > 0.95))
  advance(f, 64)
  assert.ok(!f.clashing && f.clash())
})
test('Three indexed wingbeat banks and a bounded Lite working set', () => {
  assert.equal(2 * squads * birdsPerSquad, 3072)
  assert.equal(2 * liteSquads * birdsPerSquad, 1024)
  assert.equal(createFlight().guides.byteLength, 3072)
  for (const [d, n] of [6, 30, 250].entries()) {
    const { index, data } = rookFrames(d)
    assert.equal(index.length, n * 3)
    assert.ok(data.every(Number.isFinite))
    assert.ok(Math.max(...index) < data.length / 48)
  }
})
