// Ana lies on the floor: how deep do the guides of her hair go through it? On the back, on each side, on the front; reached from standing in half a second.
// node scripts/check-hair-floor.mjs   The strands have their own limit in strand() of hair-gpu.js. Lessons: skill faces.
import { readFileSync as r } from 'node:fs'
import { Face, unpack } from '../docs/studies/faces/face.js'
import { Field, Motion, POINTS as P, groom, heal } from '../docs/studies/faces/hair.js'
const at = new URL('../docs/studies/faces/', import.meta.url), load = (f) => { const x = r(new URL(f, at)); return unpack(x.buffer.slice(x.byteOffset, x.byteOffset + x.length)) }
const u = load('ana.hair.bin'), face = new Face(load('face.bin'), load('ana.bin'), { age: 0.1, wide: 0.955, soft: 1, uneven: 0 }); heal(face)
const g = groom({ name: 'Ana', form: 'F' }, face, { head: new Field(u.head, u.a.head), chest: new Field(u.chest, u.a.chest) }, 4000), N = g.frame.m([0, 5, -1]), h = 1 / 60
// a turn about the middle of the head: how far, about x (to a side) or z (back and front); then the middle is `high` over the floor
const pose = (kind, a, high) => { const c = Math.cos(a), s = Math.sin(a), m = kind === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0], y = N[1] + (high - N[1]) * Math.min(1, Math.abs(a) / 1.5); return [...m, ...[0, 1, 2].map((k) => [N[0], y, N[2]][k] - m[k] * N[0] - m[4 + k] * N[1] - m[8 + k] * N[2]), 1] }
let bad = 0
for (const [name, kind, a, high] of [['back', 'z', 1.5, 0.105], ['front', 'z', -1.5, 0.115], ['right side', 'x', 1.5, 0.085], ['left side', 'x', -1.5, 0.085]]) {
  const m = new Motion(g); m.floor = 0; for (let k = 0; k < 240; k++) { const M = pose(kind, a * Math.min(1, k / 30), high); m.step(h, M, M, [0, 0, 0], 0) }
  const M = pose(kind, a, high), y = [], on = []; let long = 0, was = 0, inside = 0; for (let i = 0; i < g.G; i++) { if (g.long[i] < 0.15) continue; for (let k = 2; k < P; k++) { const o = 3 * (i * P + k), v = M[1] * m.out[o] + M[5] * m.out[o + 1] + M[9] * m.out[o + 2] + M[13], len = Math.hypot(m.out[o] - m.out[o - 3], m.out[o + 1] - m.out[o - 2], m.out[o + 2] - m.out[o - 1]); y.push(v); if (v < 0.03) on.push(v); long += len; was += m.link[i * P + k]; inside = Math.max(inside, m.deep[2 * (i * P + k)] - g.head.at(m.out[o], m.out[o + 1], m.out[o + 2])) } }
  const low = Math.min(...y) * 1000, ok = low > -3 && Math.abs(long / was - 1) < 0.05; bad += !ok; console.log(name.padEnd(11), 'lowest point', low.toFixed(1), 'mm; points within 3 cm of the floor', on.length, 'of', y.length, '; length', (100 * long / was).toFixed(1), '%; in the head', (inside * 1000).toFixed(1), 'mm', ok ? '' : 'BAD') }
console.log(bad ? 'FAIL' : 'all checks pass'); process.exitCode = bad ? 1 : 0
