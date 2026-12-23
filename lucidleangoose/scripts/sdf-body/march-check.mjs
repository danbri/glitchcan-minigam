// Holes in the plain suit: the march of suitFragment (src/engine/ana/suit-body.js) on the CPU, left leg, rest pose. It counts rays that go more than one pixel below the surface but get no hit in any tetrahedron.
// Run: node scripts/sdf-body/march-check.mjs [rays 5000] [lowest height, mm 440] [highest 600] [step in an empty brick: 'cell' for one cell; left out, the band as in the shader]. About one second for 5,000 rays. Above 700 mm the thighs touch, and rays that come in through the right one count wrongly as lost.
// For a bent knee give place() the posed corners. Record: docs/people-body/garments.md, "Faults".
import { readFileSync } from 'node:fs'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
const [RAYS, LO, HI] = [5000, 440, 600].map((v, i) => +(process.argv[2 + i] ?? v)), CELL = process.argv[5] === 'cell'
const d0 = await readHeadSdf(readFileSync(new URL('../../public/characters/ana-suit.bin', import.meta.url))), { points: P, cage, thick } = d0.a, B = d0.bodies[0], dist = (p) => 1000 * readBricks(B, p.map((v) => v / 1000))
const place = (q) => { const i = q[0], o = q[1] ? thick[2 * i] : -thick[2 * i + 1]; return [0, 1, 2].map((k) => P[12 * i + k] + P[12 * i + 4 + k] * o) }, T = [0, 1, 2, 5, 0, 1, 4, 5, 0, 3, 4, 5]
const sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const tets = []; for (let t = 0; t < cage.length; t += 3) { const y = P[12 * cage[t] + 1]; if (y < LO - 60 || y > HI + 60 || P[12 * cage[t] + 2] < 0) continue; for (let k = 0; k < 3; k++) { const w = [0, 1, 2, 3].map((j) => { const v = T[4 * k + j]; return place([cage[t + (v % 3)], v > 2 ? 1 : 0]) }), a = sub(w[1], w[0]), b = sub(w[2], w[0]), c = sub(w[3], w[0]), det = dot(a, cross(b, c)); tets.push({ w0: w[0], g: [cross(b, c), cross(c, a), cross(a, b)].map((v) => v.map((x) => x / det)), k, det }) } }
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), EYE = 3000
const count = { rays: 0, miss: 0, 'after 28 steps': 0, 'jumped over the surface': 0 }, lost = []
for (let r = 0; r < RAYS; r++) {
  const turn = 2 * Math.PI * rnd(), y = LO + (HI - LO) * rnd(), side = 130 * (rnd() - 0.5), dir = [Math.cos(turn), 0.12, Math.sin(turn)], l = Math.hypot(...dir), eye = dir.map((v, k) => [0, y, 90][k] + (EYE * v) / l), aim = [-Math.sin(turn) * side, y, 90 + Math.cos(turn) * side], u = sub(aim, eye), ul = Math.hypot(...u), ray = u.map((v) => v / ul), px = 2.4
  // Ground truth: does the ray go more than one pixel below the surface?
  let deep = 9; for (let t = EYE - 160; t < EYE + 160; t += 1) { const p = [0, 1, 2].map((k) => eye[k] + ray[k] * t); if (p[2] > 5) deep = Math.min(deep, dist(p)) } if (deep > -px) continue
  count.rays++; const seen = []; let hit = false, spent = false, jumped = false
  for (const t of tets) { const v = sub(eye, t.w0), s = t.g.map((g) => dot(g, v)), ds = t.g.map((g) => dot(g, ray)), b = [1 - s[0] - s[1] - s[2], ...s], db = [-ds[0] - ds[1] - ds[2], ...ds]; let a = -1e9, e = 1e9, from = -1, to = -1
    for (let k = 0; k < 4; k++) { const x = -b[k] / db[k]; if (db[k] > 0) { if (x > a) { a = x; from = k } } else if (x < e) { e = x; to = k } } if (!(a < e)) continue
    const cap = t.k === 2 && from === 0 ? 1 : 0; if (to === 3 && t.k === 0) e += 4; let x = 0, d = dist([0, 1, 2].map((k) => eye[k] + ray[k] * a)); const end = e - a; seen.push([a.toFixed(1), e.toFixed(1), t.k, 'from ' + from + ' to ' + to, 'd ' + d.toFixed(2), 'end ' + dist([0, 1, 2].map((k) => eye[k] + ray[k] * e)).toFixed(2)].join(' '))
    if (d <= 0) { if (cap === 1 || d > -Math.max(0.1, px)) { hit = true; break } } else { let i = 0; for (; i < 28; i++) { x += CELL && d > 999 * B.band ? 1000 * B.h : Math.max(d, 0.03); if (x > end + px) { jumped ||= dist([0, 1, 2].map((k) => eye[k] + ray[k] * e)) < 0; break } d = dist([0, 1, 2].map((k) => eye[k] + ray[k] * (a + x))); if (d < 0.05) { hit = true; break } } if (hit) break; if (i === 28) spent = true } }
  if (!hit) { count.miss++; if (spent) count['after 28 steps']++; else if (jumped) count['jumped over the surface']++; lost.push([aim.map((v) => Math.round(v)).join(), 'deep ' + deep.toFixed(1), ...seen.sort((a, b) => parseFloat(a) - parseFloat(b))]) }
}
console.log(count); for (const l of lost.slice(0, 4)) console.log(l.join('\n   '))
