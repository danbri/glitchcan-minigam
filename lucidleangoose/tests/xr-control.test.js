// The toolbar's VR control (src/engine/xr-control.js): docs/xr-everywhere-20261215.md
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { vrButton, xrReason } from '../src/engine/xr-control.js'

test('hidden only with no navigator.xr, and the "i" panel says why', () => {
  assert.equal(vrButton({ state: 'none' }).hidden, true)
  for (const state of ['checking', 'yes', 'unsupported']) assert.equal(vrButton({ state }).hidden, false, state)
  assert.match(xrReason('none'), /no WebXR/)
  assert.match(xrReason('unsupported'), /immersive-vr/)
  assert.equal(xrReason('yes'), null)
  assert.equal(xrReason('checking'), null)
})

test('no immersive-vr: shown, disabled, the reason as its title', () => {
  const b = vrButton({ state: 'unsupported' })
  assert.equal(b.disabled, true)
  assert.match(b.title, /^VR not available: .*immersive-vr/)
})

test('enabled in every view that has a scene or can hand over to one', () => {
  assert.equal(vrButton({ state: 'yes', ready: true }).disabled, false)
  assert.equal(vrButton({ state: 'checking', ready: true }).disabled, false)
  const loading = vrButton({ state: 'yes', ready: false })
  assert.equal(loading.disabled, true)
  assert.match(loading.title, /wait/)
  assert.equal(vrButton({ state: 'yes', busy: true }).disabled, true)
})

test('in VR the same button exits, even while the scene changes', () => {
  const b = vrButton({ state: 'yes', immersive: true, ready: false })
  assert.equal(b.disabled, false)
  assert.equal(b.title, 'Exit VR')
  assert.equal(b.label, 'Exit')
})

test('the title names the start view', () => {
  assert.equal(vrButton({ state: 'yes', screen: true }).title, 'Enter VR on a stationary screen')
  assert.equal(vrButton({ state: 'yes', screen: false }).title, 'Enter stereo VR')
})

test('comfort: scene-driven camera motion becomes fades, never continuous motion', async () => {
  const { comfortFade, COMFORT } = await import('../src/engine/xr-control.js')
  // a small drift (a follow camera's sway) is ignored
  assert.equal(comfortFade({ driftM: 0.1, stillMs: 5000, sinceSnapMs: 5000 }), false)
  // a flight under way: no fade until it settles ...
  assert.equal(comfortFade({ driftM: 40, stillMs: 0, sinceSnapMs: 100 }), false)
  // ... or until SNAP ms have gone by while it keeps moving
  assert.equal(comfortFade({ driftM: 40, stillMs: 0, sinceSnapMs: COMFORT.snap }), true)
  // arrived and still: one fade
  assert.equal(comfortFade({ driftM: 40, stillMs: COMFORT.settle, sinceSnapMs: 100 }), true)
  assert.equal(comfortFade({ driftM: NaN, stillMs: 1e9, sinceSnapMs: 1e9 }), false)
})
