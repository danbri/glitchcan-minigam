// The normals go over the border between hand and forearm without a step (src/engine/ana/wrist.js), in the finished clothes mesh of both bodies.
import test from 'node:test'
import assert from 'node:assert/strict'
import { rest } from '../scripts/garments/figure-node.mjs'
import { border } from '../src/engine/ana/wrist.js'
const { clothesMesh } = await import('../src/engine/ana/clothes-mesh.js'), { who } = await import('../scripts/garments/figure-node.mjs')

for (const real of [false, true]) test(`body ${real ? 3 : 2}: no step of more than 3 degrees at the wrist`, async () => {
  const mesh = await clothesMesh(who, await rest(real), real), a = mesh.userData, P = (i) => a.pos.subarray(3 * i, 3 * i + 3), N = (i) => a.nor.subarray(3 * i, 3 * i + 3)
  for (const side of [1, -1]) {
    const { free } = border({ ...a, n: a.n }, mesh.geometry.index.array, 0.852, side), over = (e) => P(e[2])[1] > (P(e[0])[1] + P(e[1])[1]) / 2, arm = free.filter(over), hand = free.filter((e) => !over(e)); assert.ok(arm.length > 15 && hand.length > 30, `${arm.length} ${hand.length}`)
    let most = 0
    for (const [i] of hand) {
      let best = [1]; for (const [u, v] of arm) { const s = P(u), d = [0, 1, 2].map((k) => P(v)[k] - s[k]), q = Math.min(1, Math.max(0, d.reduce((t, x, k) => t + x * (P(i)[k] - s[k]), 0) / d.reduce((t, x) => t + x * x, 1e-12))), h = Math.hypot(...[0, 1, 2].map((k) => s[k] + q * d[k] - P(i)[k])); if (h < best[0]) best = [h, u, v, q] }
      if (best[0] > 0.0005) continue; const n = [0, 1, 2].map((k) => N(best[1])[k] * (1 - best[3]) + N(best[2])[k] * best[3]), dot = n.reduce((t, x, k) => t + x * N(i)[k], 0) / Math.hypot(...n) / Math.hypot(...N(i)); most = Math.max(most, (Math.acos(Math.min(1, dot)) * 180) / Math.PI)
    }
    assert.ok(most < 3, `side ${side}: ${most.toFixed(1)} degrees`)
  }
})
