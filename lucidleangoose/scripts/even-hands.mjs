// Make the two hands of a person one form: node scripts/even-hands.mjs [F|M ...]. Changes docs/studies/hands/hand-<form>.bin in place, after build-hand-skin.py. The source mesh has two different hands.
// The right hand goes half of the way to the mirror image of the left one; then the left hand goes on to the mirror image of that. Triangles and the places in the picture stay as they are, so no seam opens at the wrist;
// from there on up each hand still goes over into its own forearm. Measure it with scripts/layers/hands-look.mjs. Then run scripts/garments/mesh-file.mjs. Record: docs/people-body/hands.md.
import { readFileSync, writeFileSync } from 'node:fs'

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }
/** Nearest point of a triangle as shares of its corners. */
function near(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return [1, 0, 0]
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0]; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); return [1 - t, t, 0] }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1]; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); return [1 - t, 0, t] }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 >= d3 && d5 >= d6) { const t = (d4 - d3) / (d4 - d3 + d5 - d6); return [0, 1 - t, t] } const q = 1 / (va + vb + vc); return [1 - (vb + vc) * q, vb * q, vc * q]
}
const PARTS = 32, part = (b) => (b % 16 ? Math.floor(((b % 16) - 1) / 3) + 1 : 0) // 0 palm, 1 to 4 fingers, 5 thumb
for (const form of process.argv.length > 2 ? process.argv.slice(2) : ['F']) {
  const file = new URL(`../docs/studies/hands/hand-${form}.bin`, import.meta.url), raw = readFileSync(file), d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), n = d.getUint32(4, true), m = d.getUint32(8, true), at = (i) => 12 + 40 * i, index = Array.from({ length: m }, (_, j) => d.getUint32(12 + 40 * n + 4 * j, true))
  // Each side in the frame of a right hand; points at one place are one point.
  const side = [1, -1].map((s) => {
    const names = new Map(), of = new Map(), P = [], W = [], H = [], tri = []
    for (let i = 0; i < n; i++) if (Math.sign(d.getInt16(at(i) + 6, true)) === s) {
      const p = [0, 2, 4].map((k) => d.getInt16(at(i) + 24 + k, true)), key = p.join(); let j = names.get(key); if (j === undefined) { j = P.length; names.set(key, j); P.push([p[0] / 100, p[1] / 100, (s * p[2]) / 100]); const w = new Float64Array(PARTS); for (let k = 0; k < 4; k++) w[raw[at(i) + 32 + k]] += raw[at(i) + 36 + k] / 255; W.push(w); H.push(raw[at(i) + 30] / 255) } of.set(i, j) }
    for (let j = 0; j < m; j += 3) if (of.has(index[j])) { const t = [0, 1, 2].map((k) => of.get(index[j + k])); if (new Set(t).size === 3) tri.push(s > 0 ? t : [t[0], t[2], t[1]]) }
    const next = P.map(() => new Set()); for (const [a, b, c] of tri) { next[a].add(b).add(c); next[b].add(a).add(c); next[c].add(a).add(b) }
    return { s, of, P, W, H, tri, next: next.map((x) => [...x]), group: W.map((w) => { const g = new Float64Array(6); w.forEach((v, b) => { g[part(b)] += v }); return g }) }
  })
  const normals = ({ P, tri }) => { const N = P.map(() => [0, 0, 0]); for (const t of tri) { const f = cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])); for (const i of t) for (let k = 0; k < 3; k++) N[i][k] += f[k] } return N.map(unit) }
  /** For each point of A the nearest place on B: only on the same finger or the palm, and only where the skin looks the same way. */
  const find = (A, B) => {
    const NA = normals(A), NB = normals(B), box = B.tri.map((t) => [0, 1, 2].map((k) => [Math.min(...t.map((i) => B.P[i][k])), Math.max(...t.map((i) => B.P[i][k]))]))
    return A.P.map((p, i) => { let best = 1e9, out = null; for (let j = 0; j < B.tri.length; j++) { const t = B.tri[j], b = box[j]; let gap = 0; for (let k = 0; k < 3; k++) gap += Math.max(0, b[k][0] - p[k], p[k] - b[k][1]) ** 2; if (gap >= best) continue; if (dot(NA[i], NB[t[0]]) < 0.2) continue; let same = 0; for (let g = 0; g < 6; g++) same += Math.min(A.group[i][g], Math.max(...t.map((q) => B.group[q][g]))); if (same < 0.45) continue
      const w = near(p, ...t.map((q) => B.P[q])), q = [0, 1, 2].map((k) => w[0] * B.P[t[0]][k] + w[1] * B.P[t[1]][k] + w[2] * B.P[t[2]][k]), far = dot(sub(p, q), sub(p, q)); if (far < best) { best = far; out = { q, t, w } } } return out })
  }
  const even = (A, v, rounds) => { for (let r = 0; r < rounds; r++) v = v.map((x, i) => { const l = A.next[i]; return x.map((c, k) => 0.4 * c + (0.6 * l.reduce((s, j) => s + v[j][k], 0)) / l.length) }); return v }
  const go = (A, B, share, rounds, last) => { let hit; for (let r = 0; r < rounds; r++) { hit = find(A, B); const way = even(A, A.P.map((p, i) => (hit[i] ? sub(hit[i].q, p) : [0, 0, 0])), r === rounds - 1 ? last : 8); A.P = A.P.map((p, i) => p.map((v, k) => v + share * way[i][k])) } return hit }
  const [R, L] = side, tell = (name) => { const q = find(L, R).map((h, i) => (h && L.H[i] > 0.99 ? Math.sqrt(dot(sub(h.q, L.P[i]), sub(h.q, L.P[i]))) : -1)).filter((v) => v >= 0).sort((a, b) => a - b); console.log(form, name, 'left to right, mm: mean', (q.reduce((a, b) => a + b, 0) / q.length).toFixed(2), '95 %', q[Math.floor(0.95 * q.length)].toFixed(2), 'most', q.at(-1).toFixed(2)) }
  tell('before'); go(R, { ...L, P: L.P.map((p) => [...p]) }, 0.5, 1, 6); go(L, R, 1, 4, 0); const hit = find(L, R); L.P = L.P.map((p, i) => hit[i]?.q ?? p); tell('after ')
  // The left hand takes over how much each bone moves the skin there, so both also bend in the same way.
  L.W = L.W.map((w, i) => { const h = hit[i]; if (!h) return w; const o = new Float64Array(PARTS), t = L.H[i]; for (let b = 0; b < PARTS; b++) o[b] = (1 - t) * w[b] + t * h.t.reduce((s, q, k) => s + h.w[k] * R.W[q][b], 0); return o })
  for (const A of side) { const N = normals(A); for (const [i, j] of A.of) {
    const o = at(i), h = A.H[j], old = [0, 1, 2].map((k) => d.getInt8(o + 8 + k) / 127); [0, 1, 2].forEach((k) => d.setInt16(o + 24 + 2 * k, Math.round(100 * A.P[j][k] * (k === 2 ? A.s : 1)), true)); const v = unit([0, 1, 2].map((k) => h * N[j][k] * (k === 2 ? A.s : 1) + (1 - h) * old[k])); v.forEach((c, k) => d.setInt8(o + 8 + k, Math.round(127 * c)))
    if (A.s < 0) { const l = [...A.W[j]].map((v, b) => [b, v]).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = l.reduce((s, x) => s + x[1], 0), w = l.map((x) => Math.round((255 * x[1]) / sum)); w[0] += 255 - w.reduce((a, b) => a + b, 0); l.forEach(([b], k) => { raw[o + 32 + k] = b; raw[o + 36 + k] = w[k] }) } } }
  writeFileSync(file, raw); console.log(file.pathname)
}
