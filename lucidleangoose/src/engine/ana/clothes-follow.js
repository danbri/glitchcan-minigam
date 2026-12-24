// The clothes of Ana on another body than the one they were fitted to (body-design.js): each point of the cloth goes out or in with the skin of the tissue volume near it, so the room between skin and cloth stays. The pattern,
// the seams and the bones of the cloth stay as they are. The way for the body of the start is in a file (scripts/garments/start-file.mjs), because the clothes are drawn before the tissue volume is there.
// Record: docs/people-body/garments.md, "Clothes on another body".
import { softBind } from '../characters/soft-bind.js'
import { ANA_FILES } from './files.js'
import { partOf } from './soft-parts.js'

/** Outward normals of the skin nodes of the volume. a: the arrays of its file; node: skinOf(). */
export function outward(a, node) {
  const slot = new Map(Array.from(node, (n, j) => [n, j])), out = new Float32Array(3 * node.length); let volume = 0
  for (let t = 0; t < a.skin.length; t += 3) {
    const n = [0, 1, 2].map((k) => a.skin[t + k]), [p, q, r] = n.map((i) => a.node.subarray(3 * i, 3 * i + 3)), u = [0, 1, 2].map((c) => q[c] - p[c]), v = [0, 1, 2].map((c) => r[c] - p[c])
    const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; volume += x[0] * p[0] + x[1] * p[1] + x[2] * p[2]
    for (const i of n) for (let c = 0; c < 3; c++) out[3 * slot.get(i) + c] += x[c]
  }
  const sign = Math.sign(volume); for (let j = 0; j < out.length; j += 3) { const l = sign * (Math.hypot(out[j], out[j + 1], out[j + 2]) || 1); for (let c = 0; c < 3; c++) out[j + c] /= l } return out
}
/** Neighbours in the cloth, as pairs of groups; points at one place (a seam) are one group. of: { index } or { lists } of a clothes mesh; part: only cloth of the same garment is joined. */
function threads(points, pos, { index, lists, part }) {
  const names = new Map(), group = new Uint32Array(points), seen = new Set(), pairs = []
  for (let i = 0; i < points; i++) { const k = [0, 1, 2].map((c) => Math.round(5000 * pos[3 * i + c])).join() + ',' + (part?.[i] ?? 0); group[i] = names.get(k) ?? names.set(k, names.size).get(k) }
  const add = (a, b) => { const x = Math.min(a, b), y = Math.max(a, b), k = x * 65536 + y; if (x !== y && !seen.has(k)) { seen.add(k); pairs.push(x, y) } }
  for (const t of index ? [index] : lists.map((l) => l[1])) for (let j = 0; j < t.length; j += 3) { const [a, b, c] = [group[t[j]], group[t[j + 1]], group[t[j + 2]]]; add(a, b); add(b, c); add(c, a) }
  const degree = new Float32Array(names.size), size = new Float32Array(names.size); for (const g of pairs) degree[g]++; for (const g of group) size[g]++
  return { group, pairs: Uint32Array.from(pairs), degree, size }
}
/** Rounds of the mean with the neighbours: without them the cloth tears where one point follows an arm and the next one the trunk. */
export const ROUNDS = 24
/** Which skin nodes a garment follows. points, pos (m at rest), arm(i): how much a point hangs on an arm; mesh: its triangles. */
export function clothBind(skin, points, pos, arm, mesh) {
  // An arm hangs beside the hip: cloth of the trunk follows no arm, and a sleeve follows only arms.
  const only = (yes) => { const list = [...skin.part.keys()].filter((j) => (skin.part[j] === 1 || skin.part[j] === 2) === yes); return { list, bind: softBind({ at: Float32Array.from(list.flatMap((j) => [...skin.at.subarray(3 * j, 3 * j + 3)])), part: Uint8Array.from(list, (j) => skin.part[j]) }) } }
  const arms = only(true), rest = only(false), node = new Uint16Array(4 * points), share = new Uint8Array(4 * points)
  for (let i = 0; i < points; i++) { const [x, y, z] = pos.subarray(3 * i, 3 * i + 3), part = partOf(y, z, arm(i)), { list, bind } = part === 1 || part === 2 ? arms : rest; bind(x, y, z, part, 1, node, share, 4 * i); for (let k = 4 * i; k < 4 * i + 4; k++) node[k] = list[node[k]] } return { node, share, threads: mesh && threads(points, pos, mesh) }
}
/** The way of each point, m. out: how far each skin node went out, m. */
export function clothWay({ node, share, threads }, normal, out) {
  const way = new Float32Array((3 * node.length) / 4)
  for (let i = 0; i < node.length; i += 4) for (let k = i; k < i + 4; k++) { const j = 3 * node[k], s = (share[k] / 255) * out[node[k]]; if (s) for (let c = 0; c < 3; c++) way[(3 * i) / 4 + c] += s * normal[j + c] }
  if (!threads) return way
  const { group, pairs, degree, size } = threads, n = size.length; let v = new Float32Array(3 * n), to = new Float32Array(3 * n)
  for (let i = 0; i < group.length; i++) for (let c = 0; c < 3; c++) v[3 * group[i] + c] += way[3 * i + c] / size[group[i]]
  for (let r = 0; r < ROUNDS; r++) {
    to.fill(0); for (let p = 0; p < pairs.length; p += 2) { const a = 3 * pairs[p], b = 3 * pairs[p + 1]; for (let c = 0; c < 3; c++) { to[a + c] += v[b + c]; to[b + c] += v[a + c] } }
    for (let g = 0; g < n; g++) if (degree[g]) for (let c = 3 * g; c < 3 * g + 3; c++) to[c] = 0.5 * v[c] + (0.5 * to[c]) / degree[g]; else for (let c = 3 * g; c < 3 * g + 3; c++) to[c] = v[c]
    ;[v, to] = [to, v]
  }
  for (let i = 0; i < group.length; i++) for (let c = 0; c < 3; c++) way[3 * i + c] = v[3 * group[i] + c]
  return way
}
/** How much a point of a clothes mesh hangs on an arm, 0 to 1, from its bones. */
export const armOf = (o) => (i) => { let s = 0, all = 0; for (let k = 6 * i; k < 6 * i + 6; k++) { all += o.wt[k]; if ((o.bone[k] > 1 && o.bone[k] < 10) || (o.bone[k] > 16 && o.bone[k] < 250)) s += o.wt[k] } return all ? s / all : 0 }

const FINE = 20000 // steps of 0.05 mm
/** ways: one Float32Array for each garment file -> bytes before the compression: the counts, then the steps from point to point, one component after the other. */
export function pack(ways) {
  const head = Uint32Array.of(ways.length, ...ways.map((w) => w.length / 3)), v = []
  for (const w of ways) for (let c = 0; c < 3; c++) for (let i = c, last = 0; i < w.length; i += 3) { const q = Math.round(w[i] * FINE); v.push(q - last); last = q }
  const d = Int16Array.from(v), out = new Uint8Array(head.byteLength + d.byteLength); out.set(new Uint8Array(head.buffer)); out.set(new Uint8Array(d.buffer), head.byteLength); return out
}
export function open(buffer) {
  const n = new Uint32Array(buffer, 0, 1)[0], counts = new Uint32Array(buffer, 4, n), d = new Int16Array(buffer, 4 + 4 * n); let o = 0
  return Array.from(counts, (m) => { const w = new Float32Array(3 * m); for (let c = 0; c < 3; c++) for (let i = c, sum = 0; i < 3 * m; i += 3) w[i] = (sum += d[o++]) / FINE; return w })
}
let file
/** The ways for the body of the start: [the clothes of clothes-mesh.js, the outfit of outfit.js, the clothes with the real hands]. */
export const startWays = () => (file ??= fetch(ANA_FILES['ana-clothes-start.bin']).then(async (r) => { if (!r.ok) throw Error('clothes of the start'); return open(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) }))
