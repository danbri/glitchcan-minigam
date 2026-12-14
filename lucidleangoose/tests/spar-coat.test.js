import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { sparDocument, sparPose } from '../src/worlds/spar-body.js'
import { sparCoat } from '../src/worlds/spar-coat.js'

function fox(index = 0) {
  const program = compileField(sparDocument(index))
  const coat = sparCoat(index)
  const paint = (actor = {}, length = 1, lite = false) => {
    coat.update(actor, program.signals, { furLength: length }, program, lite)
    const mesh = coat.root.children[0]
    return mesh.material.uniforms.gaussians.value.image.data.slice(0, mesh.splatCount * 16)
  }
  return { program, coat, paint }
}

test('Gaussian roots follow their posed SDF sweeps and stay hidden with their layer', () => {
  const { program, coat, paint } = fox()
  program.setLayerSolo('/Brush')
  const first = paint()
  const channels = {}
  for (let i = 0; i <= 6; i++) {
    const id = 'brush' + i
    channels[id] = [...program.signals[id]]
    channels[id][0] += 0.18
  }
  program.update(channels)
  const moved = paint()
  let active = 0
  for (let j = 0; j < first.length; j += 16) {
    if (!first[j + 15]) continue
    active++
    assert.ok(Math.abs(moved[j] - first[j] - 0.18) < 1e-6)
    assert.ok(moved[j + 10] > moved[j + 8] * 3)
    assert.ok(moved[j + 15] > 0 && moved[j + 15] < 1)
    // First record is a short lock. Recover the follicle from the
    // Gaussian centre, direction and standard deviation.
    if (active % 16 !== 1) continue
    const axis = new Vector3(0, 0, 1).applyQuaternion(new Quaternion().fromArray(moved, j + 4))
    const base = new Vector3().fromArray(moved, j).addScaledVector(axis, (-0.36 * moved[j + 10]) / 0.238)
    assert.ok(Math.abs(sampleField(program, base)) < 0.003)
  }
  assert.ok(active > 500 && active < first.length / 16)
  program.setLayerVisibility([['/Brush', false]])
  paint()
  assert.equal(coat.root.children[0].visible, false)
  coat.dispose()
})

test('Contact compresses only exposed patches. The same roots persist across pose and quality changes', () => {
  const { program, coat, paint } = fox(1)
  const full = paint()
  const braced = paint({ brace: 1 })
  let compressed = 0
  for (let j = 0; j < full.length; j += 16) {
    if (braced[j + 10] < full[j + 10]) compressed++
  }
  assert.ok(compressed > 0 && compressed < full.length / 16)
  assert.deepEqual(paint(), full)
  const lite = paint({}, 1, true)
  assert.equal(lite.length * 4, full.length)
  for (let j = 0; j < lite.length; j += 16) assert.equal(lite[j], full[4 * j])
  assert.deepEqual(paint(), full)
  const mesh = coat.root.children[0]
  paint({}, 0)
  assert.equal(mesh.visible, false)
  assert.equal(coat.root.visible, false)
  const long = paint({}, 2)
  assert.equal(mesh.visible, true)
  assert.equal(coat.root.visible, true)
  assert.ok(long[10] > full[10] && long[10] < 1.5 * full[10])
  const actor = { time: 0.3, rear: 0.9, pawL: 0.8, lean: -0.7, tail: 1, alert: 1, speed: 1.8, yaw: 0.6 }
  program.update(sparPose(actor))
  const posed = paint(actor)
  assert.notDeepEqual(posed, full)
  assert.ok(posed.every(Number.isFinite))
  assert.equal(coat.root.children[0], mesh)
  coat.dispose()
  assert.equal(coat.root.children.length, 0)
})

test('Maximum coat length retains tapered, curved guard hairs within the mobile splat budget', () => {
  const { program, coat, paint } = fox()
  const full = paint({}, 2)
  assert.ok(full.length / 16 <= 5644)
  const direction = (j) => new Vector3(0, 0, 1).applyQuaternion(new Quaternion().fromArray(full, j + 4))
  let curved = 0
  for (let j = 0; j < full.length; j += 64) {
    const base = j + 32,
      tip = j + 48
    assert.ok(full[tip + 8] < full[base + 8] && full[tip + 15] < full[base + 15])
    const proximal = direction(base),
      distal = direction(tip)
    if (proximal.dot(distal) < 0.995) curved++
    const half = (full[base + 10] * 0.21) / 0.159
    const hinge = new Vector3().fromArray(full, base).addScaledVector(proximal, half)
    const end = new Vector3().fromArray(full, tip).addScaledVector(distal, -half)
    assert.ok(hinge.distanceTo(end) < 1e-6)
  }
  assert.ok(curved > 1000)
  program.setLayerSolo('/Head')
  const head = paint({}, 2)
  for (let j = 0; j < head.length; j += 16) assert.ok(head[j + 10] < 0.006)
  coat.dispose()
})
