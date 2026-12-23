// Measures the muscles of Ana against her skin at rest: node scripts/layers/muscles-check.mjs [muscles.bin] [map.ppm]
// Prints volumes, how deep the muscles lie under the skin, and the thickness of the layer between muscle and skin (the fat layer) by region.
// map.ppm: that thickness from the front, the side and the back as plain colours; grey: not measured. The skin of the body: env SUIT or public/characters/ana-suit.bin.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { fatOver, openField, surfaceOf } from './muscle-shape.mjs'
const { min, max, abs, floor, hypot, round } = Math, XYZ = [0, 1, 2], root = new URL('../../', import.meta.url)
const b = gunzipSync(readFileSync(process.argv[2] ?? new URL('public/characters/ana-body-muscles.bin', root))), L = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + L)), get = (k) => { const [at, n, t] = head.arrays[k], T = globalThis[t]; return new T(b.buffer.slice(b.byteOffset + 8 + L + at, b.byteOffset + 8 + L + at + n * T.BYTES_PER_ELEMENT)) }
const corner = get('corner'), cell = get('cell'), bricks = get('bricks'), { h, band, groups } = head.muscles, S = 8 * h
const suit = openField(process.env.SUIT ?? new URL('public/characters/ana-suit.bin', root), 'suit'), skinAt = (p) => max(suit.at(p), suit.at([p[0], p[1], -p[2]]))
const at = new Map(), key = (c) => c.map((v) => round(v / S * 64)).join(), base = Array.from(corner.subarray(0, 3)), cellOf = (p) => XYZ.map((k) => floor((p[k] - base[k]) / S + 1e-6))
groups.forEach((g, i) => { for (let q = g.first; q < g.first + g.count; q++) { const c = XYZ.map((k) => round((corner[3 * cell[8 * q] + k] - base[k]) / S)), k = c.join(); if (!at.has(k)) at.set(k, []); at.get(k).push([q, i]) } }); void key
/** Smallest distance to a muscle or tendon at p, or null when no brick is there. */
const flesh = (p) => { const c = cellOf(p), l = at.get(c.join()); if (!l) return null; const u = XYZ.map((k) => max(0, min(7.999, (p[k] - base[k]) / h - 8 * c[k]))), i = u.map(floor), f = u.map((v, k) => v - i[k]); let best = 9, who = 0; for (const [q, g] of l) { let d = 0; for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; d += o.reduce((s, v, r) => s * (v ? f[r] : 1 - f[r]), 1) * bricks[729 * q + i[0] + o[0] + 9 * (i[1] + o[1] + 9 * (i[2] + o[2]))] } if (d < best) { best = d; who = g } } return [best / 127 * band, who] }
const all = groups.filter((g) => g.kind === 'muscle').reduce((s, g) => s + g.litres, 0) * 2
console.log('muscle, both sides:', all.toFixed(1), 'l =', (all * 1.06).toFixed(1), 'kg')
// depth of the surface of the muscles under the skin
const depth = groups.map(() => [])
groups.forEach((g, i) => { for (let q = g.first; q < g.first + g.count; q++) for (let v = 0; v < 729; v++) { if (abs(bricks[729 * q + v]) > 14) continue; const p = XYZ.map((k) => corner[3 * cell[8 * q] + k] + h * (floor(v / 9 ** k) % 9)); if (p[1] < 0.1 || p[1] > 1.42 || (p[2] > 0.19 && p[1] < 0.87)) continue; const s = skinAt(p); if (s > -0.0155) depth[i].push(-s + bricks[729 * q + v] / 127 * band) } })
for (const [i, g] of groups.entries()) if (depth[i].length) { const d = depth[i].sort((x, y) => x - y), n = d.length; console.log(g.name.padEnd(16), 'nearest to the skin', (1000 * d[0]).toFixed(1), 'mm; 1 % lie nearer than', (1000 * d[floor(n / 100)]).toFixed(1), 'mm; under 4 mm:', (100 * d.filter((x) => x < 0.0039).length / n).toFixed(1), '% of the surface near the skin') }
// thickness between skin and muscle, along the way in
const armLine = (y) => 0.184 + 0.051 * max(0, min(1, (1.379 - y) / 0.515)), region = (p, n) => { const [x, y, z] = p; if (y < 0.1) return null; if (y < 1.36 && y > 0.87 && hypot(x + 0.015, z - armLine(y)) < 0.062 && z > armLine(y) - 0.045) return y > 1.12 ? (n[0] > 0 ? 'upper arm front' : 'upper arm back') : 'forearm'; if (y < 0.46) return n[0] > 0 ? 'lower leg front' : 'calf'; if (y < 0.80) return n[0] > 0 ? 'thigh front' : 'thigh back'; if (y < 1.0) return n[0] < -0.4 ? 'seat' : n[2] > 0.6 ? 'hip' : n[0] > 0.4 ? 'groin and lower belly' : null; if (y < 1.16) return n[0] > 0.5 ? 'belly' : n[0] < -0.4 ? 'loin' : 'flank'; return n[0] > 0 ? 'chest' : 'back' }
const thick = (p, n) => { for (let d = 0; d < 0.045; d += 0.0005) { const f = flesh(p.map((v, k) => v - n[k] * d)); if (f && f[0] < 0.0004) return d } return null }
const seen = new Map(); for (const s of surfaceOf({ ...suit, at: skinAt }, [-0.2, 0, 0], [0.24, 1.43, 0.31], 0.009)) { const r = region(s.p, s.n); if (!r) continue; const t = thick(s.p, s.n); if (!seen.has(r)) seen.set(r, []); seen.get(r).push([t, fatOver(s.p, s.n, /arm/.test(r) && !/groin/.test(r))]) }
for (const [r, l] of [...seen].sort()) { const t = l.filter((x) => x[0] !== null).map((x) => x[0]).sort((x, y) => x - y), q = (v) => (1000 * t[floor(v * (t.length - 1))]).toFixed(1); console.log(r.padEnd(22), 'layer mm: median', q(0.5), ' 10 %', q(0.1), ' 90 %', q(0.9), '; wanted', (1000 * l.reduce((s, x) => s + x[1], 0) / l.length).toFixed(1), '; no muscle found', (100 * (1 - t.length / l.length)).toFixed(0), '%') }
if (process.argv[3]) {
  const PX = 0.003, W = 210, H = 480, img = Buffer.alloc(3 * 3 * W * H, 24), ramp = [[0, [90, 40, 140]], [4, [60, 90, 200]], [8, [40, 170, 170]], [12, [130, 200, 80]], [16, [240, 190, 60]], [20, [230, 110, 40]], [30, [200, 50, 40]]]
  const colour = (mm) => { for (let i = 1; i < ramp.length; i++) if (mm <= ramp[i][0]) { const [a, p] = ramp[i - 1], [c, q] = ramp[i], t = (mm - a) / (c - a); return p.map((v, k) => v + t * (q[k] - v)) } return ramp.at(-1)[1] }
  const E = 0.004, normal = (p) => { const n = XYZ.map((k) => skinAt(p.map((v, r) => v + (r === k ? E : 0))) - skinAt(p.map((v, r) => v - (r === k ? E : 0)))), l = hypot(...n) || 1; return n.map((v) => v / l) }
  ;[[(u, v, d) => [0.25 - d, v, u], [-1, 0, 0]], [(u, v, d) => [u, v, 0.32 - d], [0, 0, -1]], [(u, v, d) => [d - 0.25, v, -u], [1, 0, 0]]].forEach(([place], view) => {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = (i - W / 2) * PX, v = 1.44 - j * PX, o = (z) => [z[0], z[1], abs(z[2])]; let hit = null
      for (let d = 0; d < 0.5; ) { const p = o(place(u, v, d)), s = skinAt(p); if (s < 0.0004) { hit = p; break } d += max(0.0008, s * 0.9) }
      if (!hit) continue; const n = normal(hit), t = hit[1] > 1.42 || hit[1] < 0.1 ? null : thick(hit, n), way = place(0, 0, 0).map((v0, k) => v0 - place(0, 0, 1)[k]), light = 0.55 + 0.45 * abs(n[0] * way[0] + n[2] * way[2]), c = t === null ? [120, 120, 120] : colour(1000 * t); for (const k of XYZ) img[3 * (j * 3 * W + view * W + i) + k] = c[k] * light
    }
  })
  writeFileSync(process.argv[3], Buffer.concat([Buffer.from(`P6 ${3 * W} ${H} 255\n`), img]))
}
