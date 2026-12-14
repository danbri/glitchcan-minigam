import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import {
  QUEST,
  budgetWarnings,
  chooseXRPath,
  foveationChoice,
  frameRateChoice,
  glProjection,
  sessionUsesWebGPU,
  wantsXRAdapter,
  xrgpuMode,
} from '../src/engine/quest-xr.js'
import { createRig } from '../src/engine/rook-xr.js'

test('frame rate: 90 Hz when listed, ?xrhz override, native leaves it', () => {
  const quest = [72, 80, 90, 120]
  assert.equal(frameRateChoice(quest, 72, ''), 90)
  assert.equal(frameRateChoice(new Float32Array(quest), 72, ''), 90)
  assert.equal(frameRateChoice(quest, 90, ''), null, 'already at 90')
  assert.equal(frameRateChoice([72, 80], 72, ''), null, '90 not listed')
  assert.equal(frameRateChoice(quest, 72, '?xrhz=120'), 120)
  assert.equal(frameRateChoice(quest, 90, '?xrhz=72'), 72, 'the old behaviour on request')
  assert.equal(frameRateChoice(quest, 72, '?xrhz=60'), null, 'only listed rates')
  assert.equal(frameRateChoice(quest, 72, '?xrhz=native'), null)
  assert.equal(frameRateChoice(quest, 72, '?xrhz=off'), null)
  assert.equal(frameRateChoice(undefined, 72, ''), null, 'no supportedFrameRates')
  assert.equal(frameRateChoice([], 72, ''), null)
})

test('foveation: default 0.4 on a headset, ?xrfov clamps, off is 0', () => {
  assert.equal(foveationChoice('', true), 0.4)
  assert.equal(foveationChoice('', false), null)
  assert.equal(foveationChoice('?xrfov=1', true), 1)
  assert.equal(foveationChoice('?xrfov=0.25', false), 0.25)
  assert.equal(foveationChoice('?xrfov=7', true), 1)
  assert.equal(foveationChoice('?xrfov=-1', true), 0)
  assert.equal(foveationChoice('?xrfov=off', true), 0)
  assert.equal(foveationChoice('?xrfov=abc', true), 0.4)
})

test('?xrgpu modes and the adapter request', () => {
  assert.equal(xrgpuMode(''), 'off')
  assert.equal(xrgpuMode('?xrgpu=1'), 'force')
  assert.equal(xrgpuMode('?xrgpu=force'), 'force')
  assert.equal(xrgpuMode('?xrgpu=auto'), 'auto')
  assert.equal(xrgpuMode('?xrgpu=0'), 'off')
  const env = { navigator: { xr: {} }, XRGPUBinding: function () {} }
  assert.equal(wantsXRAdapter('?xrgpu=1', env), true)
  assert.equal(wantsXRAdapter('', env), false, 'default: no xrCompatible adapter request')
  assert.equal(wantsXRAdapter('?xrgpu=1', { navigator: {} , XRGPUBinding: function () {} }), false)
  assert.equal(wantsXRAdapter('?xrgpu=1', { navigator: { xr: {} } }), false)
})

test('path selection: copy unless everything is present', () => {
  const all = { hasXR: true, hasBinding: true, xrCompatible: true }
  assert.equal(chooseXRPath({ ...all }).path, 'copy', 'default mode is off')
  assert.equal(chooseXRPath({ ...all, mode: 'force' }).path, 'gpu')
  assert.equal(chooseXRPath({ ...all, mode: 'auto' }).path, 'gpu')
  assert.match(chooseXRPath({ ...all, mode: 'force', hasXR: false }).why, /navigator\.xr/)
  assert.match(chooseXRPath({ ...all, mode: 'force', hasBinding: false }).why, /XRGPUBinding/)
  assert.match(chooseXRPath({ ...all, mode: 'force', xrCompatible: false }).why, /xrCompatible/)
  // An earlier failure in this tab: auto falls back, force still tries.
  assert.equal(chooseXRPath({ ...all, mode: 'auto', failed: 'boom' }).path, 'copy')
  assert.equal(chooseXRPath({ ...all, mode: 'force', failed: 'boom' }).path, 'gpu')
})

test('session feature check', () => {
  assert.equal(sessionUsesWebGPU({ enabledFeatures: ['local-floor', 'webgpu'] }), true)
  assert.equal(sessionUsesWebGPU({ enabledFeatures: ['local-floor'] }), false)
  assert.equal(sessionUsesWebGPU({}), null)
})

test('a [0,1] projection converts back to the engine convention', () => {
  // A GL projection, its [0,1] form (z01 = (z_gl + w) / 2), and back.
  const camera = new PerspectiveCamera(90, 1.1, 0.1, 1300)
  const gl = Float32Array.from(camera.projectionMatrix.elements)
  gl[8] = 0.07 // an asymmetric lens
  const zeroOne = Float32Array.from(gl)
  for (let i = 2; i < 16; i += 4) zeroOne[i] = (gl[i] + gl[i + 1]) / 2
  const back = glProjection(zeroOne)
  for (let i = 0; i < 16; i++) assert.ok(Math.abs(back[i] - gl[i]) < 1e-5, 'element ' + i)
  // rook-xr's eye() gives the same WebGPU camera from the converted matrix.
  const rig = createRig()
  const a = new PerspectiveCamera(),
    b = new PerspectiveCamera()
  const transform = { position: { x: 0, y: 1.6, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } }
  rig.eye(a, { transform, projectionMatrix: gl })
  rig.eye(b, { transform, projectionMatrix: back })
  for (let i = 0; i < 16; i++)
    assert.ok(Math.abs(a.projectionMatrix.elements[i] - b.projectionMatrix.elements[i]) < 1e-4)
})

test('budget warnings use the Quest numbers', () => {
  assert.equal(QUEST.draws, 120)
  assert.equal(QUEST.trianglesPerEye, 750000)
  assert.deepEqual(budgetWarnings({ draws: 80, triangles: 300000 }), [])
  assert.deepEqual(budgetWarnings({ draws: 154, triangles: 900000, textureMB: 300 }), [
    'draws 154 > 120',
    'triangles/eye 900k > 750k',
    'textures 300 MB > 256 MB',
  ])
  assert.deepEqual(budgetWarnings({}), [])
})
