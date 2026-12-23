// The orchard outfit of Ana from its data file: a linen shirt, jeans and flat boots. Each garment can go with the present ones. scripts/garments/outfit/ makes the file (file.mjs writes it).
// Loaded only when a garment of it is chosen. Record: docs/people-body/garments.md, "Orchard outfit".
import { ANA_FILES } from './files.js'
import { PART, PIECE } from './outfit-wgsl.js'

const HIGH = 0.9, FINE = 32000
/** Name in the file: type, values for each point, factor. The arrays are stored column after column as steps from the point before. */
export const HOW = {
  pos: [Int16Array, 3, FINE], nor: [Int8Array, 3, 127], uv: [Int16Array, 2, 20], piece: [Uint8Array, 1, 1], d: [Uint16Array, 1, 100], free: [Uint8Array, 1, 5], along: [Uint16Array, 1, 10], shade: [Uint8Array, 1, 255], part: [Uint8Array, 1, 1], bone: [Uint8Array, 6, 1], wt: [Uint8Array, 6, 255], way: [Int8Array, 4, 1], shape: [Int8Array, 9, 127 / 90], lift: [Int8Array, 1, 127],
}
/** The tail of the shirt: its shapes go with the legs, and they are twice as far as the others. */
export const EDGE = 1.08
const far = (a, i) => (a.pos[3 * i + 1] < EDGE && a.lift[i] >= 0 && a.part[i] < PART.denim ? 2 : 1)
/** Which garment of the person each group of triangles is, in the order of the file, and the parts of the present clothes that it takes the place of (docs/studies/rummage/parts.js). */
export const GARMENTS = Object.freeze({ shirt: { parts: [2, 4] }, trousers: { parts: [3, 4] }, shoes: { parts: [5] } }), NAMES = Object.keys(GARMENTS)
/** Room between the edge of the loose shirt and the cloth under it that is not drawn, m: so far the edge goes up when she lifts her arms or bends (measured on the drapes). */
export const MARGIN = 0.11, BAND = 1.046 // the upper edge of the waistband, m

/** Steps from one number to the next, small ones first, all low bytes and then all high bytes: this compresses best. */
const split = (v) => { const n = v.length, u = new Uint8Array(2 * n); for (let i = 0, last = 0; i < n; i++) { const d = ((v[i] - last) << 16) >> 16, z = (d << 1) ^ (d >> 31); last = v[i]; u[i] = z; u[n + i] = z >> 8 } return u }
const join = (u, n) => { const v = new Uint16Array(n); for (let i = 0, last = 0; i < n; i++) { const z = u[i] | (u[n + i] << 8); v[i] = last += (z >>> 1) ^ -(z & 1) } return v }
/** Points at the same place in the same layer of cloth, also over a seam: the first one of each. */
function sameOf({ n, pos, piece, part }) {
  const first = new Map(), to = new Int32Array(n); for (let i = 0; i < n; i++) { const k = [Math.round(pos[3 * i] * FINE), Math.round((pos[3 * i + 1] - HIGH) * FINE), Math.round(pos[3 * i + 2] * FINE), part[i] === PART.inner ? 8 : part[i], piece[i] > 3 ? piece[i] : 0].join(); if (!first.has(k)) first.set(k, i); to[i] = first.get(k) } return to
}
/** Normals from the triangles; the same points have one normal. */
function normalsOf({ n, pos, index }, to) {
  const sum = new Float32Array(3 * n)
  for (let t = 0; t < index.length; t += 3) {
    const [i, j, k] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]], a = pos[j] - pos[i], b = pos[j + 1] - pos[i + 1], c = pos[j + 2] - pos[i + 2], d = pos[k] - pos[i], e = pos[k + 1] - pos[i + 1], f = pos[k + 2] - pos[i + 2], x = b * f - c * e, y = c * d - a * f, z = a * e - b * d
    for (let q = 0; q < 3; q++) { const o = 3 * to[index[t + q]]; sum[o] += x; sum[o + 1] += y; sum[o + 2] += z }
  }
  const out = new Float32Array(3 * n); for (let i = 0; i < n; i++) { const o = 3 * to[i], l = Math.hypot(sum[o], sum[o + 1], sum[o + 2]) || 1; for (let c = 0; c < 3; c++) out[3 * i + c] = sum[o + c] / l } return out
}
export function pack(a) {
  // The file has the normals only where they are not those of the triangles (thin edges).
  const round = { ...a, pos: a.pos.map((v, i) => { const o = i % 3 === 1 ? HIGH : 0; return Math.round((v - o) * FINE) / FINE + o }) }, near = normalsOf(round, sameOf(round)), nor = Array.from(a.nor); for (let i = 0; i < 3 * a.n; i += 3) { const d = [0, 1, 2].map((c) => (nor[i + c] - near[i + c]) / 2), small = Math.hypot(...d) < 0.02; for (let c = 0; c < 3; c++) nor[i + c] = small ? 0 : d[c] } a = { ...a, nor }
  a = { ...a, shape: a.shape.map((v, j) => v / far(a, Math.floor(j / 9))) }; const arrays = [], blocks = []; let size = 0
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
  for (let i = 0; i < a.n; i++) if (far(a, i) > 1) for (let c = 0; c < 9; c++) a.shape[9 * i + c] *= 2
  a.same = sameOf(a); a.plain = normalsOf(a, a.same); const near = a.plain; for (let i = 0; i < 3 * a.n; i += 3) { const v = [0, 1, 2].map((c) => near[i + c] + 2 * a.nor[i + c]), l = Math.hypot(...v) || 1; for (let c = 0; c < 3; c++) a.nor[i + c] = v[c] / l }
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
/** The second vertex buffer: the three shapes, each snorm8x4 with 90 mm as 1 (the tail of the shirt 180 mm), and what each does to the normal, with 2 as 1. */
export function shapes(a) {
  const out = new Int8Array(24 * a.n), pos = new Float32Array(3 * a.n), arm = Uint8Array.from({ length: a.n }, (_, i) => a.lift[i] >= 0 && a.pos[3 * i + 1] >= EDGE && a.part[i] < PART.denim)
  for (const group of [1, 0]) for (let k = 0; k < 3; k++) { // the shapes of the raised arms and those of elbows and legs never go together
    for (let i = 0; i < a.n; i++) for (let c = 0; c < 3; c++) { const v = arm[i] === group ? a.shape[9 * i + 3 * k + c] : 0; if (v) out[24 * i + 4 * k + c] = Math.round((v * 127) / 90 / far(a, i)); pos[3 * i + c] = a.pos[3 * i + c] + v / 1000 }
    const nor = normalsOf({ n: a.n, pos, index: a.index }, a.same); for (let i = 0; i < a.n; i++) if (arm[i] === group) for (let c = 0; c < 3; c++) out[24 * i + 12 + 4 * k + c] = Math.round((nor[3 * i + c] - a.plain[3 * i + c]) * 63.5)
  }
  return out
}
const along = (x, ...p) => { for (let i = 1; i < p.length; i++) if (x < p[i][0]) return x <= p[i - 1][0] ? p[i - 1][1] : p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (x - p[i - 1][0])) / (p[i][0] - p[i - 1][0]); return p.at(-1)[1] }
/** So much of the fold of a bent elbow stays when the arm is straight: washed linen keeps its creases. */
const KEPT = 0.35
/** What raised arms and bent legs do to these clothes: right arm, left arm, right leg, left leg, right elbow, left elbow, each with how far the loose shirt goes up (m) and how much of three shapes: of an arm forward 90, up 160, to the side 90 degrees; of a leg hip 45, hip 90,
 * knee 90 degrees; of an elbow 60 and 120 degrees. M: matrices of figure.js. The same rule in scripts/garments/outfit/weights.py. */
export function drives(M, out = new Float32Array(24)) {
  const turn = (a, b) => [0, 1, 2].map((k) => M[12 * a + k] * M[12 * b + 1] + M[12 * a + 4 + k] * M[12 * b + 5] + M[12 * a + 8 + k] * M[12 * b + 9]), deg = 180 / Math.PI, angle = (c) => Math.acos(Math.max(-1, Math.min(1, c))) * deg
  for (const side of [0, 1]) {
    const d = turn(1, side ? 8 : 2).map((v) => -v), e = angle(-d[1]), h = Math.hypot(d[0], d[2]) + 1e-6, f = Math.max(0, d[0]) / h, s = Math.max(0, d[2] * (1 - 2 * side)) / h, low = along(e, [25, 0], [90, 1], [160, 0])
    out.set([along(e, [25, 0], [90, 0.05], [160, 0.085]), low * f * f, along(e, [90, 0], [160, 1]), low * s * s], 4 * side)
    const leg = side ? 13 : 10, t = turn(0, leg), hip = Math.atan2(-t[0], t[1]) * deg; out.set([0, along(hip, [0, 0], [45, 1], [90, 0]), along(hip, [45, 0], [90, 1]), along(angle(turn(leg, leg + 1)[1]), [0, 0], [90, 1], [150, 1.3])], 8 + 4 * side)
    const k = angle(turn(side ? 8 : 2, side ? 9 : 3)[1]); out.set([0, along(k, [0, KEPT], [60, 1], [120, 0]), along(k, [60, 0], [120, 1]), 0], 16 + 4 * side)
  }
  return out
}
/** The form that her hair lies on (Field of docs/studies/faces/hair.js: chest with the present clothes, m * 4000) with the collar, yoke and fronts of the linen shirt added, and MORE room, because the grid is coarse: new values for the field. */
export function collarIn({ lo, h, n, v }, a) {
  const FAR = 0.03, MORE = 0.004, out = Int8Array.from(v), best = new Float32Array(v.length).fill(FAR), r = Math.ceil(FAR / h), sleeve = [3, 4, 5] // sleeves, turns and the hidden collar stand do not count
  for (let i = 0; i < a.n; i++) {
    if (a.part[i] !== PART.linen || sleeve.includes(a.piece[i]) || a.pos[3 * i + 1] < 1.33) continue // her hair ends above that
    const c = [0, 1, 2].map((k) => (a.pos[3 * i + k] - lo[k]) / h), m = c.map(Math.round); if (m.some((q, k) => q < -r || q > n[k] + r)) continue
    for (let z = Math.max(0, m[2] - r); z <= Math.min(n[2] - 1, m[2] + r); z++) for (let y = Math.max(0, m[1] - r); y <= Math.min(n[1] - 1, m[1] + r); y++) for (let x = Math.max(0, m[0] - r); x <= Math.min(n[0] - 1, m[0] + r); x++) {
      const dx = (x - c[0]) * h, dy = (y - c[1]) * h, dz = (z - c[2]) * h, d = Math.hypot(dx, dy, dz), o = x + n[0] * (y + n[1] * z); if (d >= best[o]) continue
      best[o] = d; const s = dx * a.nor[3 * i] + dy * a.nor[3 * i + 1] + dz * a.nor[3 * i + 2]; out[o] = Math.max(-127, Math.min(v[o], Math.round(4000 * ((d < 0.016 ? s : Math.sign(s) * d) - MORE))))
    }
  }
  return out
}
let loading
export const loadOutfit = () => (loading ??= (async () => { const r = await fetch(ANA_FILES['ana-orchard.bin']); if (!r.ok) throw Error('orchard outfit'); return open(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) })().catch((e) => { loading = null; throw e }))
