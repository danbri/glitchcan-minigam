// The orchard outfit of Ana from its data file: a linen shirt, jeans and flat boots. Each garment can go with the present ones. scripts/garments/outfit/ makes the file (file.mjs writes it).
// Loaded only when a garment of it is chosen. Record: docs/people-body/garments.md, "Orchard outfit".
import { ANA_FILES } from './files.js'
import { PART, PIECE } from './outfit-wgsl.js'

const HIGH = 0.9, FINE = 32000
/** Name in the file: type, values for each point, factor. The arrays are stored column after column as steps from the point before. */
export const HOW = {
  pos: [Int16Array, 3, FINE], nor: [Int8Array, 3, 127], uv: [Int16Array, 2, 20], piece: [Uint8Array, 1, 1], d: [Uint16Array, 1, 100], free: [Uint8Array, 1, 5], along: [Uint16Array, 1, 10], shade: [Uint8Array, 1, 255], part: [Uint8Array, 1, 1], bone: [Uint8Array, 6, 1], wt: [Uint8Array, 6, 255], way: [Int8Array, 4, 1], shape: [Int8Array, 9, 127 / 60], lift: [Uint8Array, 1, 255],
}
/** Which garment of the person each group of triangles is, in the order of the file, and the parts of the present clothes that it takes the place of (docs/studies/rummage/parts.js). */
export const GARMENTS = Object.freeze({ shirt: { parts: [2, 4] }, trousers: { parts: [3, 4] }, shoes: { parts: [5] } }), NAMES = Object.keys(GARMENTS)
/** Room between the edge of the loose shirt and the cloth under it that is not drawn, m: so far the edge goes up when she lifts her arms or bends (measured on the drapes). */
export const MARGIN = 0.11, BAND = 1.046 // the upper edge of the waistband, m

/** Steps from one number to the next, small ones first, all low bytes and then all high bytes: this compresses best. */
const split = (v) => { const n = v.length, u = new Uint8Array(2 * n); for (let i = 0, last = 0; i < n; i++) { const d = ((v[i] - last) << 16) >> 16, z = (d << 1) ^ (d >> 31); last = v[i]; u[i] = z; u[n + i] = z >> 8 } return u }
const join = (u, n) => { const v = new Uint16Array(n); for (let i = 0, last = 0; i < n; i++) { const z = u[i] | (u[n + i] << 8); v[i] = last += (z >>> 1) ^ -(z & 1) } return v }
export function pack(a) {
  const arrays = [], blocks = []; let size = 0
  const put = (name, v) => { let u; if (v.BYTES_PER_ELEMENT === 2) u = split(v); else { u = new Uint8Array(v.length); for (let i = 0, last = 0; i < v.length; last = v[i++]) u[i] = v[i] - last } arrays.push([name, v.constructor.name, size, v.length]); blocks.push([size, u]); size += (u.length + 3) & ~3 }
  for (const [name, [Type, w, k]] of Object.entries(HOW)) { const v = new Type(w * a.n); for (let c = 0; c < w; c++) for (let i = 0; i < a.n; i++) v[c * a.n + i] = Math.round(k * (a[name][w * i + c] - (name === 'pos' && c === 1 ? HIGH : 0))); put(name, v) }
  const T = a.index.length / 3, index = new Uint16Array(3 * T); for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) index[k * T + t] = a.index[3 * t + k] - (k ? a.index[3 * t] : 0)
  put('index', index); put('meet', Int16Array.from(a.meet))
  const head = new TextEncoder().encode(JSON.stringify({ n: a.n, groups: a.groups, tail: a.tail, rest: a.rest, arrays })), start = 4 + ((head.length + 3) & ~3), out = new Uint8Array(start + size)
  new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 4); for (const [o, u] of blocks) out.set(u, start + o); return out
}
/** The numbers of the file as arrays with one point after the other. groups: triangles as [garment, under the loose shirt, start, count]. */
export function open(buffer) {
  const long = new DataView(buffer).getUint32(0, true), { arrays, ...a } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long))), start = 4 + ((long + 3) & ~3), types = { Int8Array, Uint8Array, Int16Array, Uint16Array }
  for (const [name, type, o, count] of arrays) {
    let v; if (types[type].BYTES_PER_ELEMENT === 2) v = new types[type](join(new Uint8Array(buffer, start + o, 2 * count), count).buffer); else { v = new types[type](buffer, start + o, count); for (let i = 1; i < count; i++) v[i] += v[i - 1] }
    if (name === 'index') { const T = count / 3; a.index = new Uint16Array(count); for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) a.index[3 * t + k] = v[k * T + t] + (k ? v[t] : 0); continue }
    if (!HOW[name]) { a[name] = v; continue }
    const [Type, w, k] = HOW[name], to = k === 1 ? new Type(count) : new Float32Array(count); for (let c = 0; c < w; c++) for (let i = 0; i < a.n; i++) to[w * i + c] = v[c * a.n + i] / k + (name === 'pos' && c === 1 ? HIGH : 0); a[name] = to
  }
  return a
}
/** Height of the edge of the loose shirt over a place, m. */
export const tailAt = (tail, x, z) => { const m = tail.length, t = ((Math.atan2(z, x) / Math.PI + 1) * m) / 2 - 0.5 + m, i = Math.floor(t), f = t - i; return (tail[i % m] * (1 - f) + tail[(i + 1) % m] * f) / 1000 }

/** One vertex buffer in the layout of the clothes of person.js. words: 32-bit numbers for each point; slot: the place of a bone in the buffer of the matrices. */
export function vertices(a, words, slot) {
  const data = new ArrayBuffer(4 * words * a.n), f = new Float32Array(data), b = new Uint8Array(data), s = new Int8Array(data), { leather, sole } = PART
  for (let i = 0; i < a.n; i++) {
    const o = words * i, k = 4 * o, p = a.part[i], skin = p === leather || p === sole
    f.set([a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2], a.nor[3 * i], a.nor[3 * i + 1], a.nor[3 * i + 2], a.uv[2 * i], a.uv[2 * i + 1] + (skin ? 0 : PIECE * a.piece[i]), a.shade[i], a.lift[i], a.d[i], a.along[i]], o); let sum = 0; for (let j = 0; j < 6; j++) sum += a.wt[6 * i + j]
    for (let j = 0; j < 6; j++) { f[o + 12 + j] = a.wt[6 * i + j] / sum; b[k + 72 + j] = slot(a.bone[6 * i + j]) } b[k + 78] = p; b[k + 79] = Math.min(255, Math.round(5 * a.free[i])); for (let j = 0; j < 4; j++) s[k + 80 + j] = a.way[4 * i + j]
  }
  return data
}
/** The second vertex buffer: three shapes for a raised arm, each snorm8x4 with 60 mm as 1. */
export function shapes(a) { const out = new Int8Array(12 * a.n); for (let i = 0; i < a.n; i++) for (let k = 0; k < 9; k++) out[12 * i + k + Math.floor(k / 3)] = Math.round((a.shape[9 * i + k] * 127) / 60); return out }
const along = (x, ...p) => { for (let i = 1; i < p.length; i++) if (x < p[i][0]) return x <= p[i - 1][0] ? p[i - 1][1] : p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (x - p[i - 1][0])) / (p[i][0] - p[i - 1][0]); return p.at(-1)[1] }
/** What her raised arms do to the loose shirt: for the right and then the left arm how far it goes up (m) and how much of the shapes forward 90, up 160 and to the side 90 degrees. M: matrices of figure.js. The same rule in scripts/garments/outfit/weights.py. */
export function drives(M, out = new Float32Array(8)) {
  for (const side of [0, 1]) {
    const c = 12, a = side ? 96 : 24, d = [0, 1, 2].map((k) => -(M[c + k] * M[a + 1] + M[c + 4 + k] * M[a + 5] + M[c + 8 + k] * M[a + 9])), e = (Math.acos(Math.max(-1, Math.min(1, -d[1]))) * 180) / Math.PI, h = Math.hypot(d[0], d[2]) + 1e-6
    const f = Math.max(0, d[0]) / h, s = Math.max(0, d[2] * (1 - 2 * side)) / h, low = along(e, [25, 0], [90, 1], [160, 0]); out.set([along(e, [25, 0], [90, 0.05], [160, 0.085]), low * f * f, along(e, [90, 0], [160, 1]), low * s * s], 4 * side)
  }
  return out
}
let loading
export const loadOutfit = () => (loading ??= (async () => { const r = await fetch(ANA_FILES['ana-orchard.bin']); if (!r.ok) throw Error('orchard outfit'); return open(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) })().catch((e) => { loading = null; throw e }))
