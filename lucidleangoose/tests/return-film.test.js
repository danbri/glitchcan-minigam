import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { createDelivery } from '../src/worlds/crumb-delivery.js'
import { advance, cameraFor, frames, mark, shots } from '../scripts/delivery/return.mjs'

test('On the return samples one unbroken attempt on the second pass', () => {
  assert.equal(frames, 12 * 24)
  const game = createDelivery({ carry: true }), camera = new PerspectiveCamera(35, 16 / 9)
  let sampled = 0, windows = 0, prev = false
  function sample(g) {
    assert.equal(g.tick, ++sampled)
    if (g.cue && !prev && g.phase === 'ready') windows++
    prev = g.cue
  }
  for (let i = 0; i < frames; i++) {
    const shot = mark(i)
    if (i) assert.ok([1, 2, 3].includes(shot.tick - mark(i - 1).tick))
    advance(game, sample, shot.tick)
    assert.equal(game.tick, shot.tick)
    cameraFor(shot)(camera, game)
    assert.ok(camera.position.toArray().every(Number.isFinite))
    assert.ok(camera.fov > 20 && camera.fov < 60)
    if (i === 66) assert.equal(game.phase, 'lift')
    if (i === 202) assert.equal(game.phase, 'draw')
    if (i === 224) assert.equal(game.phase, 'air')
    if (i >= 260) assert.equal(game.score, 1)
  }
  for (let i = 1; i < shots.length; i++) {
    const [frame, tick] = shots[i], [start, first, stride] = shots[i - 1]
    assert.equal(tick, first + (frame - start) * stride)
  }
  assert.equal(windows, 2)
  assert.equal(game.results.length, 1)
  assert.equal(game.launch.time.toFixed(5), (526 / 72).toFixed(5))
})
