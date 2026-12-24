// The stored noise of the skin (noise.js) holds the values that sm_hash() in skin-material.js works out, and sm_value() in light.js gives the same as sm_noise(p).w.
import test from 'node:test'
import assert from 'node:assert/strict'
import { noiseAt, noiseGrid } from '../src/engine/ana/noise.js'

const smooth = (f) => f * f * f * (f * (f * 6 - 15) + 10), g = noiseGrid(), stored = (x, y, z) => g[(x & 31) + 32 * ((y & 31) + 32 * (z & 31))] / 255
/** Linear filter with repeat, as a sampler does it: c in cells, the middle of the first cell at 0.5. */
const read = (c) => { const p = c.map((v) => v - 0.5), i = p.map(Math.floor), f = p.map((v, k) => v - i[k]); let s = 0; for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; s += o.reduce((w, b, j) => w * (b ? f[j] : 1 - f[j]), 1) * stored(i[0] + o[0], i[1] + o[1], i[2] + o[2]) } return s }
const mixed = (p) => { const i = p.map(Math.floor), u = p.map((v, k) => smooth(v - i[k])); let s = 0; for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; s += o.reduce((w, b, j) => w * (b ? u[j] : 1 - u[j]), 1) * noiseAt((i[0] + o[0]) & 31, (i[1] + o[1]) & 31, (i[2] + o[2]) & 31) } return s }

test('one filtered read is the noise of eight random values', () => {
  let most = 0; for (let n = 0; n < 4000; n++) { const p = [0, 1, 2].map((k) => (noiseAt(n & 31, n >> 5, k) - 0.5) * 300 + n * 0.013), i = p.map(Math.floor); most = Math.max(most, Math.abs(read(p.map((v, k) => i[k] + 0.5 + smooth(v - i[k]))) - mixed(p))) }
  assert.ok(most <= 0.5 / 255 + 1e-9, String(most))
})
test('the random values are spread evenly', () => { const n = [0, 0, 0, 0]; g.forEach((v) => n[v >> 6]++); n.forEach((c) => assert.ok(Math.abs(c / g.length - 0.25) < 0.015, n.join(' '))) })
