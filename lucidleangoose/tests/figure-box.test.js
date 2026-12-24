// The box round her in the picture (boxOf in suit-body.js): the colour step looks at no point outside it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { REACH, boxOf } from '../src/engine/ana/suit-body.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => v.map((x) => x / Math.hypot(...v))
const look = (eye, to, f) => { const fw = unit(to.map((v, k) => v - eye[k])), rt = unit(cross(fw, [0, 1, 0])); return { eye, fw, rt, up: cross(rt, fw), f } }
test('every place of her skin is nearer to the middle of a link than REACH', async () => {
  const w = (await WebAssembly.instantiate(readFileSync(new URL('../docs/studies/ana-push/ana.wasm', import.meta.url)), {})).instance.exports; w.ana_who(0); w.ana_stand(1)
  const rest = Array.from({ length: 17 }, (_, b) => [0, 1, 2].map((k) => w.ana_rest(b, k))), b = readFileSync(new URL('../public/characters/ana-skin.bin', import.meta.url)), { points } = (await readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))).a
  let most = 0; for (let o = 0; o < points.length; o += 12) most = Math.max(most, Math.min(...rest.map((r) => Math.hypot(...[0, 1, 2].map((k) => points[o + k] / 1000 - r[k])))))
  assert.ok(most > 0.05 && most < REACH - 0.05, `${most.toFixed(3)} m`)
})
test('the box holds each point of each ball, and no more than it must', () => {
  let seed = 3; const some = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let n = 0; n < 400; n++) {
    const at = Array.from({ length: 9 }, () => 2 * some() - 1), eye = [6 * some() - 3, 2 * some(), 3 + 3 * some()], F = look(eye, [some(), some(), 0], 0.2 + 0.3 * some()), box = boxOf(at, 0.3, F, 300, 500); if (!box) continue
    for (let i = 0; i < 9; i += 3) for (let k = 0; k < 40; k++) { const v = unit([some() - 0.5, some() - 0.5, some() - 0.5]), p = v.map((x, c) => at[i + c] + 0.3 * x - eye[c]), d = (a) => a.reduce((s, x, c) => s + x * p[c], 0), x = 150 + (250 * d(F.rt)) / F.f / d(F.fw), y = 250 - (250 * d(F.up)) / F.f / d(F.fw)
      if (x < 0 || y < 0 || x >= 300 || y >= 500) continue; assert.ok(x >= box[0] - 0.01 && x <= box[0] + box[2] + 0.01 && y >= box[1] - 0.01 && y <= box[1] + box[3] + 0.01) }
  }
  assert.equal(boxOf([0, 0, 0], 0.3, look([0, 0, 0.2], [0, 0, 0], 0.3), 100, 100), null)
  const far = boxOf([0, 0, 0], 0.3, look([0, 0, 10], [0, 0, 0], 0.3), 100, 100); assert.ok(far[2] <= 13 && far[3] <= 13, far.join())
  const beside = boxOf([30, 0, 0], 0.3, look([0, 0, 10], [0, 0, 0], 0.3), 100, 100); assert.equal(beside[2], 0)
})
