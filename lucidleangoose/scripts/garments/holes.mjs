// Holes in the clothes of Ana, over the recorded poses: node scripts/garments/holes.mjs. No browser. Three counts: cloth triangles that are missing (the same in each pose), seams that open in a pose, and points of her neck
// that no cloth covers although it does at rest (the mesh of head and neck is the only skin under the shirt). Test: tests/clothes-holes.test.js. Record: docs/people-body/garments.md, "Two holes at the left shoulder".
import { readFileSync } from 'node:fs'
import { moves, rest, root, who } from './figure-node.mjs'
import { bonesIn } from './pose.mjs'
import { frames, matrices } from '../../docs/studies/rummage/figure.js'
import { Face, unpack } from '../../docs/studies/faces/face.js'
import { beltBone } from '../../src/engine/ana/belt-bone.js'
import { handFrames } from '../../src/engine/ana/hand-anatomy.js'

const SHIRT = 2, NECK = 1.12, key = (P, i, fine = 2e4) => [0, 1, 2].map((k) => Math.round(P[3 * i + k] * fine)).join()

/** The closed lines of edges that only one triangle of the shirt has, longest first: { long: m, low, high: heights, edges }. */
export function openings({ pos: P, part }, index) {
  const edges = new Map(), up = new Map(), find = (x) => { while (up.get(x) !== x) x = up.get(x); return x }, lines = new Map()
  for (let j = 0; j < index.length; j += 3) if (part[index[j]] === SHIRT) for (const [u, v] of [[0, 1], [1, 2], [2, 0]]) { const a = key(P, index[j + u]), b = key(P, index[j + v]), e = a < b ? a + '|' + b : b + '|' + a, own = edges.get(e) ?? [0, index[j + u], index[j + v], a, b]; own[0]++; edges.set(e, own) }
  const open = [...edges.values()].filter((e) => e[0] === 1); for (const [, , , a, b] of open) { for (const x of [a, b]) if (!up.has(x)) up.set(x, x); up.set(find(a), find(b)) }
  for (const [, u, v, a] of open) { const r = find(a), l = lines.get(r) ?? { long: 0, low: 9, high: 0, edges: 0 }; l.edges++; l.long += Math.hypot(...[0, 1, 2].map((k) => P[3 * u + k] - P[3 * v + k])); for (const i of [u, v]) { l.low = Math.min(l.low, P[3 * i + 1]); l.high = Math.max(l.high, P[3 * i + 1]) } lines.set(r, l) }
  return [...lines.values()].sort((a, b) => b.long - a.long)
}
/** The openings above the belt: the neck, and each one that is a fault. */
export const upper = (a, index) => openings(a, index).filter((l) => l.high > NECK)

export function posed({ pos: P, bone, wt, n }, M) { const o = new Float32Array(3 * n); for (let i = 0; i < n; i++) for (let j = 6 * i; j < 6 * i + 6; j++) if (wt[j]) for (let k = 0, m = 12 * bone[j]; k < 3; k++, m += 4) o[3 * i + k] += wt[j] * (M[m] * P[3 * i] + M[m + 1] * P[3 * i + 1] + M[m + 2] * P[3 * i + 2] + M[m + 3]); return o }

/** Points of the clothes that are drawn and lie at one place at rest, as lists. */
export function seams({ pos: P, part }, index) { const at = new Map(); for (const i of new Set(index)) { const k = part[i] + ':' + key(P, i, 1e4); (at.get(k) ?? at.set(k, []).get(k)).push(i) } return [...at.values()].filter((l) => l.length > 1) }
/** The widest opening of a seam, m, with its points. */
export function widest(list, Q) { let most = [0]; for (const l of list) for (let k = 1; k < l.length; k++) { const d = Math.hypot(...[0, 1, 2].map((c) => Q[3 * l[0] + c] - Q[3 * l[k] + c])); if (d > most[0]) most = [d, l[0], l[k]] } return most }

/** The matrices of the bones in each recorded pose: { name: [M, ...] }. Copies, because matrices() writes into the same array at each call. */
export async function recorded() {
  await frames(); const joints = await rest(), out = {}, of = (r, every) => r.links.filter((_, i) => i % every === 0).map((l) => beltBone(matrices(l, r.rest, handFrames(l), true)).slice())
  for (const name of ['arm', 'overhead', 'side', 'reach', 'bend', 'twist', 'sit', 'squat']) out[name] = [bonesIn(name, joints)]
  for (const [name, size, way] of [['right side', 70, [0, 1]], ['left side', 70, [0, -1]], ['back', 90, [-1, 0]], ['front', 90, [1, 0]]]) { const r = await moves('push', 5.6, 10, [[1, size, way]], false); if (r.says !== 'She fell') throw Error('the push to the ' + name + ' is no fall: ' + r.says); out['fall to the ' + name] = of(r, 4) }
  out.dance = of(await moves('dance', 12, 10), 6); out.bin = of(await moves('bin', 9, 10), 6); return out
}

/** The mesh of her head and neck: points with their share of the chest, as in docs/studies/faces/head.js. */
export function neckMesh() {
  const load = (f) => { const x = readFileSync(new URL('docs/studies/faces/' + f, root)); return unpack(x.buffer.slice(x.byteOffset, x.byteOffset + x.length)) }, person = load('ana.bin'), face = new Face(load('face.bin'), person, { age: 0.1, wide: 0.955, soft: 1, uneven: 0 }), step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
  const eye = face.eyes[0].at, base = eye[1] - 0.155 * face.size * 100, high = eye[1] - 0.06 * face.size * 100, R = face.rest, share = Float32Array.from({ length: face.n }, (_, j) => (1 - step(base, high, R[3 * j + 1])) * (1 - step(eye[0] - 0.052, eye[0] - 0.022, R[3 * j]) * step(base - 0.02, base + 0.02, R[3 * j + 1])) * (1 - face.W[j]))
  return { pos: R, nor: face.nor, share, points: Array.from({ length: face.n }, (_, j) => j).filter((j) => !face.common.a.part[j] && R[3 * j + 1] < 1.5) }
}
/** For each point of the neck: 1 covered (a line outward, 6 cm long, meets the shirt), plus 2 when it is through a layer of cloth (a line inward, 15 mm long, meets one). */
export function covered({ pos: P, nor: N, share, points }, { part }, index, Q, M) {
  const put = (b, v, w) => [0, 4, 8].map((r) => { const m = 12 * b + r; return M[m] * v[0] + M[m + 1] * v[1] + M[m + 2] * v[2] + w * M[m + 3] }), mix = (j, X, w) => { const v = X.subarray(3 * j, 3 * j + 3), h = put(16, v, w), c = put(1, v, w), s = share[j]; return h.map((x, k) => x * (1 - s) + c[k] * s) }
  const tris = []; for (let j = 0; j < index.length; j += 3) if (part[index[j]] === SHIRT) tris.push([index[j], index[j + 1], index[j + 2]])
  const at = points.map((j) => mix(j, P, 1)), mid = [0, 1, 2].map((k) => at.reduce((s, p) => s + p[k], 0) / at.length), near = tris.filter(([i]) => Math.hypot(...[0, 1, 2].map((k) => Q[3 * i + k] - mid[k])) < 0.3)
  return points.map((j, n) => {
    const o = at[n], u = mix(j, N, 0), l = Math.hypot(...u), d = u.map((v) => v / l)
    let state = 0; near.forEach(([a, b, c]) => {
      const A = [Q[3 * a] - o[0], Q[3 * a + 1] - o[1], Q[3 * a + 2] - o[2]]; if (Math.abs(A[0]) > 0.12 || Math.abs(A[1]) > 0.12 || Math.abs(A[2]) > 0.12) return
      const e = [0, 1, 2].map((k) => Q[3 * b + k] - Q[3 * a + k]), f = [0, 1, 2].map((k) => Q[3 * c + k] - Q[3 * a + k]), h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(det) < 1e-12) return
      const s = [-A[0], -A[1], -A[2]], v = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (v < 0 || v > 1) return
      const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || v + w > 1) return
      const t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; if (t > 0 && t < 0.06) state |= 1; if (t < 0 && t > -0.015) state |= 2
    }); return state
  })
}

/** The counts for a mesh. a: userData, index: the drawn triangles. poses: recorded(). */
export function count(a, index, poses, neck = neckMesh()) {
  const still = new Float32Array(12 * 113); for (let b = 0; b < 113; b++) for (const k of [0, 5, 10]) still[12 * b + k] = 1
  const list = seams(a, index), base = covered(neck, a, index, posed(a, still), still), out = {}
  for (const [name, all] of Object.entries(poses)) { const r = (out[name] = { states: all.length, seam: 0, bare: 0, through: 0 }); for (const M of all) { const Q = posed(a, M), c = covered(neck, a, index, Q, M); r.seam = Math.max(r.seam, widest(list, Q)[0]); r.bare = Math.max(r.bare, base.filter((v, i) => v & 1 && !(c[i] & 1)).length); r.through = Math.max(r.through, c.filter((v, i) => v & 2 && !(base[i] & 2)).length) } }
  return { places: list.length, covered: base.filter((v) => v & 1).length, through: base.filter((v) => v & 2).length, poses: out }
}

if (process.argv[1]?.endsWith('garments/holes.mjs')) {
  const { clothesMesh } = await import(new URL('src/engine/ana/clothes-mesh.js', root)), mesh = await clothesMesh(who, await rest()), a = mesh.userData, index = mesh.geometry.index.array
  console.log('openings above the belt:', upper(a, index).map((l) => `${l.edges} edges, ${Math.round(1000 * l.long)} mm, height ${l.low.toFixed(3)} to ${l.high.toFixed(3)} m`).join('; '))
  const r = count(a, index, await recorded()); console.log('seams', r.places, '| points of the neck at rest: covered', r.covered, 'through the cloth', r.through)
  for (const [name, q] of Object.entries(r.poses)) console.log(name.padEnd(24), String(q.states).padStart(3), 'states | widest seam', (1000 * q.seam).toFixed(2).padStart(6), 'mm | neck points, most in one state: not covered any more', String(q.bare).padStart(3), ', through the cloth', q.through)
}
