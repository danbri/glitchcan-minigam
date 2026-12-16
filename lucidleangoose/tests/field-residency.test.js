import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { residentRecords } from '../src/engine/field-residency.js'
import { sampleField } from '../src/engine/field-sample.js'
import { World } from '../src/engine/index.js'
import { dragon } from '../src/worlds/dragon.js'
import { fieldDevice, fieldEye } from './support/field-device.js'

function device(t, field, mode, flipped) {
  if (!globalThis.GPUBufferUsage) {
    globalThis.GPUBufferUsage = { UNIFORM: 1, STORAGE: 2, COPY_DST: 4 }
    t.after(() => {
      delete globalThis.GPUBufferUsage
    })
  }
  const d = fieldDevice(field, mode, flipped)
  t.after(d.dispose)
  return d
}
const ref = (id, params = {}) => ({ type: 'ref', id, params })
const document = {
  fieldVersion: 1,
  channels: { where: [-3, 0, 0], lift: 0, scale: 1, tip: [1, 0, 0], softness: 0.16, size: 0.6, glow: 0 },
  defs: {
    Anchor: {
      type: 'sphere',
      transform: { translate: { expr: 'add', args: ['anchor', [0, 'lift', 0]] }, scale: 'scale' },
      params: { r: 0.6 },
    },
    Link: ref('Anchor', { anchor: 'origin' }),
    Sweep: {
      type: 'sweep',
      params: { start: [-0.9, 0, 0], control: [0, 0.5, 0], end: [0.9, 0, 0], radii: [0.1, 0.3, 0.15] },
      material: { endColor: 'tip', emit: 'glow' },
    },
    Joint: { type: 'box', params: { size: 'size' } },
    Fin: { type: 'membrane', params: { a: [2.8, -0.3, 0], b: [3, 0.6, 0], c: [3.3, -0.3, 0] } },
  },
  root: {
    type: 'union',
    children: [
      ref('Link', { origin: 'where' }),
      { type: 'smoothUnion', k: 'softness', children: [ref('Sweep'), ref('Joint')] },
      ref('Fin'),
    ],
  },
}
const all = fieldEye([0, 0, 9])
const right = fieldEye([0.064, 0, 9])
const close = fieldEye([0, 0, 2])
const away = fieldEye([0, 0, 9], [0, 0, 20])

function records(p) {
  return p.visibleGroups.map((g) => ({
    bounds: g.bounds,
    k: g.k,
    // rest: the pose the program was compiled at (field-rest.js), not a record of the pose now
    shapes: g.shapes.map(({ version, rest, ...other }) => other),
  }))
}

test('Nested references retain value snapshots across equal replacements, sparse edits and invalid retries', () => {
  const p = compileField(document)
  const bounds = () => p.groups.map((g) => g.boundsVersion)
  const versions = () => p.groups.flatMap((g) => g.shapes.map((s) => s.version))
  const a = [-4, 0, 0]
  p.update({ where: a })
  const previous = versions()
  const before = bounds()
  const b = [...a]
  p.update({ where: b, unused: 1 })
  a[0] = 100
  assert.deepEqual(versions(), previous)
  p.update({ lift: 0.25, tip: [0, 0, 1] })
  assert.deepEqual(p.groups[0].shapes[0].center.toArray(), [-4, 0.25, 0])
  assert.deepEqual(bounds(), [before[0] + 1, before[1], before[2]])
  b[1] = -0.25
  p.update({ glow: 0.1 })
  assert.deepEqual(p.groups[0].shapes[0].center.toArray(), [-4, 0, 0])
  assert.throws(() => p.update({ where: [-2, 0, 0], size: NaN }), /finite/)
  assert.throws(() => p.update(), /finite/)
  p.update({ size: 0.6 })
  const fresh = compileField({ ...document, channels: structuredClone(p.signals) })
  assert.deepEqual(records(p), records(fresh))
  assert.throws(() => p.update({ scale: 0 }), /Degenerate/)
  p.update({ scale: 1 })
  assert.deepEqual(records(p), records(fresh))
})

test('Sparse upload merging keeps the full mirror coherent in at most four writes', () => {
  const stride = 24
  const pool = residentRecords(1800, stride)
  const out = new Float32Array(pool.data.length)
  let writes = 0
  const queue = {
    writeBuffer(_, offset, data, start, length) {
      out.set(data.subarray(start, start + length), offset / 4)
      writes++
    },
  }
  for (let step = 1; step <= 10; step++) {
    writes = 0
    for (let i = 0; i < 1800; i += (i % 47) + step * 5) {
      assert.ok(pool.needsPack(i, i + 1, step))
      pool.data.fill(i + step, i * stride, (i + 1) * stride)
      assert.equal(pool.needsPack(i, i + 1, step), false)
    }
    assert.equal(pool.flush(queue, null), true)
    assert.equal(pool.flush(queue, null), false)
    assert.ok(writes > 0 && writes <= 4)
    assert.deepEqual(out, pool.data)
  }
})

test('Large sparse poses keep the eleven largest gaps and still send dense edits in one write', () => {
  const pool = residentRecords(720, 24, 12)
  const mirror = new Float32Array(pool.data.length)
  const writes = []
  const queue = { writeBuffer(_, offset, data, start, length) {
    mirror.set(data.subarray(start, start + length), offset / 4)
    writes.push(length / 24)
  } }
  function edit(i, step) {
    assert.ok(pool.needsPack(i, i + 1, step))
    pool.data[i * 24] = step
  }
  for (const i of [0, 10, 60, 110, 160, 210, 260, 310, 360, 410, 460, 510, 560, 580]) edit(i, 1)
  pool.flush(queue, null)
  assert.deepEqual(writes, [11, ...Array(10).fill(1), 21])
  assert.deepEqual(mirror, pool.data)
  writes.length = 0
  for (let i = 0; i < 720; i++) edit(i, 2)
  pool.flush(queue, null)
  assert.deepEqual(writes, [720])
  assert.deepEqual(mirror, pool.data)
})

test('Full quality skips absent actors, keeps partial actors whole and catches up on the returning eye', (t) => {
  const p = compileField(document)
  const d = device(t, p, 'standard')
  assert.equal(d.render(away, false).writes, 0)
  assert.equal(d.render(close, false).count, 3)
  assert.equal(d.traffic.shapes, 384)
  p.update({ lift: 0.35 })
  p.setLayerVisible('/Sweep', false)
  assert.equal(d.render(away, false).count, 0)
  assert.equal(d.traffic.writes, 0)
  assert.equal(d.rest.writes, 0)
  assert.equal(d.render(right, false).count, 3)
  assert.equal(d.buffers.shapes[1], Math.fround(0.35))
  assert.equal(d.buffers.shapes[24 + 3], 3)
  assert.equal(d.render(away, false).draws, 0)
  assert.equal(d.render(all, false).writes, 1)
  let solves = 0
  p.gpuSkin = { encode() { solves++; return true } }
  assert.equal(d.render(away, false).dispatches, 1)
  assert.equal(solves, 1)
})

test('Standard interval preparation binds only workgroups spanning a sparse edit', (t) => {
  const p = compileField({
    fieldVersion: 1,
    channels: { r: 1, s: 1 },
    root: {
      type: 'union',
      children: Array.from({ length: 230 }, (_, i) => ({
        type: 'sphere',
        params: { r: i === 132 ? 'r' : i === 77 ? 's' : 1 },
      })),
    },
  })
  const d = device(t, p, 'standard')
  assert.equal(d.render(all).workgroups, 4)
  p.update({ r: 2 })
  assert.equal(d.render(all).workgroups, 1)
  assert.equal(d.traffic.regionOffset, 128 * 48)
  assert.equal(d.traffic.boxOffset, 128 * 96)
  p.update({ r: 1.5, s: 1.5 })
  assert.equal(d.render(all).workgroups, 2)
  assert.equal(d.traffic.regionOffset, 64 * 48)
  assert.equal(d.traffic.boxOffset, 64 * 96)
  assert.equal(d.render(right).workgroups, 0)
})

for (const mode of ['portable', 'standard']) {
  const stride = mode === 'portable' ? 32 : 12
  const computes = mode === 'portable' ? 0 : 1
  test(mode + ' retains geometry across eyes, recomputing bounds for pose or blend edits only', (t) => {
    const p = compileField(document)
    const d = device(t, p, mode)
    const first = { ...d.render(all) }
    const firstCamera = d.buffers.camera.slice()
    assert.equal(first.shapes, 4 * 96)
    assert.equal(first.regions, 3 * stride * 4)
    assert.equal(first.dispatches, computes)
    assert.equal(d.render(right).writes, 1)
    assert.notDeepEqual(d.buffers.camera, firstCamera)
    assert.equal(d.traffic.count, 3)
    assert.equal(d.traffic.dispatches, 0)
    p.update({ glow: 0.6, tip: [0.2, 0.5, 0.3] })
    assert.equal(d.render(all).shapes, 96)
    assert.equal(d.traffic.regions, 0)
    assert.equal(d.traffic.dispatches, 0)
    assert.equal(d.buffers.shapes[24 + 15], Math.fround(0.6))
    assert.equal(d.buffers.shapes[24 + 22], Math.fround(0.3))
    p.update({ softness: 0.4 })
    assert.equal(d.render(all).shapes, 0)
    assert.equal(d.traffic.regions, stride * 4)
    assert.equal(d.traffic.dispatches, computes)
    p.update({ lift: 0.1 })
    assert.equal(d.render(all).shapes, 96)
    assert.equal(d.traffic.regions, stride * 4)
    assert.equal(d.traffic.dispatches, computes)
    assert.equal(d.render(right).writes, 1)
  })

  test(
    mode + ' keeps fixed operand slots under different eye frusta and partial CSG layer changes',
    (t) => {
      const p = compileField(document)
      const d = device(t, p, mode)
      assert.equal(d.render(close).count, 1)
      assert.equal(d.rest.bytes, 2 * 32)
      assert.equal(d.rest.writes, 1)
      assert.equal(d.buffers.regions[8], 1)
      assert.equal(d.traffic.shapes, 2 * 96)
      assert.equal(d.render(all).count, 3)
      assert.equal(d.buffers.regions[2 * stride + 8], 3)
      const original = d.rest.data.slice()
      assert.equal(d.render(away).draws, 0)
      assert.equal(d.traffic.writes, 0)
      assert.equal(d.render(close).shapes, 0)
      p.update({ lift: 0.25 })
      assert.equal(d.render(close).writes, 1)
      assert.equal(d.render(all).shapes, 96)
      assert.equal(d.buffers.shapes[1], 0.25)
      assert.equal(d.rest.bytes, 0)
      p.setLayerVisible('/Sweep', false)
      d.render(all)
      assert.equal(d.rest.bytes, 32)
      assert.deepEqual(d.rest.data.slice(8, 16), original.slice(16, 24))
      assert.equal(d.buffers.regions[stride + 9], 1)
      assert.equal(d.buffers.shapes[24 + 3], 3) // Box replacing sweep
      assert.equal(d.buffers.shapes[24 + 20], 0) // Tip no longer present
      p.update({ tip: [0.5, 0.5, 0.5], size: 0.3, softness: 0.5 })
      d.render(all)
      assert.equal(d.buffers.shapes[24 + 8], Math.fround(0.3))
      p.setLayerSolo('/Joint')
      assert.equal(d.render(all).count, 1)
      assert.equal(d.buffers.regions[8], 1)
      p.setLayerVisible('/Sweep', true)
      p.setLayerSolo(null)
      d.render(all)
      assert.equal(d.rest.bytes, 32)
      assert.deepEqual(d.rest.data, original)
      const fresh = device(t, compileField({ ...document, channels: structuredClone(p.signals) }), mode)
      fresh.render(all)
      assert.deepEqual(d.buffers, fresh.buffers)
    },
  )

  test(mode + ' isolates world replacement and separate GPU sessions sharing the same actor', (t) => {
    const p = compileField(document)
    const a = device(t, p, mode)
    const b = device(t, p, mode, true)
    a.render(all)
    assert.ok(b.render(right).shapes)
    p.update({ size: 0.88 })
    assert.equal(a.render(all).shapes, 96)
    assert.equal(b.render(right).shapes, 96)
    assert.deepEqual(a.buffers.shapes, b.buffers.shapes)
    a.dispose()
    assert.deepEqual(a.buffers, {})
    assert.equal(b.render(all).writes, 1)
    const next = compileField({ ...document, channels: { ...document.channels, size: 0.42 } })
    const c = device(t, next, mode)
    assert.equal(c.render(all).shapes, 384)
    assert.notDeepEqual(c.buffers.shapes, b.buffers.shapes)
    assert.equal(c.buffers.shapes[48 + 8], Math.fround(0.42))
  })
}

test('Animated Squibb matches a cold rebuild in signed distances and GPU records for both layouts', (t) => {
  const world = new World()
  t.after(() => world.dispose())
  dragon(world)
  const p = world.dragon.anatomy.program
  const left = fieldEye([5.568, 4.55, 16.7], [0, 3.22, 1.35])
  const right = fieldEye([5.632, 4.55, 16.7], [0, 3.22, 1.35])
  const modes = ['portable', 'standard']
  const live = modes.map((mode) => device(t, p, mode))
  for (const d of live) d.render(left)
  world.dragon.mind.launch(new Vector3(-3.6, 0, 6.55))
  for (let i = 0; i < 80; i++) world.step(1 / 60)
  const fresh = compileField({ ...world.dragon.getGraph(), channels: structuredClone(p.signals) })
  assert.deepEqual(records(p), records(fresh))
  for (const { shapes } of p.groups.filter((_, j) => j % 19 === 0)) {
    const q = shapes[0].center
    assert.equal(sampleField(p, q), sampleField(fresh, q))
  }
  for (const [i, mode] of modes.entries()) {
    const cold = device(t, fresh, mode)
    const work = { ...cold.render(left) }
    const d = live[i]
    const animated = { ...d.render(left) }
    assert.deepEqual(d.buffers, cold.buffers)
    assert.equal(d.render(right).writes, 1)
    assert.ok(animated.shapes + animated.regions < work.shapes + work.regions)
  }
})

test(
  'WebGPU cached and cold pixels match after edits, layer switches, eye and world changes',
  { skip: !process.env.MERIDIAN_WEBGPU },
  async () => {
    const { checkFieldPixels } = await import('./support/field-pixels.js')
    // Prepend a full visible workgroup behind the edited shapes to exercise
    // nonzero storage binding offsets as well as whole-model preparation.
    const doc = structuredClone(document)
    doc.root.children.unshift(
      ...Array.from({ length: 64 }, (_, i) => ({
        type: 'sphere',
        params: { r: 0.018 },
        transform: { translate: [((i % 8) - 4) * 0.05, Math.floor(i / 8) * 0.05, -1.2] },
      })),
    )
    await checkFieldPixels(doc)
  },
)
