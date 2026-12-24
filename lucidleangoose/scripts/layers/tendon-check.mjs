// Tendons and muscles of foot and wrist against the bare skin, at rest: node scripts/layers/tendon-check.mjs [muscles.bin]
// Last lines: how deep the points of the foot lie in the bones (middle, 95 %, largest; the bones are stored to 3 mm).
// For each group and slice of 15 mm: surface points out of the skin or nearer than 2 mm, and the deepest one. The skin of the body ends near the wrist, so the hand is not in it. Record: docs/people-body/body-sdf.md.
import { readFileSync } from 'node:fs'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { openField } from './muscle-shape.mjs'
const root = new URL('../../', import.meta.url), m = await readHeadSdf(readFileSync(process.argv[2] ?? new URL('public/characters/ana-body-muscles.bin', root))), skin = openField(new URL('public/characters/ana-skin.bin', root), 'skin'), { corner, cell, bricks } = m.a, band = m.muscles.band, rows = new Map(), stiff = (await readHeadSdf(readFileSync(new URL('public/characters/ana-body-bones.bin', root)))).bodies.filter((b) => /^(foot|shin)$/.test(b.name)), touch = new Map()
for (const g of m.muscles.groups) for (let n = g.first; n < g.first + g.count; n++) {
  const a = 3 * cell[8 * n], e = 3 * cell[8 * n + 7], at = (u, r) => corner[a + r] + u * (corner[e + r] - corner[a + r]); if (corner[a + 1] > 0.2 && !(corner[a + 2] > 0.16 && corner[a + 1] < 1.0)) continue
  for (let k = 0; k < 729; k++) { if (Math.abs(bricks[729 * n + k]) * band > 0.0009 * 127) continue; const p = [at((k % 9) / 8, 0), at((Math.floor(k / 9) % 9) / 8, 1), at(Math.floor(k / 81) / 8, 2)]; if (p[1] > 0.15 && p[1] < 0.885) continue
    if (p[1] < 0.11) { const e = -1000 * Math.min(...stiff.map((b) => readBricks(b, p))), t = touch.get(g.name) ?? touch.set(g.name, { n: 0, in: [] }).get(g.name); t.n++; if (e > 0) t.in.push(e) }
    const d = -1000 * skin.at(p), y = Math.floor(p[1] / 0.015) * 15, id = g.name.padEnd(12) + String(y).padStart(4), r = rows.get(id) ?? { n: 0, out: 0, near: 0, least: 99, where: null }; r.n++; r.out += d < 0; r.near += d < 2; if (d < r.least) { r.least = d; r.where = p.map((v) => Math.round(1000 * v)) } rows.set(id, r) }
}
for (const [id, r] of [...rows].sort((a, b) => (a[0] < b[0] ? -1 : 1))) console.log(id, 'mm:', String(r.n).padStart(6), 'points, out', String(r.out).padStart(5), 'nearer than 2 mm', String(r.near).padStart(5), 'least depth', r.least.toFixed(1), 'at', r.where.join(' '))
for (const [name, t] of touch) { t.in.sort((a, b) => a - b); const at = (q) => (t.in[Math.min(t.in.length - 1, Math.floor(q * t.in.length))] ?? 0).toFixed(1); console.log(name, 'in the bones of the foot:', t.in.length, 'of', t.n, 'points; depth middle', at(0.5), '95 %', at(0.95), 'largest', at(1), 'mm; deeper than 2 mm:', t.in.filter((v) => v > 2).length) }
