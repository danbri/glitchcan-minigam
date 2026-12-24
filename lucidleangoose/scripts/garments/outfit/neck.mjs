// The neck as the page draws it, for collar.py: node scripts/garments/outfit/neck.mjs <work folder>. Writes neck.json: points at rest (mm), how much of each goes with the head (the rest goes with the chest, as facePlace in skin.js) and triangles.
import { readFileSync, writeFileSync } from 'node:fs'
import { root } from '../figure-node.mjs'
const at = new URL('docs/studies/faces/', root), { heal } = await import(new URL('hair.js', at)), { Face, unpack } = await import(new URL('face.js', at)), load = (f) => { const b = readFileSync(new URL(f, at)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
/** Her head as makeHead() of head.js makes it, and the share of the head at each point. */
export function neck() {
  const face = new Face(load('face.bin'), load('ana.bin'), { age: 0.1, wide: 0.955, soft: 1, uneven: 0 }), { n, size, W, rest } = face, { tri, dup, part } = face.common.a; heal(face)
  const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) }, eye = face.person.eyes[0].at, base = eye[1] - 15.5 * size, high = eye[1] - 6 * size
  const head = Array.from({ length: n }, (_, j) => { const [x, y] = rest.subarray(3 * j, 3 * j + 2); return 1 - (1 - smooth(base, high, y)) * (1 - smooth(eye[0] - 0.052, eye[0] - 0.022, x) * smooth(base - 0.02, base + 0.02, y)) * (1 - W[j]) })
  const t = Array.from(tri, (i) => (i < n ? i : dup[i - n])), index = []; for (let j = 0; j < t.length; j += 3) { const q = t.slice(j, j + 3); if (q.every((i) => !part[i] && rest[3 * i + 1] > 1.33 && rest[3 * i + 1] < 1.6)) index.push(...q) }
  return { pos: Array.from(rest.subarray(0, 3 * n), (v) => 1000 * v), head, index }
}
if (process.argv[1]?.endsWith('neck.mjs')) { const N = neck(); writeFileSync(process.argv[2] + '/neck.json', JSON.stringify(N)); console.log('neck: triangles', N.index.length / 3) }
