import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { createHUD } from '../src/worlds/rook-hud.js'
import { createDuel } from '../src/worlds/rook-duel.js'

// Record only the HUD primitives. Canvas rasterisation is browser-owned.
function setup() {
  const labels = [],
    boxes = []
  const drawing = {
    beginPath() {},
    roundRect(...box) {
      boxes.push(box)
    },
    fill() {},
    clearRect() {
      labels.length = boxes.length = 0
    },
    fillText(value) {
      labels.push(value)
    },
  }
  const prev = globalThis.document
  let hud
  try {
    globalThis.document = { createElement: () => ({ getContext: () => drawing }) }
    hud = createHUD()
  } finally {
    if (prev === undefined) delete globalThis.document
    else globalThis.document = prev
  }
  const game = createDuel(),
    camera = new PerspectiveCamera()
  function draw(fps = 90, units = 1) {
    hud.update(game, camera, units, fps)
    return labels.join(' ')
  }
  return { hud, game, camera, draw, boxes }
}

test('HUD follows the head in metres without uploading new pixels on pose changes', () => {
  const { hud, camera, game, draw } = setup()
  const rig = new Group()
  rig.add(camera)
  rig.rotation.set(0.22, -0.75, 0.04)
  rig.position.set(12, 4, 8)
  const [panel] = hud.root.children
  const map = panel.material.map
  assert.ok(map.isCanvasTexture && panel.material.userData.nightLit)
  assert.match(draw(), /90 FPS/)
  const version = map.version
  for (const units of [0.1, 0.8, 2]) {
    camera.rotation.set(units, 0.5, units * 0.05)
    camera.position.set(0.2, 2, 0)
    draw(82, units)
    const offset = camera.worldToLocal(panel.getWorldPosition(new Vector3())).divideScalar(units)
    assert.ok(offset.distanceTo(new Vector3(0, 1, -1.95)) < 1e-6)
    assert.equal(map.version, version)
  }
  game.time += 1.1
  assert.match(draw(72), /72 FPS/)
  assert.equal(map.version, version + 1)
  let released = 0
  for (const resource of [panel.geometry, panel.material, map])
    resource.addEventListener('dispose', () => released++)
  hud.dispose()
  assert.equal(released, 3)
})

test('HUD gives casting, counterspell and continuation cues with live tower health', () => {
  const { game, draw, boxes, hud } = setup()
  assert.match(draw(), /Bank West.*Ember.*Bank East.*1 tower.*rises/)
  for (let i = 0; i < 4; i++) game.step(0, 0.5)
  assert.match(draw(), /Hold the trigger/)
  game.hold(0.7)
  assert.match(draw(), /Swing and release the trigger/)
  game.cast(0.8)
  assert.match(draw(), /Point to guide/)
  for (let i = 0; i < 11; i++) game.step(0, 0.5)
  assert.match(draw(), /Squeeze the grip/)
  assert.ok(boxes.at(-1)[2] > 0 && boxes.at(-1)[2] < boxes.at(-2)[2])
  game.guard()
  assert.match(draw(), /Ward raised/)
  for (const [phase, cue] of [
    ['lost', /Pull the trigger to try again/],
    ['won', /Victory.*Bank East claimed.*trigger for the next tower/],
    ['complete', /All towers claimed.*trigger to play again/],
  ]) {
    game.phase = phase
    assert.match(draw(), cue)
  }
  hud.dispose()
})
