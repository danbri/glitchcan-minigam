import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { startWaysNow } from '../scripts/garments/start-file.mjs'
import start from '../src/engine/ana/start-body.json' with { type: 'json' }
// after start-file.mjs, which gives Node a table of the data files
const [{ START, startShapes }, { solve }, { clothWay, open }] = await Promise.all(['ana/start-body', 'characters/body-design', 'ana/clothes-follow'].map((f) => import(`../src/engine/${f}.js`)))

test('the stored numbers of the start body are those of its design', () => {
  const now = solve(START).numbers, same = (a, b, at) => (typeof a === 'number' ? assert.ok(Math.abs(a - b) < 1e-3, at) : Object.keys(a).forEach((k) => same(a[k], b[k], at + '.' + k)))
  same(start.numbers, now, 'numbers'); assert.equal(startShapes(), startShapes())
})
test('the file of the clothes belongs to the start body, the clothes and the tissue volume of now', async () => {
  const file = open(Uint8Array.from(gunzipSync(readFileSync(new URL('../public/characters/ana-clothes-start.bin', import.meta.url)))).buffer), now = await startWaysNow(); assert.equal(file.length, now.length)
  file.forEach((w, g) => { assert.equal(w.length, now[g].length); let most = 0, long = 0; for (let i = 0; i < w.length; i++) { most = Math.max(most, Math.abs(w[i] - now[g][i])); long = Math.max(long, Math.abs(w[i])) } assert.ok(most < 6e-5, 'garment ' + g + ': ' + most); assert.ok(long > 0.01 && long < 0.05) })
})
test('a point goes with its skin nodes, and nothing moves on the same body', () => {
  const bound = { node: Uint16Array.of(0, 1, 0, 0), share: Uint8Array.of(153, 102, 0, 0) }, normal = Float32Array.of(1, 0, 0, 0, 0, 1)
  const w = clothWay(bound, normal, [0.01, 0.02]); assert.ok(Math.abs(w[0] - 0.006) < 1e-6 && w[1] === 0 && Math.abs(w[2] - 0.008) < 1e-6); assert.deepEqual([...clothWay(bound, normal, [0, 0])], [0, 0, 0])
})
