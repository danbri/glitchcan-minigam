// Sun shadow fit (src/engine/gpu-shadow.js; docs/beauty-20261215.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector4 } from 'three'
import { fitShadow, shadowOptions } from '../src/engine/gpu-shadow.js'

const clip = (m, p) => new Vector4(p[0], p[1], p[2], 1).applyMatrix4(m)
const sunAt = (elevDeg, azDeg) => {
  const e = (elevDeg * Math.PI) / 180,
    a = (azDeg * Math.PI) / 180
  // x east, y up, z south (the Docklands frame); azimuth from north, clockwise.
  return [Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)]
}
const base = { up: [0, 1, 0], eye: [100, 0.6, 40], forward: [1, 0, 0], half: 11, reach: 240, size: 2048 }

test('fit: the box holds the ground round the eye and ahead of it', () => {
  const fit = fitShadow({ ...base, sun: sunAt(8, 290) })
  for (const p of [
    base.eye,
    [base.eye[0] + 8, 0.4, base.eye[2]],
    [base.eye[0] - 3, 0.4, base.eye[2] + 4],
  ]) {
    const c = clip(fit.matrix, p)
    assert.ok(Math.abs(c.x) < 1 && Math.abs(c.y) < 1, 'inside: ' + p)
    assert.ok(c.z > 0 && c.z < 1)
  }
  // A caster 200 world units toward the sun from the eye lands on the eye's place (to the sun's
  // quantum, 1/512 a component), nearer the sun (smaller z).
  const s = sunAt(8, 290)
  const top = base.eye.map((x, i) => x + s[i] * 200)
  const a = clip(fit.matrix, base.eye),
    b = clip(fit.matrix, top)
  assert.ok(Math.abs(a.x - b.x) < (200 * 2e-3) / 11 && Math.abs(a.y - b.y) < (200 * 2e-3) / 11)
  assert.ok(b.z < a.z && b.z > 0)
  assert.ok(Math.abs(fit.texel - 22 / 2048) < 1e-12)
})

test('fit: none with the sun under the horizon', () => {
  assert.equal(fitShadow({ ...base, sun: sunAt(-2, 250) }), null)
  assert.equal(fitShadow({ ...base, sun: sunAt(0.3, 250) }), null)
  assert.ok(fitShadow({ ...base, sun: sunAt(2, 250) }))
})

test('fit: small moves of the eye and of the sun keep the key (no redraw)', () => {
  const a = fitShadow({ ...base, sun: sunAt(30, 200) })
  const b = fitShadow({ ...base, sun: sunAt(30.01, 200.01), eye: [100.05, 0.6, 40.03] })
  assert.equal(a.key, b.key)
  const far = fitShadow({ ...base, sun: sunAt(30, 200), eye: [104, 0.6, 40] })
  assert.notEqual(a.key, far.key)
})

test('options: tiers and the query', () => {
  const desk = shadowOptions('', '', 'desktop')
  assert.deepEqual([desk.on, desk.size, desk.taps], [true, 2048, 4])
  const quest = shadowOptions('', '#moglob?tier=quest', 'quest')
  assert.deepEqual([quest.on, quest.size, quest.taps], [true, 1024, 1])
  assert.ok(quest.half < desk.half && quest.reach < desk.reach)
  // On or off is the compositor's layers node (world.shadows), not a URL flag.
  assert.equal(shadowOptions('?shadows=0', '', 'desktop').on, true)
  assert.equal(shadowOptions('?shadowsize=512', '', 'desktop').size, 512)
})
