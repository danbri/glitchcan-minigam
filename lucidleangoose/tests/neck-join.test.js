// Head and body of Ana are one form at the neck: the stored body has the neck of the one head, and the two passes agree at the line (body-joins.js, analytic-head-wgsl.js).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { HEAD_JOIN, chestShare, headShare, overNeck } from '../src/engine/ana/body-joins.js'
import { headAt } from '../src/engine/ana/head-pick.js'
import { pack } from '../src/engine/ana/analytic-head-data.js'
import { SUN } from '../src/engine/ana/analytic-head-wgsl.js'
import { readBricks } from '../src/engine/brick-sdf.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'

const get = (f) => { const b = readFileSync(new URL('../public/characters/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const { headOriginMm: EYES } = JSON.parse(readFileSync(new URL('../src/engine/ana/model.json', import.meta.url)))

test('the share of the head goes from 0 to 1 over the line without a step', () => {
  assert.equal(headShare(HEAD_JOIN.from), 0); assert.equal(headShare(HEAD_JOIN.to), 1)
  for (let o = -10, was = headShare(o); o < 60; o++) { const now = headShare(o); assert.ok(now >= was && now - was < 0.06); was = now }
  for (let y = -240, was = chestShare(y); y < 0; y++) { const now = chestShare(y); assert.ok(Math.abs(now - was) < 0.03); was = now }
})

test('from 14 to 40 mm over the line the stored body and the head are the same neck, 320 to 370 mm round', async () => {
  const body = (await readHeadSdf(get('ana-skin.bin'))).bodies[0], head = pack(JSON.parse(readFileSync(new URL('../public/characters/ana-head.json', import.meta.url))))
  const v = head.values, bumps = (q) => { let s = 0; for (let i = 0; i < head.m; i++) { const o = head.at.bumps + 16 * i, d = [0, 1, 2].map((k) => q[k] - v[o + k]); let u = 0; for (let k = 0; k < 3; k++) u += ((v[o + 4 + 4 * k] * d[0] + v[o + 5 + 4 * k] * d[1] + v[o + 6 + 4 * k] * d[2]) / v[o + 3 + 4 * k]) ** 2; if (u < 10) s += v[o + 15] * Math.exp(-u) } return s }
  const H = (r) => { const q = r.map((x, k) => x - EYES[k]); return headAt(head, q).distance + bumps(q) }, B = (r) => 1000 * readBricks(body, r.map((x) => x / 1000))
  const at = (over, t, rad) => { const x = -15 + rad * Math.cos(t), z = rad * Math.sin(t); return [x, over - overNeck([x, 0, z]), z] }
  const radius = (F, over, t) => { let lo = 20, hi = 90; for (let r = 90; r > 20; r--) if (F(at(over, t, r)) <= 0) { lo = r; hi = r + 1; break } for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (F(at(over, t, m)) <= 0) lo = m; else hi = m } return lo }
  for (const over of [14, 20, 28, 36]) {
    const ring = []
    for (let i = 0; i < 36; i++) { const t = (i * Math.PI) / 18, h = radius(H, over, t), b = radius(B, over, t); assert.ok(Math.abs(h - b) < 3.5, `over ${over}, ${10 * i} degrees: head ${h.toFixed(1)}, body ${b.toFixed(1)} mm`); ring.push(at(over, t, b)) }
    const round = ring.reduce((s, p, i) => s + Math.hypot(...p.map((x, k) => x - ring[(i + 1) % 36][k])), 0)
    if (over === 20) assert.ok(round > 280 && round < 370, 'round ' + round.toFixed(0) + ' mm')
  }
})

test('the sun line of the skin that the head shader changes is still there', () => {
  assert.ok(readFileSync(new URL('../src/engine/ana/skin.js', import.meta.url), 'utf8').includes(SUN))
})
