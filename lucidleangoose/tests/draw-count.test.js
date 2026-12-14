import test from 'node:test'
import assert from 'node:assert/strict'
import { countDraws, tagTopology, trianglesOf } from '../src/engine/draw-count.js'
import { frameTiming } from '../src/engine/gpu-timing.js'

test('triangles per topology', () => {
  assert.equal(trianglesOf('triangle-list', 36), 12)
  assert.equal(trianglesOf(null, 36, 10), 120, 'the WebGPU default topology is triangle-list')
  assert.equal(trianglesOf('triangle-strip', 4), 2)
  assert.equal(trianglesOf('triangle-strip', 4, 3), 6)
  assert.equal(trianglesOf('line-list', 100), 0)
  assert.equal(trianglesOf('point-list', 100), 0)
})

test('count draws of every pass begun on an encoder', async () => {
  const calls = []
  const device = {
    createRenderPipeline: (desc) => ({ desc }),
    createRenderPipelineAsync: async (desc) => ({ desc }),
  }
  tagTopology(device)
  tagTopology(device) // idempotent
  const list = device.createRenderPipeline({})
  const strip = await device.createRenderPipelineAsync({ primitive: { topology: 'triangle-strip' } })
  const lines = device.createRenderPipeline({ primitive: { topology: 'line-list' } })
  const pass = () => ({
    setPipeline: (p) => calls.push(['pipe', p]),
    draw: (...a) => calls.push(['draw', ...a]),
    drawIndexed: (...a) => calls.push(['drawIndexed', ...a]),
    drawIndirect: (...a) => calls.push(['drawIndirect', ...a]),
    drawIndexedIndirect: (...a) => calls.push(['drawIndexedIndirect', ...a]),
    end() {},
  })
  const encoder = { beginRenderPass: () => pass() }
  const counts = countDraws(encoder)
  const a = encoder.beginRenderPass({})
  a.setPipeline(list)
  a.draw(3) // sky: 1 triangle
  a.drawIndexed(600, 2) // 400 triangles
  a.setPipeline(strip)
  a.draw(4, 5) // 10 triangles
  const b = encoder.beginRenderPass({})
  b.setPipeline(lines)
  b.draw(100)
  b.drawIndirect({}, 0)
  b.drawIndexedIndirect({}, 20)
  assert.deepEqual(counts, { draws: 6, indirect: 2, triangles: 411, passes: 2 })
  // The real methods still run with the same arguments.
  assert.deepEqual(
    calls.filter((c) => c[0] !== 'pipe').map((c) => c.slice(0, 3)),
    [
      ['draw', 3, 1],
      ['drawIndexed', 600, 2],
      ['draw', 4, 5],
      ['draw', 100, 1],
      ['drawIndirect', {}, 0],
      ['drawIndexedIndirect', {}, 20],
    ],
  )
})

test('report lines and the headset menu line show counts and Quest warnings', () => {
  const timing = frameTiming({ features: new Set() })
  const c = timing.channel('headset')
  for (let i = 0; i < 10; i++) {
    c.draws.add(150)
    c.triangles.add(820_000)
  }
  const lines = timing.lines().join('\n')
  assert.match(lines, /Headset draw calls per eye · median 150 · p95 150/)
  assert.match(lines, /Headset triangles per eye · median 820k/)
  assert.match(lines, /over the Quest guide.*draws 150 > 120 · triangles\/eye 820k > 750k/)
  assert.match(timing.brief('headset'), /150 draws · 820k tris\/eye · OVER draws 150 > 120, triangles\/eye 820k > 750k/)
  const page = timing.channel('page')
  page.draws.add(40)
  page.triangles.add(1000)
  assert.match(timing.lines().join('\n'), /Page draw calls per frame · median 40/)
  assert.doesNotMatch(timing.brief('page'), /OVER/)
})
