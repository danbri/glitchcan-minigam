import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { decodeSplat, encodeSplat, decodeSplatCsv } from '../src/engine/splat-formats.js'
import { splatLibrary, splatObject, composeSplats } from '../src/engine/splat-library.js'
import {
  magpieLibrary,
  createMagpieScene,
  createMagpieMotion,
  importMagpieModel,
  makePose,
  encodePose,
  decodePose,
} from '../src/engine/magpie.js'
import { PoseBuffer } from '../src/engine/magpie/pose-buffer.js'

test('3DGS CSV and .splat preserve positions and encode quaternion order, log scales, SH0 and logit opacity', () => {
  const csv =
    'rot_0,x,y,z,rot_1,rot_2,rot_3,scale_0,scale_1,scale_2,opacity,f_dc_0,f_dc_1,f_dc_2\n0,1,2,3,1,0,0,0,0,0,0,0,0,0\n'
  const data = decodeSplatCsv(csv)
  assert.deepEqual([...data], [1, 2, 3, 1, 0, 0, 0, 1, 1, 1, 0.5, 0.5, 0.5, 0.5])
  const decoded = decodeSplat(encodeSplat(data))
  decoded.forEach((n, i) => assert.ok(Math.abs(n - data[i]) < 0.008))
  assert.throws(() => decodeSplatCsv(csv.replace('x,y', 'q,y')), /column/)
  assert.throws(() => decodeSplatCsv(csv.replace('1,2', '1,NaN')), /line 2/)
})

test('Critters take impulses, receive packet jaw poses and retain selection edits while moving', async () => {
  const doc = await createMagpieScene('critters')
  const untouched = composeSplats(doc)
  let driver
  const model = splatLibrary(doc, (rest, doc, instances) => {
    driver = createMagpieMotion(doc, { rest, instances })
  })
  const range = doc.assets[0].parts.find((p) => p.name === 'Ears')
  model.edit({ tint: '#00ff00', opacity: 0.3 }, range)
  const initial = driver.update(0).slice()
  assert.equal(driver.critters.length, 8)
  const rx = makePose()
  rx.blend[0] = 1
  driver.pushPose(0, encodePose(rx))
  const mouth = doc.assets[0].parts.find((p) => p.name === 'Mouth').start * 14
  assert.ok(driver.update(0)[mouth + 7] > initial[mouth + 7])
  driver.toss()
  const frame = driver.update(0.1)
  assert.ok(frame[1] > initial[1])
  assert.equal(frame[range.start * 14 + 10], 0)
  assert.ok(frame.every(Number.isFinite))
  assert.ok(driver.update(0.1) === frame)
  assert.deepEqual(composeSplats(doc), untouched)
  assert.throws(() => driver.pushPose(0, new ArrayBuffer(3)), /packet/)
  assert.throws(() => driver.update(NaN), /time/)
  driver.drop()
  driver.kick()
  assert.ok(driver.update(0.05).every(Number.isFinite))
  driver.stop()
  assert.equal(driver.simulating, false)
  model.undo()
  assert.deepEqual(composeSplats(model.scene), untouched)
  driver.dispose()
})

test('Merging a portable scene rebases asset indices, preserves the source and rolls back as one edit', async () => {
  const doc = await createMagpieScene('critters')
  const model = splatLibrary(doc)
  const old = composeSplats(doc)
  model.append(doc)
  assert.equal(model.index, doc.objects.length)
  assert.deepEqual(composeSplats(model.scene).slice(old.length), old)
  model.undo()
  assert.deepEqual(model.scene, doc)
  const bad = structuredClone(doc)
  bad.objects[0].asset = -1
  assert.throws(() => model.append(bad), /Unknown splat asset/)
  assert.deepEqual(model.scene, doc)
})

test('Reordered V2 packets keep elbow, shoulder and torso data across the interpolation buffer', () => {
  const pose = makePose()
  const arm = { t: [0.14, 0.01, 0.16], e: [-0.12, 0.09, 0.3], vis: 1 }
  const buffer = new PoseBuffer({ bufferMs: 50 })
  pose.arms = { l: arm, r: arm }
  pose.torso = { yaw: 0.44, pitch: 0.17, roll: 0.1, vis: 1 }
  pose.tMs = 100
  const bytes = encodePose(pose)
  assert.equal(bytes.byteLength, 52)
  buffer.push(decodePose(bytes))
  pose.tMs = 0
  pose.torso.yaw = 0
  buffer.push(decodePose(encodePose(pose)))
  const sampled = buffer.sample(0)
  assert.ok(Math.abs(sampled.arms.l.e[0] + 0.12) < 0.01)
  assert.ok(Math.abs(sampled.torso.yaw - 0.22) < 0.01)
  assert.ok(Math.abs(sampled.arms.r.t[2] - 0.16) < 0.01)
})

test('Packed Drift LAM faces and DBDB stamps drive the local Ghost, Garden and Chorus scenes', async () => {
  const original = globalThis.fetch,
    document = globalThis.document
  const baseURI = new URL('../public/index.html', import.meta.url)
  globalThis.document = { baseURI: baseURI.href }
  globalThis.fetch = async (url) => new Response(await readFile(new URL(url, baseURI)))
  try {
    const library = magpieLibrary()
    for (const name of ['ghost', 'garden', 'chorus']) {
      const doc = await createMagpieScene(name, library)
      assert.ok(doc.assets[0].data.length > 10000 * 14)
      assert.ok(doc.assets[0].credit.includes('LAM'))
      const d = createMagpieMotion(doc, { library }),
        idle = d.update(0).slice()
      const pose = makePose()
      pose.blend[0] = 1
      d.pushPose(0, pose)
      const frame = d.update(0.05)
      assert.ok(frame.every(Number.isFinite))
      assert.ok(frame.some((v, i) => i < doc.assets[0].data.length && Math.abs(v - idle[i]) > 0.001))
      if (name === 'garden') {
        assert.equal(doc.assets.filter((a) => a.credit?.includes('Bethke')).length, 5)
        assert.ok(doc.objects.length > doc.assets.length)
      }
      if (name === 'chorus') {
        assert.equal(d.speaker, 0)
        d.next()
        d.update(0.05)
        assert.equal(d.speaker, 1)
        assert.ok(d.angle < 0)
      }
      d.dispose()
    }
    assert.throws(() => library.portrait('https://example.org/'), /Unknown portrait/)
  } finally {
    globalThis.fetch = original
    if (document === undefined) delete globalThis.document
    else globalThis.document = document
  }
})

function triangle() {
  const bin = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0])
  const json = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews: [{ buffer: 0, byteLength: bin.byteLength }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }],
  })
  const block = new TextEncoder().encode(json.padEnd(Math.ceil(json.length / 4) * 4))
  const ab = new ArrayBuffer(28 + block.length + bin.byteLength)
  new Uint32Array(ab, 0, 5).set([0x46546c67, 2, ab.byteLength, block.length, 0x4e4f534a])
  new Uint8Array(ab, 20).set(block)
  new Uint32Array(ab, 20 + block.length, 2).set([bin.byteLength, 0x004e4942])
  new Float32Array(ab, 28 + block.length).set(bin)
  return ab
}
test('The local GLB sampler and VRM bind cloud read embedded triangles and survive JSON reload', async () => {
  for (const name of ['triangle.glb', 'triangle.vrm']) {
    const asset = await importMagpieModel(name, triangle(), 64)
    const doc = { version: 1, meridianWorld: 'splats', assets: [asset], objects: [splatObject(0)] }
    const driver = createMagpieMotion(JSON.parse(JSON.stringify(doc)))
    assert.equal(driver.data.length, 64 * 14)
    assert.equal(driver.moving, name.endsWith('.vrm'))
    assert.ok(driver.update(0.05).every(Number.isFinite))
  }
})

test('SOG v2 ZIP preserves omitted quaternion tags and unpacks signed log coordinates', async () => {
  const { decodeSog } = await import('../src/engine/splat-sog.js')
  const { zipSync } = await import('three/addons/libs/fflate.module.js')
  const book = Array(256).fill(0)
  const meta = {
    version: 2,
    count: 4,
    means: {
      mins: [Math.log(2), -Math.log(3), 0],
      maxs: [Math.log(2), -Math.log(3), 0],
      files: ['l.webp', 'u.webp'],
    },
    scales: { files: ['s.webp'], codebook: book },
    quats: { files: ['q.webp'] },
    sh0: { files: ['c.webp'], codebook: book },
  }
  const empty = new Uint8Array(16),
    q = new Uint8Array(16).fill(128)
  for (let i = 0; i < 4; i++) q[4 * i + 3] = 252 + i
  const files = {
    'meta.json': new TextEncoder().encode(JSON.stringify(meta)),
    'l.webp': empty,
    'u.webp': empty,
    's.webp': empty,
    'q.webp': q,
    'c.webp': q,
  }
  const data = await decodeSog(zipSync(files).buffer, { readPixels: (x) => x })
  for (let i = 0; i < 4; i++) {
    assert.deepEqual([...data.slice(14 * i, 14 * i + 3)], [1, -2, 0])
    assert.ok(data[14 * i + 3 + ((i + 3) % 4)] > 0.999)
    assert.equal(data[14 * i + 7], 1)
  }
  await assert.rejects(() => decodeSog(new ArrayBuffer(3)), /Truncated/)
})
