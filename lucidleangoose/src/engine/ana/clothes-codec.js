// The stored mesh of Ana (clothes-mesh.js), shared by the app and the room with a GPU solver.
// The file is compressed with gzip. Inside: length of the header (uint32), the header (JSON, see `pack`), then the arrays, each at a multiple of 4 bytes.
import { DataUtils } from 'three'

const half = DataUtils.toHalfFloat, full = DataUtils.fromHalfFloat, HIGH = 0.9, FINE = 32000
/** How a number of each array is stored: type, values for each point, to the file, from the file. The places have steps of 0.03 mm round a middle 0.9 m high. */
const HOW = {
  pos: [Int16Array, 3, (v, k) => Math.round((v - (k === 1 ? HIGH : 0)) * FINE), (v, k) => v / FINE + (k === 1 ? HIGH : 0), Float32Array],
  nor: [Int8Array, 3, (v) => Math.round(v * 127), (v) => v / 127, Float32Array],
  uv: [Uint16Array, 2, half, full, Float32Array],
  tint: [Uint16Array, 3, half, full, Float32Array],
  bone: [Uint8Array, 6, (v) => v, (v) => v, Uint8Array],
  wt: [Uint16Array, 6, (v) => Math.round(v * 65535), (v) => v / 65535, Float32Array],
  flesh: [Uint8Array, 1, (v) => Math.round(v * 250), (v) => v / 250, Float32Array],
  part: [Uint8Array, 1, (v) => v, (v) => v, Uint8Array],
  dye: [Uint8Array, 1, (v) => v, (v) => v, Uint8Array],
  hem: [Float32Array, 1, (v) => v, (v) => v, Float32Array],
  way: [Int8Array, 4, (v) => v, (v) => v, Int8Array],
}
const POSED = ['pos', 'nor', 'bone', 'wt'] // these differ in the hands and forearms of body 3

/** The rows of `meet` one after the other, or column after column, which compresses better. */
const rows = (v, back) => { const w = 7, c = v.length / w, out = new Int16Array(v.length); for (let k = 0; k < w; k++) for (let i = 0; i < c; i++) back ? (out[w * i + k] = v[k * c + i]) : (out[k * c + i] = v[w * i + k]); return out }

/** The bytes before the compression. two, three: the meshes of computed() for body 2 and body 3. rests: their joints. picture: the JPEG of the clothes. */
export function pack(two, three, rests, picture) {
  const a = two.userData, b = three.userData, { n } = a, arrays = [], blocks = []; let size = 0
  // whole numbers as the difference from the one before (with the wrap of the type): this compresses better
  const steps = (v) => { if (!(v instanceof Float32Array)) for (let i = v.length - 1; i > 0; i--) v[i] -= v[i - 1]; return v }
  const put = (name, v) => { arrays.push([name, v.constructor.name, size, v.length]); const u = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); blocks.push([size, u]); size += (u.length + 3) & ~3 }
  // one component of all points after the other: this compresses better
  const planes = (name, from, list) => { const [Type, w, to] = HOW[name], c = list.length, v = new Type(w * c); for (let k = 0; k < w; k++) for (let i = 0; i < c; i++) v[k * c + i] = to(from[name][w * list[i] + k], k); return steps(v) }
  const all = Array.from({ length: n }, (_, i) => i), moved = all.filter((i) => POSED.some((name) => { const w = HOW[name][1]; for (let k = w * i; k < w * i + w; k++) if (a[name][k] !== b[name][k]) return true; return false }))
  for (const name of Object.keys(HOW)) { put(name, planes(name, a, all)); if (!POSED.includes(name) && b[name].some((v, i) => v !== a[name][i])) throw Error('The bodies differ in ' + name) }
  const index = two.geometry.index.array, other = three.geometry.index.array, turned = []
  for (let t = 0; t < index.length; t += 3) { if (index[t] !== other[t] || (index[t + 1] !== other[t + 1] && (index[t + 1] !== other[t + 2] || index[t + 2] !== other[t + 1]))) throw Error('The bodies differ in their triangles'); if (index[t + 1] !== other[t + 1]) turned.push(t / 3) }
  put('index', steps(Uint16Array.from(index))); put('moved', steps(Uint16Array.from(moved))); put('turned', steps(Uint16Array.from(turned))); for (const name of POSED) put('real ' + name, planes(name, b, moved)); for (const [name, { meet }] of [['meet', a], ['real meet', b]]) put(name, steps(rows(meet, false))); put('picture', picture)
  const head = new TextEncoder().encode(JSON.stringify({ n, sewn: a.sewn, lists: two.geometry.groups.map((g, k) => [a.lists[k][0], g.count]), rests, arrays })), start = 4 + ((head.length + 3) & ~3), out = new Uint8Array(start + size)
  new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 4); for (const [o, u] of blocks) out.set(u, start + o); return out
}

/** The arrays of the file, by name. */
export function open(buffer) {
  const long = new DataView(buffer).getUint32(0, true), { arrays, ...head } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long))), start = 4 + ((long + 3) & ~3), types = { Int8Array, Uint8Array, Int16Array, Uint16Array, Float32Array }
  return { ...head, ...Object.fromEntries(arrays.map(([name, type, o, count]) => { const v = new types[type](buffer, start + o, count); if (type !== 'Float32Array' && name !== 'picture') for (let i = 1; i < count; i++) v[i] += v[i - 1]; return [name, v] })) }
}

/** New arrays for one body, as in userData of computed(). The lists hold the triangles that are drawn. */
export function arraysOf(file, real) {
  const { n, sewn } = file, a = { n, sewn, real, headless: true }, index = Uint32Array.from(file.index)
  for (const [name, [, w, , from, Type]] of Object.entries(HOW)) { const v = (a[name] = new Type(w * n)), s = file[name]; for (let k = 0; k < w; k++) for (let i = 0, o = k * n; i < n; i++) v[w * i + k] = from(s[o + i], k) }
  if (real) {
    const { moved, turned } = file, c = moved.length; for (const name of POSED) { const [, w, , from] = HOW[name], s = file['real ' + name]; for (let k = 0; k < w; k++) for (let j = 0; j < c; j++) a[name][w * moved[j] + k] = from(s[k * c + j], k) }
    for (const t of turned) { const b = index[3 * t + 1]; index[3 * t + 1] = index[3 * t + 2]; index[3 * t + 2] = b }
  }
  a.meet = rows(file[real ? 'real meet' : 'meet'], true)
  let o = 0; a.lists = file.lists.map(([l, count]) => [l, index.subarray(o, (o += count))]); return a
}
