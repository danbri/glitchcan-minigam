import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { World } from '../src/engine/world.js'
import { patrolContent } from '../src/worlds/moglob-patrol.js'
import { squibbDrivenWings } from '../src/worlds/squibb-body.js'
import doc from '../public/dragon/squibb.json' with { type: 'json' }

test('a scaled patrol switches to distant cruise and back with hysteresis', () => {
  const w = new World()
  const player = globalThis.player
  const camera = new PerspectiveCamera()
  try {
    globalThis.player = { camera }
    w.scene.scale.setScalar(0.5)
    w.scene.position.set(18, 22, 71)
    patrolContent(w, { host: w })
    w.patrol.seek('climb')
    for (let i = 0; i < 80 && w.patrol.flight.air !== 1; i++) w.step(1 / 30)
    assert.equal(w.patrol.flight.air, 1)
    const actor = w.objects.get('dragon')
    const sim = w.dragon.wings.wings.sim
    const at = (distance) => {
      actor.getWorldPosition(camera.position)
      camera.position.x += distance * 0.05
      w.step(1 / 72)
      return sim.model.substeps
    }
    assert.equal(at(100), 4)
    assert.equal(at(215), 4)
    assert.equal(at(250), 2)
    assert.equal(at(215), 2)
    assert.equal(at(180), 4)
  } finally {
    if (player === undefined) delete globalThis.player
    else globalThis.player = player
    w.dispose()
  }
})

test('wing detail keeps the beat clock and muscle dynamics, including on pause and in dives', () => {
  const driven = squibbDrivenWings(doc)
  const { sim } = driven.wings
  const flight = { air: 1, power: 0.6, bank: 0, speed: 22 }
  const signals = {}
  for (const hz of [72, 90]) {
    const t0 = sim.time
    for (let i = 0; i < hz; i++) {
      driven.step(1 / hz, signals, flight, i < hz / 2 ? 300 : 100)
      assert.equal(sim.model.substeps, i < hz / 2 ? 2 : 4)
      assert.equal(sim.spec.substeps, 120)
      for (const wing of sim.wings) {
        assert.ok(wing.muscles.some((m) => m.force > 0))
        assert.ok(wing.lag.every(Number.isFinite))
      }
    }
    assert.ok(Math.abs(sim.time - t0 - 1) < 1e-9)
  }
  const frozen = structuredClone(signals)
  driven.step(0, signals, flight, 500)
  assert.deepEqual(signals, frozen)
  assert.equal(sim.model.substeps, 4)
  driven.step(1 / 72, signals, flight, 500)
  assert.equal(sim.model.substeps, 2)
  driven.step(1 / 72, signals, { ...flight, speed: 32 }, 500)
  assert.equal(sim.model.substeps, 4)
})
