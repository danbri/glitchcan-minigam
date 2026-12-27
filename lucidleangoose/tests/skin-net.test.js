// The finer net on the stored skin (suit-body.js, netWGSL): which way its triangles turn, and how near it is to the stored skin. The fit is the one of fitWGSL, without the small forms of formAt().
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { readBricks } from '../src/engine/brick-sdf.js'
import { NET, NET_FROM, NET_POINTS, netTriangles } from '../src/engine/ana/suit-body.js'

const u = readFileSync(new URL('../public/characters/ana-skin.bin', import.meta.url)), { a, bodies: [b] } = await readHeadSdf(u.buffer.slice(u.byteOffset, u.byteOffset + u.length))
const count = a.cage.length / 3, at = (i, o) => [0, 1, 2].map((k) => a.points[12 * i + o + k]), mix = (v, w) => [0, 1, 2].map((k) => w[0] * v[0][k] + w[1] * v[1][k] + w[2] * v[2][k]), skin = (p) => 1000 * readBricks(b, p.map((x) => x / 1000))
const shares = []; for (let i = 0; i <= NET; i++) for (let j = 0; j <= NET - i; j++) shares.push([i / NET, j / NET, 1 - (i + j) / NET])
const fitted = (v, m, w) => { const p = mix(v, w), n = mix(m, w), long = Math.max(Math.hypot(...n), 0.2); let s = 0, best = 0, least = 1e9; for (let k = 0; k < 14; k++) { const d = skin(p.map((x, i) => x + (n[i] / long) * s)); if (Math.abs(d) < least) { least = Math.abs(d); best = s } if (least < 0.02) break; s = Math.min(26, Math.max(-26, s - 0.8 * Math.min(4, Math.max(-4, d)))) } return p.map((x, i) => x + (n[i] / long) * best) }

test('each point of the net belongs to its own triangle of the cage', () => {
  const t = netTriangles(a); assert.equal(t.length, 3 * count * NET * NET); assert.equal(NET_POINTS, shares.length)
  assert.ok(t.every((p, i) => Math.floor(p / NET_POINTS) === Math.floor(i / (3 * NET * NET))))
})

test('the net is near the stored skin and its triangles look out', () => {
  const list = netTriangles(a), each = 3 * NET * NET, off = []; let turned = 0, all = 0
  for (let t = 0; t < count; t += 3) {
    const id = [0, 1, 2].map((k) => a.cage[3 * t + k]), v = id.map((i) => at(i, 0)), m = id.map((i) => at(i, 4)), p = shares.map((w) => fitted(v, m, w))
    const one = list.slice(t * each, (t + 1) * each).map((x) => x - t * NET_POINTS)
    for (let k = 0; k < each; k += 3) {
      const q = [p[one[k]], p[one[k + 1]], p[one[k + 2]]], e = [1, 2].map((j) => q[j].map((x, i) => x - q[0][i])), c = [e[0][1] * e[1][2] - e[0][2] * e[1][1], e[0][2] * e[1][0] - e[0][0] * e[1][2], e[0][0] * e[1][1] - e[0][1] * e[1][0]], n = mix(m, [1 / 3, 1 / 3, 1 / 3])
      all++; if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] <= 0) turned++
      for (const w of [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) off.push(Math.abs(skin(mix(q, w))))
    }
  }
  off.sort((x, y) => x - y); const share = (x) => off[Math.floor(x * (off.length - 1))]
  assert.ok(turned / all < 0.002, `${turned} of ${all} look in`)
  assert.ok(share(0.5) < 0.1 && share(0.99) < NET_FROM * 1.4 && share(0.999) < 2, [0.5, 0.99, 0.999, 1].map((x) => share(x).toFixed(2)).join(' '))
})
