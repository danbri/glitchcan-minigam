// The orchard outfit of Ana from its data file: a linen shirt, jeans and flat boots. Each garment can go with the present ones. scripts/garments/outfit/ makes the file (file.mjs writes it).
// Loaded only when a garment of it is chosen. Record: docs/people-body/garments.md, "Orchard outfit".
import { ANA_FILES } from './files.js'
import { PART, PIECE } from './outfit-wgsl.js'

const HIGH = 0.9, FINE = 32000
/** Name in the file: type, values for each point, factor. The arrays are stored column after column as steps from the point before. */
export const HOW = {
  pos: [Int16Array, 3, FINE], nor: [Int8Array, 3, 127], uv: [Int16Array, 2, 20], piece: [Uint8Array, 1, 1], d: [Uint16Array, 1, 100], free: [Uint8Array, 1, 5], along: [Uint16Array, 1, 10], shade: [Uint8Array, 1, 255], part: [Uint8Array, 1, 1], bone: [Uint8Array, 6, 1], wt: [Uint16Array, 6, 4095], way: [Int8Array, 4, 1],
}
/** Which garment of the person each group of triangles is, in the order of the file, and the parts of the present clothes that it takes the place of (docs/studies/rummage/parts.js). */
export const GARMENTS = Object.freeze({ shirt: { parts: [2, 4] }, trousers: { parts: [3, 4] }, shoes: { parts: [5] } }), NAMES = Object.keys(GARMENTS)
/** What a person can choose for each layer: the present garment or the one of the orchard. The names of the layers are those of person-layers.js. */
export const WARDROBE = Object.freeze({ shirt: ['Navy shirt with belt', 'Linen shirt'], trousers: ['Brown trousers', 'Jeans'], shoes: ['Brown shoes', 'Flat boots'] })
/** Room between the edge of the loose shirt and the cloth under it that is not drawn, m: so far the edge goes up when she lifts her arms or bends (measured on the drapes). */
export const MARGIN = 0.11, BAND = 1.046 // the upper edge of the waistband, m

export function pack(a) {
  const arrays = [], blocks = []; let size = 0
  const put = (name, v) => { for (let i = v.length - 1; i > 0; i--) v[i] -= v[i - 1]; arrays.push([name, v.constructor.name, size, v.length]); const u = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); blocks.push([size, u]); size += (u.length + 3) & ~3 }
  for (const [name, [Type, w, k]] of Object.entries(HOW)) { const v = new Type(w * a.n); for (let c = 0; c < w; c++) for (let i = 0; i < a.n; i++) v[c * a.n + i] = Math.round(k * (a[name][w * i + c] - (name === 'pos' && c === 1 ? HIGH : 0))); put(name, v) }
  put('index', Uint16Array.from(a.index)); put('meet', Int16Array.from(a.meet))
  const head = new TextEncoder().encode(JSON.stringify({ n: a.n, groups: a.groups, tail: a.tail, rest: a.rest, arrays })), start = 4 + ((head.length + 3) & ~3), out = new Uint8Array(start + size)
  new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 4); for (const [o, u] of blocks) out.set(u, start + o); return out
}
/** The numbers of the file as arrays with one point after the other. groups: triangles as [garment, under the loose shirt, start, count]. */
export function open(buffer) {
  const long = new DataView(buffer).getUint32(0, true), { arrays, ...a } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long))), start = 4 + ((long + 3) & ~3), types = { Int8Array, Uint8Array, Int16Array, Uint16Array }
  for (const [name, type, o, count] of arrays) {
    const v = new types[type](buffer, start + o, count); for (let i = 1; i < count; i++) v[i] += v[i - 1]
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
    f.set([a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2], a.nor[3 * i], a.nor[3 * i + 1], a.nor[3 * i + 2], a.uv[2 * i], a.uv[2 * i + 1] + (skin ? 0 : PIECE * a.piece[i]), a.shade[i], 0, a.d[i], a.along[i]], o); let sum = 0; for (let j = 0; j < 6; j++) sum += a.wt[6 * i + j]
    for (let j = 0; j < 6; j++) { f[o + 12 + j] = a.wt[6 * i + j] / sum; b[k + 72 + j] = slot(a.bone[6 * i + j]) } b[k + 78] = p; b[k + 79] = Math.min(255, Math.round(5 * a.free[i])); for (let j = 0; j < 4; j++) s[k + 80 + j] = a.way[4 * i + j]
  }
  return data
}
let loading
export const loadOutfit = () => (loading ??= (async () => { const r = await fetch(ANA_FILES['ana-orchard.bin']); if (!r.ok) throw Error('orchard outfit'); return open(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) })().catch((e) => { loading = null; throw e }))
