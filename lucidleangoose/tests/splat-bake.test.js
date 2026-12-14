import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Quaternion, Vector3 } from 'three'
import { implicit } from '../src/engine/implicit.js'
import { bakeSplatScene, bakeSplats, createSplatBakeCache } from '../src/engine/splat-bake.js'
import { composeSplats, openSplatScene } from '../src/engine/splat-library.js'

const ball = (r = 1, color = [1, 0, 0]) => ({ type: 'sphere', params: { r, color } })
const ref = (id, x) => ({ type: 'ref', id, transform: { translate: [x, 0, 0] } })

test('Baking gives an anisotropic Gaussian tangent to the zero set in actor coordinates', async () => {
  const doc = { fieldVersion: 1, title: 'Red giant', root: ball() }
  const actor = implicit(doc)
  actor.position.set(20, -8, 12)
  actor.scale.setScalar(3)
  const studio = await bakeSplatScene(actor, { resolution: 20 })
  const asset = studio.assets[0]
  assert.equal(asset.name, doc.title)
  assert.deepEqual(asset.source, doc)
  assert.notEqual(asset.source, doc)
  const { data } = asset
  assert.ok(data.length / 14 > 1000)
  for (let i = 0; i < data.length; i += 14) {
    const p = new Vector3().fromArray(data, i)
    assert.ok(Math.abs(p.length() - 1) < 0.006)
    const rot = new Quaternion().fromArray(data, i + 3)
    assert.ok(Math.abs(rot.length() - 1) < 1e-6)
    assert.ok(new Vector3(0, 0, 1).applyQuaternion(rot).dot(p.normalize()) > 0.999)
    assert.ok(data[i + 7] > 3 * data[i + 9] && data[i + 8] > 3 * data[i + 9])
    assert.ok(data[i + 10] > 0.3 && data[i + 11] === 0 && data[i + 12] === 0)
  }
  const loaded = openSplatScene(JSON.parse(JSON.stringify(studio)))
  assert.deepEqual(loaded.assets[0].source, doc)
  const out = composeSplats(loaded)
  assert.equal(out.length, data.length)
  assert.ok(out.every(Number.isFinite))
})

test('Capture respects visible definitions and keeps one coherent pose while the scene changes', async () => {
  const actor = implicit({
    fieldVersion: 1,
    defs: { Left: ball(), Right: ball(1, [0, 1, 0]) },
    root: { type: 'union', children: [ref('Left', -1.5), ref('Right', 1.5)] },
  })
  const study = bakeSplats(actor, { resolution: 32 })
  actor.program.setLayerSolo('/Right')
  const asset = await study
  assert.deepEqual(asset.parts.map((p) => p.name).sort(), ['Left', 'Right'])
  assert.equal(asset.parts[0].count, asset.parts[1].start)
  assert.equal(
    asset.parts.reduce((n, part) => n + part.count, 0),
    asset.data.length / 14,
  )
  const solo = await bakeSplats(actor, { resolution: 20 })
  assert.deepEqual(
    solo.parts.map((p) => p.name),
    ['Right'],
  )
  for (let i = 0; i < solo.data.length; i += 14) assert.ok(solo.data[i] > 0 && solo.data[i + 11] > 0)
  actor.program.setLayerVisible('/Right', false)
  await assert.rejects(bakeSplats(actor), /visible field/)
})

test('A wing membrane thinner than the distance lattice retains its coverage', async () => {
  const actor = implicit({
    fieldVersion: 1,
    root: { type: 'membrane', params: { a: [0, 0, 0], b: [2, 0, 0], c: [0, 0, 1], thickness: 0.0002 } },
  })
  const asset = await bakeSplats(actor, { resolution: 20 })
  assert.ok(asset.data.length / 14 > 80)
  for (let i = 0; i < asset.data.length; i += 14) {
    assert.equal(asset.data[i + 1], 0)
    assert.ok(asset.data[i] / 2 + asset.data[i + 2] <= 1)
  }
})

test('Bake validates bounds and resolution, supports cancellation and reports empty clips', async () => {
  const actor = implicit({ fieldVersion: 1, root: ball() })
  await assert.rejects(bakeSplats(actor, { resolution: 512 }), /resolution/)
  await assert.rejects(bakeSplats(actor, { signal: AbortSignal.abort() }), { name: 'AbortError' })
  const bounds = new Box3(new Vector3(8, 8, 8), new Vector3(9, 9, 9))
  await assert.rejects(bakeSplats(actor, { bounds, resolution: 8 }), /No surface/)
})

test('Local brick edits match full resampling across cell boundaries, including CSG and pigment changes', async () => {
  const cache = createSplatBakeCache()
  const bounds = new Box3(new Vector3(-4, -1, -1), new Vector3(4, 1, 1))
  const options = { bounds, resolution: 54, cache }
  const doc = {
    fieldVersion: 1,
    channels: { position: [0.4, 0, 0], tint: [1, 0, 0] },
    defs: {
      Base: ball(0.67, [0.25, 0.18, 0.05]),
      Mover: {
        type: 'sphere',
        params: { r: 0.56 },
        transform: { translate: { var: 'position' } },
        material: { color: { var: 'tint' } },
      },
      Cut: ball(0.37),
    },
    root: {
      type: 'union',
      children: [
        ref('Base', -3),
        ref('Base', 3),
        { type: 'smoothSubtract', k: 0.09, children: [ref('Mover', 0), ref('Cut', 0.45)] },
      ],
    },
  }
  const actor = implicit(doc)
  async function check() {
    const result = await bakeSplats(actor, options)
    const reference = await bakeSplats(actor, { ...options, cache: false })
    assert.deepEqual(result, reference)
    return result
  }
  const first = await check()
  const baseline = cache.stats
  assert.ok(baseline.samples > 0 && baseline.surfaceBricks > 0 && baseline.bytes > 0)
  // Returned documents are independent. In-place caller edits cannot damage
  // the retained records, even when an equivalent graph is recompiled.
  first.data.fill(-10)
  const second = await bakeSplats(implicit(doc), options)
  assert.ok(second.data[0] !== -10)
  assert.equal(cache.stats.samples, 0)
  assert.equal(cache.stats.reused, baseline.bricks)
  actor.setChannels({ tint: [0, 0.2, 1] })
  const repaint = await check()
  assert.notDeepEqual(repaint.data, second.data)
  assert.ok(cache.stats.repainted > 0)
  assert.equal(cache.stats.samples, 0)
  for (const x of [-1.1, 1.4, -1.2]) {
    actor.setChannels({ position: [x, 0.08, 0] })
    await check()
    assert.ok(cache.stats.samples > 0 && cache.stats.samples < baseline.samples)
    assert.ok(cache.stats.reused > 0)
  }
  actor.program.setLayerVisible('/Cut', false)
  await check()
  assert.ok(cache.stats.samples > 0 && cache.stats.reused > 0)
  await bakeSplats(actor, { ...options, resolution: 48 })
  assert.equal(cache.stats.reused, 0)
  cache.clear()
  assert.equal(cache.stats, undefined)
})

test('A cancelled pose cannot invalidate the last complete brick cache', async () => {
  const cache = createSplatBakeCache()
  const actor = implicit({ fieldVersion: 1, root: ball() })
  await bakeSplats(actor, { resolution: 16, cache })
  const prior = cache.stats
  const control = new AbortController()
  const job = bakeSplats(actor, { resolution: 52, cache, signal: control.signal })
  control.abort()
  await assert.rejects(job, { name: 'AbortError' })
  assert.equal(cache.stats, prior)
})
