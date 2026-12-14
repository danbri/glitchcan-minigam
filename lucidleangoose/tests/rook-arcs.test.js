import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AdditiveBlending, Color, Group, Texture, Vector3 } from 'three'
import { createArcs } from '../src/worlds/rook-arcs.js'
import { createDuel } from '../src/worlds/rook-duel.js'

import { createFlight, squads, liteSquads } from '../src/worlds/rook-flight.js'

function setup() {
  const game = createDuel()
  const map = new Texture(),
    fx = createArcs(map)
  const camera = { position: new Vector3(-2.18, 16.34, 33.31) }
  const layers = [new Group(), new Group()]
  for (let i = 0; i < 2; i++) {
    const c = game.clouds[i]
    c.socket = game.pointAt(i)
    c.tint = new Color(i ? 0xff8542 : 0x49dbff)
  }
  function frame(lite = false, immersive = false, head) {
    fx.update(game, lite, immersive, camera, head, layers)
    return fx.root.geometry
  }
  for (let i = 0; i < 60; i++) game.step(0, 1 / 30)
  return { map, fx, game, layers, camera, frame }
}
test('One strip mesh, a hot centre and more arcs as the flock gains power', () => {
  const { fx, game, frame, layers } = setup()
  fx.update(createFlight(), false, false)
  assert.equal(fx.root.visible, false)
  frame()
  assert.equal(fx.root.visible, false)
  assert.ok(fx.root.isMesh && fx.root.material.userData.nightLit)
  assert.equal(fx.root.material.blending, AdditiveBlending)
  assert.equal(fx.root.material.depthWrite, false)
  game.hold(0.4)
  const counts = [0, 0, 0]
  for (let i = 0; i < 90; i++) {
    game.step(0, 1 / 30)
    const g = frame()
    counts[Math.floor(i / 30)] += g.drawRange.count
    if (g.drawRange.count) {
      const { color } = g.attributes
      assert.ok(color.getW(2) > color.getW(1) && color.getW(1) > color.getW(0))
      assert.ok(color.getX(2) > color.getX(1))
    }
  }
  assert.ok(counts[2] > counts[1] && counts[1] > counts[0])
  layers[0].visible = false
  frame()
  assert.equal(fx.root.visible, false)
  layers[0].visible = true
  game.releaseHold()
  frame()
  assert.equal(fx.root.visible, false)
  fx.dispose()
})

test('A launch sheds streaks from guides in the visible prefix and fits bounded Lite and full buffers', () => {
  const { game, frame } = setup()
  assert.ok(game.cast(0.91))
  let streaks = 0
  for (let i = 0; i < 30; i++) {
    game.step(0, 1 / 30)
    if (game.clouds[0].travel > 0.2 && frame().drawRange.count > 0) streaks++
  }
  assert.ok(streaks > 14)
  // Simultaneous full charges, with invalid data beyond Lite's active prefix.
  for (const c of game.clouds) {
    c.travel = -1
    c.energy = 1
  }
  const full = frame(),
    positions = game.guides.slice()
  for (const lite of [false, true]) {
    game.guides.set(positions)
    if (lite)
      for (let side = 0; side < 2; side++)
        game.guides.fill(NaN, (side * squads + liteSquads) * 8, (side + 1) * squads * 8)
    for (let i = 0; i < 120; i++) {
      game.time += 1 / 60
      const g = frame(lite)
      assert.equal(g === full, !lite)
      assert.ok(g.drawRange.count <= g.index.count)
      const maxIndex = Math.max(...g.index.array.subarray(0, g.drawRange.count))
      assert.ok(maxIndex < g.attributes.position.count)
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(g.attributes.color.array.every(Number.isFinite))
      if (lite) assert.ok(g.attributes.position.count < full.attributes.position.count * 0.5)
    }
  }
})

test('Stereo uses a common eye and disposes both LOD buffers, preserving the shared aureole', () => {
  const { fx, game, frame, camera, map, layers } = setup()
  game.hold(0.4)
  for (let i = 0; i < 90; i++) game.step(0, 1 / 30)
  let releases = 0
  const full = frame(),
    head = game.pointAt(0),
    low = frame(true, true, head)
  const version = low.attributes.position.version
  camera.position.x += 0.065
  frame(true, true, head)
  assert.equal(low.attributes.position.version, version)
  layers[0].visible = false
  frame(true, true, head)
  assert.equal(fx.root.visible, false)
  for (const item of [full, low, fx.root.material]) item.addEventListener('dispose', () => releases++)
  map.addEventListener('dispose', () => assert.fail('Shared texture released'))
  fx.dispose()
  fx.dispose()
  assert.equal(releases, 3)
})
