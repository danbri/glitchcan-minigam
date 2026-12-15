// The player after a lost WebGPU device (src/engine/player.js stageLost, retryStage, frame): the world goes on
// without a stage, and a new stage is tried again until one starts. The e2e glide stall of
// inklet/finkapp/test/e2e-titancity-drift.mjs (docs/titan-world-20261214.md section 11.14.1).
import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import { Player } from '../src/engine/player.js'
import { createRendererStatus } from '../src/engine/renderer-choice.js'

function fake({ starts }) {
  const steps = []
  const p = Object.create(Player.prototype)
  Object.assign(p, {
    generation: 1,
    renderer: createRendererStatus(),
    world: { step: (dt) => steps.push(dt), revision: 0 },
    view: {},
    stage: { dispose() {} },
    last: null,
    recovering: false,
    canvas: {},
    resize() {},
    updateWorld(elapsed) {
      steps.push(elapsed)
      return false
    },
    suspended: false,
    immersive: false,
    quality: { headset: false },
    startStage: () => starts.shift()(),
  })
  return { p, steps }
}

test('with no stage the world still steps each frame', () => {
  const { p, steps } = fake({ starts: [] })
  p.stage = null
  p.stepUndrawn(1000)
  p.stepUndrawn(1100)
  assert.deepEqual(steps.map((s) => Math.round(s * 1000)), [0, 100])
})

test('a failed recovery is retried until a stage starts', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const info = console.info,
    warn = console.warn
  console.info = console.warn = () => {}
  try {
    const good = { canvas: null, dispose() {} }
    const { p } = fake({
      starts: [() => Promise.reject(Error('no WebGL2')), () => Promise.reject(Error('no adapter')), () => Promise.resolve(good)],
    })
    await p.stageLost({ reason: 'destroyed', message: 'Device was destroyed.' })
    assert.equal(p.stage, null)
    assert.equal(p.recovering, false)
    mock.timers.tick(5000)
    await new Promise((r) => setImmediate(r))
    assert.equal(p.stage, null)
    mock.timers.tick(10000)
    await new Promise((r) => setImmediate(r))
    assert.equal(p.stage, good)
    assert.equal(p.renderer.state.lost, 1)
  } finally {
    console.info = info
    console.warn = warn
    mock.timers.reset()
  }
})
