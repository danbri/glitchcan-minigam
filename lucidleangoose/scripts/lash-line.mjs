// The line on the skin where the lashes stand: node scripts/lash-line.mjs. Run from lucidleangoose. No browser. Writes docs/studies/faces/lash-line.js.
// Seen from the front, each column of the eye has a first place where a lid covers the eyeball. The roots stand SET mm from there on the outer face of the
// lid, as real lashes do (the front edge of the lid margin). Each place is kept as a triangle of the skin and two shares, so the roots go with the lid.
// Why: docs/people-body/look-of-people.md, "Lashes".
import { readFileSync, writeFileSync } from 'node:fs'
import { Face, unpack } from '../docs/studies/faces/face.js'
import { Reflexes } from '../docs/studies/faces/drive.js'
import { RESTING } from '../docs/studies/faces/expressions.js'
const dir = new URL('../docs/studies/faces/', import.meta.url), load = (f) => { const b = readFileSync(new URL(f, dir)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const common = load('face.bin'), a = common.a, f = Object.assign(new Face(common, load('ana.bin'), { age: 0.1, wide: 0.955, soft: 1, uneven: 0 }), { openLook: true }), reflex = new Reflexes(f, 31); reflex.resting = RESTING.Ana
Object.assign(reflex.signal, { gaze: [f.eyes[0].at[0] + 2, f.eyes[0].at[1], 0], free: false, busy: 1 }); for (let i = 0; i < 180; i++) { reflex.step(1 / 120); f.wander = [0, 0]; if (reflex.shut <= 0) reflex.film = 1; f.step(1 / 120) } f.pose()
const e = f.eyes[0], P = f.pos, SET = [0.32, 0.12], COUNT = 33, tri = []
for (let q = 0; q < a.tri.length; q += 3) { const v = [0, 1, 2].map((k) => (a.tri[q + k] < f.n ? a.tri[q + k] : a.dup[a.tri[q + k] - f.n])); if (v.every((i) => Math.hypot(P[3 * i + 1] - e.at[1], P[3 * i + 2] - e.at[2]) < 0.03 && P[3 * i] > e.at[0] - 0.004)) tri.push(v) }
/** The skin that a viewer in front meets first at height y and side z: { x, v, s } (triangle, shares of its second and third corner), or null. */
const front = (y, z) => { let best = null; for (const v of tri) { const [A, B, C] = v.map((i) => [P[3 * i + 1], P[3 * i + 2], P[3 * i]]), d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(d) < 1e-14) continue; const u = ((y - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (z - A[1])) / d, w = ((B[0] - A[0]) * (z - A[1]) - (y - A[0]) * (B[1] - A[1])) / d; if (u < 0 || w < 0 || u + w > 1) continue; const x = A[2] + u * (B[2] - A[2]) + w * (C[2] - A[2]); if (!best || x > best.x) best = { x, v, s: [u, w] } } return best }
const ball = (y, z) => { const q = e.r ** 2 - (y - e.at[1]) ** 2 - (z - e.at[2]) ** 2; return q < 0 ? -1 : e.at[0] + Math.sqrt(q) }, open = (y, z) => { const h = front(y, z), b = ball(y, z); return b > 0 && (!h || h.x < b) }
const edge = (z, way) => { let y = null; for (let k = -40; k <= 40; k++) if (open(e.at[1] + k * 0.00025, z)) { y = e.at[1] + k * 0.00025; break } if (y === null) return null; while (open(y, z)) y += way * 0.00005; return y }
let from = null, to = null; for (let z = e.at[2] - 0.022; z < e.at[2] + 0.022; z += 0.0001) if (edge(z, 1) !== null) { from ??= z; to = z }
const lines = [1, -1].map((way, k) => { // fine steps along z, then places at equal way along the lid
  const fine = []; for (let i = 0; i <= 240; i++) { const z = from + (to - from) * i / 240, y = edge(z, way); if (y === null) continue; const h = front(y + way * SET[k] * 1e-3, z); if (h && h.x > e.at[0]) fine.push({ ...h, p: [h.x, y + way * SET[k] * 1e-3, z] }) }
  const way0 = [0]; for (let i = 1; i < fine.length; i++) way0.push(way0[i - 1] + Math.hypot(...fine[i].p.map((v, j) => v - fine[i - 1].p[j])))
  const pick = Array.from({ length: COUNT }, (_, i) => { const at = way0.at(-1) * i / (COUNT - 1); return fine[way0.findIndex((v) => v >= at - 1e-9)] }); console.log(way > 0 ? 'upper' : 'lower', 'lid, line', (way0.at(-1) * 1000).toFixed(1), 'mm;', 'jumps over 1.5 mm:', way0.filter((v, i) => i && v - way0[i - 1] > 0.0015).length)
  const inner = Math.sign(f.eyes[1].at[2] - e.at[2]); if ((pick[0].p[2] - e.at[2]) * inner < 0) pick.reverse() // starts at the nose
  return pick })
for (const l of lines) console.log(l.filter((_, i) => i % 4 === 0).map(({ p }) => p.map((v, k) => ((v - e.at[k]) * 1000).toFixed(1)).join(' ')).join(' | '))
writeFileSync(new URL('lash-line.js', dir), '// Made by scripts/lash-line.mjs. Places on the skin where the lashes stand, from the nose outward, for the first eye: three points of the skin and the shares of the second and third.\n' + ['UPPER', 'LOWER'].map((n, k) => `export const ${n} = ${JSON.stringify(lines[k].map(({ v, s }) => [...v, ...s.map((q) => +q.toFixed(3))]))}\n`).join(''))
