// The orchard outfit of Ana from its data file: a linen shirt, jeans and flat boots. Each garment can go with the present ones. scripts/garments/outfit/ makes the file (file.mjs writes it).
// Loaded only when a garment of it is chosen. Record: docs/people-body/garments.md, "Orchard outfit".
import { ANA_FILES } from './files.js'
import { PART, TILE } from './outfit-wgsl.js'
import { placeOf } from './outfit-picture.js'

const HIGH = 0.9, FINE = 32000, SHAPES = 6 // shapes for each point: a row of five, of which the two nearest are mixed, and one more
/** Name in the file: type, values for each point, factor. The arrays are stored column after column as steps from the point before. */
export const HOW = {
  pos: [Int16Array, 3, FINE], nor: [Int8Array, 3, 127], uv: [Int16Array, 2, 20], piece: [Uint8Array, 1, 1], d: [Uint16Array, 1, 100], free: [Uint8Array, 1, 5], along: [Uint16Array, 1, 10], shade: [Uint8Array, 1, 255], part: [Uint8Array, 1, 1], bone: [Uint8Array, 6, 1], wt: [Uint8Array, 6, 255], way: [Int8Array, 4, 1], shape: [Int8Array, 3 * SHAPES, 127 / 90], lift: [Int8Array, 1, 127], room: [Uint8Array, 1, 1],
}
/** Below this height the shapes of the shirt go with the legs. arms: a point whose shapes go with the arms. far: the longest shape, as a multiple of 90 mm. */
export const EDGE = 1.08
const arms = (a, i) => a.lift[i] > -0.99 && a.pos[3 * i + 1] >= EDGE && a.part[i] < PART.denim, far = (a, i) => (arms(a, i) ? 4 / 3 : a.lift[i] > -0.99 && a.part[i] < PART.denim ? 2 : 1)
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
/** A number too large for one byte stays at the largest: without this a fold of -92 mm became one of +90 mm. */
const held = (Type, v) => (Type === Int8Array ? Math.max(-127, Math.min(127, v)) : v)
export function pack(a) {
  // The file has the normals only where they are not those of the triangles (thin edges).
  const round = { ...a, pos: a.pos.map((v, i) => { const o = i % 3 === 1 ? HIGH : 0; return Math.round((v - o) * FINE) / FINE + o }) }, near = normalsOf(round, sameOf(round)), nor = Array.from(a.nor); for (let i = 0; i < 3 * a.n; i += 3) { const d = [0, 1, 2].map((c) => (nor[i + c] - near[i + c]) / 2), small = Math.hypot(...d) < 0.02; for (let c = 0; c < 3; c++) nor[i + c] = small ? 0 : d[c] } a = { ...a, nor }
  a = { ...a, shape: a.shape.map((v, j) => v / far(a, Math.floor(j / 3 / SHAPES))) }; const arrays = [], blocks = []; let size = 0
  const put = (name, v) => { let u; if (v.BYTES_PER_ELEMENT === 2) u = split(v); else { u = new Uint8Array(v.length); for (let i = 0, last = 0; i < v.length; last = v[i++]) u[i] = v[i] - last } arrays.push([name, v.constructor.name, size, v.length]); blocks.push([size, u]); size += (u.length + 3) & ~3 }
  for (const [name, [Type, w, k]] of Object.entries(HOW)) { const v = new Type(w * a.n); for (let c = 0; c < w; c++) for (let i = 0; i < a.n; i++) v[c * a.n + i] = held(Type, Math.round(k * (a[name][w * i + c] - (name === 'pos' && c === 1 ? HIGH : 0)))); put(name, v) }
  const T = a.index.length / 3, index = new Uint16Array(3 * T); for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) index[k * T + t] = a.index[3 * t + k] - (k ? a.index[3 * t] : 0)
  put('index', index); put('meet', Int16Array.from(a.meet))
  const head = new TextEncoder().encode(JSON.stringify({ n: a.n, groups: a.groups, tail: a.tail, rest: a.rest, keys: a.keys, arrays })), start = 4 + ((head.length + 3) & ~3), out = new Uint8Array(start + size)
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
  for (let i = 0; i < a.n; i++) for (let c = 0; c < 3 * SHAPES; c++) a.shape[3 * SHAPES * i + c] *= far(a, i)
  a.same = sameOf(a); a.plain = normalsOf(a, a.same); const near = a.plain; for (let i = 0; i < 3 * a.n; i += 3) { const v = [0, 1, 2].map((c) => near[i + c] + 2 * a.nor[i + c]), l = Math.hypot(...v) || 1; for (let c = 0; c < 3; c++) a.nor[i + c] = v[c] / l }
  return a
}
/** Fewer triangles of the same points, for the shadow: one layer of cloth without buttons and turned edges, seams closed, and flat places with larger triangles. The shadow is looked up 8 mm off the cloth (light.js), so an error of a few mm does not show. rounds: each one takes away about a third. -> { index, groups } like those of the outfit. */
export function plainer(a, rounds = 4) {
  const { n, pos, uv, part, index } = a, same = a.same, X = (i, c) => pos[3 * i + c], list = [], groups = []
  const normal = (i, j, k) => { const [a, b, c, d, e, f] = [0, 1, 2].map((q) => X(j, q) - X(i, q)).concat([0, 1, 2].map((q) => X(k, q) - X(i, q))); return [b * f - c * e, c * d - a * f, a * e - b * d] }
  for (const [g, under, start, count] of a.groups) { // a strip of a turned edge has no width in the pattern
    const from = list.length; for (let t = start; t < start + count; t += 3) { const [i, j, k] = index.subarray(t, t + 3), p = part[i], wide = p >= PART.leather || Math.abs((uv[2 * j] - uv[2 * i]) * (uv[2 * k + 1] - uv[2 * i + 1]) - (uv[2 * j + 1] - uv[2 * i + 1]) * (uv[2 * k] - uv[2 * i])) > 1; const q = [same[i], same[j], same[k]]; if (wide && p !== PART.horn && p !== PART.metal && q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) list.push(q) }
    groups.push([g, under, from, list.length - from])
  }
  const dead = new Uint8Array(list.length)
  for (let round = 0; round < rounds; round++) {
    const at = Array.from({ length: n }, () => null), still = new Uint8Array(n); list.forEach((t, k) => { if (!dead[k]) for (const i of t) (at[i] ??= []).push(k) })
    for (let i = 0; i < n; i++) {
      const ring = at[i]; if (!ring || still[i] || ring.length > 9) continue
      const next = new Map(); for (const k of ring) for (const j of list[k]) if (j !== i) next.set(j, (next.get(j) ?? 0) + 1); if ([...next.values()].some((v) => v !== 2) || [...next.keys()].some((j) => still[j] === 2)) continue // a point on an edge stays
      let best = -1, least = 0.0025; for (const j of next.keys()) { // the point goes to the neighbour that leaves the surface nearest to it
        let far = 0; for (const k of ring) { const t = list[k]; if (t.includes(j)) continue; const u = t.map((q) => (q === i ? j : q)), m = normal(...u), o = normal(...t), l = Math.hypot(...m), d = Math.abs([0, 1, 2].reduce((s, c) => s + m[c] * (X(i, c) - X(j, c)), 0)) / (l || 1e-12); if (l < 1e-6 || m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0.7 * l * Math.hypot(...o)) { far = 1; break } far = Math.max(far, d) }
        if (far < least) { least = far; best = j }
      }
      if (best < 0) continue
      for (const k of ring) { if (list[k].includes(best)) dead[k] = 1; else list[k] = list[k].map((q) => (q === i ? best : q)) } still[i] = 2; for (const j of next.keys()) still[j] = Math.max(still[j], 1)
    }
  }
  const out = []; return { groups: groups.map(([g, under, from, count]) => { const start = out.length; for (let k = from; k < from + count; k++) if (!dead[k]) out.push(...list[k]); return [g, under, start, out.length - start] }), index: Uint16Array.from(out) }
}
/** Whether a point of the present shirt goes with an arm: half of its weight or more is on bones of the arms. */
export const ofArm = (a, i) => { let s = 0; for (let k = 6 * i; k < 6 * i + 6; k++) if ((a.bone[k] > 1 && a.bone[k] < 10) || (a.bone[k] > 16 && a.bone[k] < 250)) s += a.wt[k]; return s >= 0.5 }
/** The present shirt tucked into the jeans. Its triangles would end in steps, so the points below the height TUCK go up to that line, and the line lies behind the waistband. t: the triangles of the trunk of the shirt that stay, o: the outfit. -> Map: point, new place. */
export const TUCK = BAND - 0.008
export function tucked(a, t, o) {
  const N = 48, slot = (x, z) => Math.floor((Math.atan2(z, x) / Math.PI + 1) * (N / 2)) % N, band = new Array(N).fill(9), at = (i) => [a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2]], key = (p) => p.map((v) => Math.round(v * 1e5)).join(), sums = new Map(), out = new Map()
  for (let i = 0; i < o.n; i++) if (o.part[i] === 10 && Math.abs(o.pos[3 * i + 1] - TUCK) < 0.016) { const [x, z] = [o.pos[3 * i], o.pos[3 * i + 2]], k = slot(x, z); band[k] = Math.min(band[k], Math.hypot(x, z)) }
  for (let j = 0; j < t.length; j += 3) for (const l of t.slice(j, j + 3)) { const p = at(l); if (p[1] > TUCK) continue; const k = key(p), s = sums.get(k) ?? { v: [0, 0, 0], n: 0, points: new Set() }; sums.set(k, s); s.points.add(l); for (const h of t.slice(j, j + 3)) { const q = at(h); if (q[1] <= TUCK) continue; const u = (TUCK - p[1]) / (q[1] - p[1]); s.n++; for (let c = 0; c < 3; c++) s.v[c] += p[c] + u * (q[c] - p[c]) } }
  const inside = ([x, y, z]) => { const r = Math.hypot(x, z), k = slot(x, z), most = Math.min(band[k], band[(k + 1) % N], band[(k + N - 1) % N]) - 0.002, free = soft(BAND, BAND + 0.024, y), s = Math.min(1, (most + free * Math.max(0, r - most)) / r); return [x * s, y, z * s] } // the cloth goes in over the last 24 mm above the waistband
  for (const { v, n, points } of sums.values()) for (const i of points) out.set(i, inside([v[0] / n, TUCK, v[2] / n]))
  for (const i of new Set(t)) if (!out.has(i) && a.pos[3 * i + 1] < BAND + 0.024) out.set(i, inside(at(i)))
  return out
}
/** Height of the edge of the loose shirt over a place, m. */
export const tailAt = (tail, x, z) => { const m = tail.length, t = ((Math.atan2(z, x) / Math.PI + 1) * m) / 2 - 0.5 + m, i = Math.floor(t), f = t - i; return (tail[i % m] * (1 - f) + tail[(i + 1) % m] * f) / 1000 }

/** One vertex buffer in the layout of the clothes of person.js. words: 32-bit numbers for each point; slot: the place of a bone in the buffer of the matrices; layout: the places of the pieces in their picture (plan of outfit-picture.js). */
export function vertices(a, words, slot, layout) {
  const data = new ArrayBuffer(4 * words * a.n), f = new Float32Array(data), b = new Uint8Array(data), s = new Int8Array(data)
  for (let i = 0; i < a.n; i++) {
    const o = words * i, k = 4 * o, p = a.part[i], own = layout.slot(i) < 0, x = a.uv[2 * i], y = a.uv[2 * i + 1]
    f.set([a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2], a.nor[3 * i], a.nor[3 * i + 1], a.nor[3 * i + 2], ...(own ? [x, y] : placeOf(layout, a, i)), a.shade[i], a.lift[i], own ? a.d[i] : x / TILE, own ? a.along[i] : y / TILE], o); let sum = 0; for (let j = 0; j < 6; j++) sum += a.wt[6 * i + j]
    for (let j = 0; j < 6; j++) { f[o + 12 + j] = a.wt[6 * i + j] / sum; b[k + 72 + j] = slot(a.bone[6 * i + j]) } b[k + 78] = p; b[k + 79] = Math.min(255, Math.round(5 * a.free[i])); for (let j = 0; j < 4; j++) s[k + 80 + j] = a.way[4 * i + j]
  }
  return data
}
/** What a raised arm does to all of the shirt on its side (side: 0 right, 1 left; e: angle of the arm, degrees; fore, aside: how much of it is forward and to the side): how far the shirt goes up, m; how far the sleeve slides up the arm, m; how far it rolls round the arm, radians: the cloth does not turn with the bone. */
const ROLL = [[[[0, 0], [45, 28], [77, 20], [103, 48], [128, 62], [154, 78]], [[32, 0], [64, -20], [90, -38]]], [[[0, 0], [45, 23], [77, 65], [103, 81], [128, 103], [154, 124]], [[32, 0], [64, 16], [90, 22]]]]
const pulls = (side, e, fore, aside) => [along(e, [25, 0], [90, 0.03], [160, 0.05]), along(e, [0, 0], [45, 0.008], [64, 0.024], [90, 0.052], [154, 0.096]) * (fore + 0.4 * aside), ((along(e, ...ROLL[side][0]) * fore + along(e, ...ROLL[side][1]) * aside) * Math.PI) / 180]
/** The place p at rest with that, or with n the direction n of the cloth there: the same as pulled and rolled in skin.js. of: pulls for right and left; lift: above 0 the share of the rise, below 0 of the slide and the roll; more: room between the turn of the sleeve and the cloth under it. */
export function pulled([x, y, z], lift, of, n, more = 0) {
  const s = z < 0 ? -1 : 1, [, slide, roll] = of[s < 0 ? 1 : 0], t = lift < 0 ? -lift * roll : 0, c = Math.cos(t), i = Math.sin(t)
  if (n) return [n[0] * c + s * n[2] * i, n[1], n[2] * c - s * n[0] * i]
  if (lift < 0) { // the sleeve is an oval round the arm, and it stays 5 mm outside the arm
    const mid = (y) => 0.23 - 0.175 * Math.max(y - 1.07, 0), u = s * z - mid(y), f = (x + 0.019) / 1.17, q = y - lift * slide, a = u * c - f * i, h = 1.17 * (u * i + f * c) - (s < 0 ? 0 : 0.012 * Math.min(1, Math.max(0, t / 0.45))), m = Math.hypot(h / (0.042 + more + 0.2 * Math.min(0.08, Math.max(0, q - 1.14))), a / (0.041 + more + 0.075 * Math.max(q - 1.14, 0)))
    const out = 1 - lift * Math.min(1, Math.max(0, (-lift * slide) / 0.008)) * Math.max(0, 1 / Math.max(m, 0.2) - 1); return [h * out - 0.019, q, s * (mid(q) + a * out)]
  }
  const k = Math.min(1, Math.max(0, (z + 0.12) / 0.24)), q = k * k * (3 - 2 * k), l = lift * (of[1][0] * (1 - q) + of[0][0] * q), h = Math.hypot(x, z) || 1; return [x + (0.12 * l * x) / h, y + l, z + (0.12 * l * z) / h]
}
/** The mean matrix of the bones of each point in one of the poses of the arm shapes (a.keys: matrices of the right arm; the left arm is its mirror): 12 numbers. */
function blended(a, key) {
  const { bones, left, of } = a.keys, at = new Map(); bones.forEach((b, j) => { const m = of[key].slice(12 * j, 12 * j + 12); at.set(b, m); at.set(b + left, m.map((v, k) => ((k % 4 === 2) !== (k >> 2 === 2) ? -v : v))) })
  const last = Math.max(...bones), same = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; // elbow and forearm are not in the poses: they go straight on from the upper arm
  return (i, out) => { let s = 0; out.fill(0); for (let j = 6 * i; j < 6 * i + 6; j++) { const w = a.wt[j]; if (!w) continue; const b = a.bone[j], m = at.get(b) ?? (b > 16 ? at.get(last + (a.pos[3 * i + 2] < 0 ? left : 0)) : same); s += w; for (let k = 0; k < 12; k++) out[k] += w * m[k] } for (let k = 0; k < 12; k++) out[k] /= s; return out }
}
/** The second vertex buffer: six shapes, each snorm8x4 with 90 mm as 1 (near the armholes 120 mm, the tail of the shirt 180 mm), and then what each does to the normal, with 2 as 1. The fourth number of the first shape: the room under the loose shirt, 127 mm as 1 (pressed). The shapes of the arms come after the bones (worn in skin.js), so their normals are those of the shirt on the raised arms. */
export function shapes(a) {
  const { n, index } = a, out = new Int8Array(8 * SHAPES * n), pos = new Float32Array(3 * n), R = new Float64Array(12), v = [0, 0, 0], arm = Uint8Array.from({ length: n }, (_, i) => arms(a, i)), W = 3 * SHAPES
  for (let i = 0; i < n; i++) for (let k = 0; k < SHAPES; k++) for (let c = 0; c < 3; c++) out[8 * SHAPES * i + 4 * k + c] = Math.max(-127, Math.min(127, Math.round((a.shape[W * i + 3 * k + c] * 127) / 90 / far(a, i))))
  for (let i = 0; i < n; i++) out[8 * SHAPES * i + 3] = Math.min(127, a.room[i])
  for (let k = 0; k < SHAPES; k++) for (const up of [1, 0]) { // the shapes of the raised arms and those of elbows and legs never go together
    if (!up && k > 1 && k < 5) continue
    const mix = up ? blended(a, k) : null, of = [0, 1].map((side) => pulls(side, k < 5 ? ARMS[k] : 90, +(k < 5), +(k > 4)))
    for (let i = 0; i < n; i++) { const o = 3 * i; for (let c = 0; c < 3; c++) v[c] = arm[i] === up ? a.shape[W * i + 3 * k + c] / 1000 : 0; if (mix) { mix(i, R); const q = pulled(a.pos.subarray(o, o + 3), a.lift[i], of); for (let c = 0; c < 3; c++) pos[o + c] = R[4 * c] * q[0] + R[4 * c + 1] * q[1] + R[4 * c + 2] * q[2] + R[4 * c + 3] + v[c] } else for (let c = 0; c < 3; c++) pos[o + c] = a.pos[o + c] + v[c] }
    const nor = normalsOf({ n, pos, index }, a.same)
    for (let i = 0; i < n; i++) {
      if (arm[i] !== up) continue
      const o = 3 * i, p = a.plain; if (mix) { mix(i, R); const q = pulled(a.pos.subarray(o, o + 3), a.lift[i], of, p.subarray(o, o + 3)); for (let c = 0; c < 3; c++) v[c] = R[4 * c] * q[0] + R[4 * c + 1] * q[1] + R[4 * c + 2] * q[2]; const l = Math.hypot(...v) || 1; for (let c = 0; c < 3; c++) v[c] /= l } else for (let c = 0; c < 3; c++) v[c] = p[o + c]
      for (let c = 0; c < 3; c++) out[8 * SHAPES * i + 4 * (SHAPES + k) + c] = Math.round((nor[o + c] - v[c]) * 63.5)
    }
  }
  return out
}
const along = (x, ...p) => { for (let i = 1; i < p.length; i++) if (x < p[i][0]) return x <= p[i - 1][0] ? p[i - 1][1] : p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (x - p[i - 1][0])) / (p[i][0] - p[i - 1][0]); return p.at(-1)[1] }
/** So much of the fold of a bent elbow stays when the arm is straight: washed linen keeps its creases. */
const KEPT = 0.35
/** Where an arm lies on the loose shirt, the cloth gives way toward the trunk. limbs: for right and left the middle of the upper arm, the elbow and the end of the palm in the world (m), three numbers each, and with them, as the fourth numbers, the way from the forearm to the trunk. The same rule as pressed in skin.js.
 * PRESS: room round upper arm, elbow and hand with their sleeve, m; width of the dent, m; arm: least distance of a sleeve from the middle of the forearm, m; between these heights at rest it goes to nothing, because there the sleeve is sewn on, m. */
export const PRESS = { room: [0.05, 0.05, 0.034], wide: 0.085, arm: 0.043, high: [1.17, 1.24] }
const ARM = [[-0.0145, 1.251, 0.203], [-0.021, 1.101, 0.225], [-0.018, 0.804, 0.236]], AXIS = [[-0.01, 0.96, 0], [-0.01, 1.3, 0]]
export function limbs(M, size = 1, out = new Float32Array(24)) {
  const put = (b, [x, y, z]) => [0, 1, 2].map((k) => M[12 * b + 4 * k] * x + M[12 * b + 4 * k + 1] * y + M[12 * b + 4 * k + 2] * z + M[12 * b + 4 * k + 3]), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0), minus = (a, b) => a.map((v, k) => v - b[k]), [low, high] = AXIS.map((p, b) => put(b, p)), up = minus(high, low)
  for (const side of [0, 1]) {
    const p = ARM.map(([x, y, z], k) => put((side ? 8 : 2) + (k > 1), [x, y, side ? -z : z])), fore = minus(p[2], p[1]), mid = p[1].map((v, k) => v + fore[k] / 2), t = Math.min(1.3, Math.max(-0.5, dot(minus(mid, low), up) / dot(up, up)))
    let d = low.map((v, k) => v + t * up[k] - mid[k]); const far = Math.hypot(...d) || 1, s = dot(d, fore) / dot(fore, fore); d = d.map((v, k) => v - s * fore[k]); const l = Math.hypot(...d) || 1, sure = along(l / far, [0.25, 0], [0.5, 1]) // an arm that points at the trunk has no side
    for (let k = 0; k < 3; k++) out.set([...p[k].map((v) => v * size), (d[k] / l) * sure], 12 * side + 4 * k)
  }
  return out
}
/** The way of the cloth at w (in the world, m) and what it does to the normal: [way, normal, how much of it]. at: the place at rest; L: limbs; inward: the way from the right side of the chest to the left; room: how far it can go before it lies on the jeans or on her, m; out: the way out of the trunk here (outward, with the bones). */
export function pressed(w, at, L, inward, room, out, lift = 0, more = 0) {
  if (lift < 0) { // a sleeve stays outside the forearm, also when the elbow is bent
    const o = at[2] > 0 ? 4 : 16, a = [L[o], L[o + 1], L[o + 2]], ab = [4, 5, 6].map((k, i) => L[o + k] - a[i]), u = Math.min(1, Math.max(0, ab.reduce((s, v, k) => s + v * (w[k] - a[k]), 0) / ab.reduce((s, v) => s + v * v, 1e-9))), v = w.map((x, k) => x - a[k] - u * ab[k]), l = Math.hypot(...v) || 1
    const push = Math.max(0, PRESS.arm + more - l) * -lift * soft(-0.01, 0.04, u); return [v.map((x) => (x / l) * push), [0, 0, 0], 0]
  }
  const way = [0, 0, 0], lean = [0, 0, 0], share = 1 - soft(...PRESS.high, at[1]); let most = 0, left = room; if (share <= 0) return [way, lean, 0]
  for (const side of [0, 1]) for (const n of [0, 1]) {
    const o = 12 * side + 4 * n, a = [L[o], L[o + 1], L[o + 2]], ab = [4, 5, 6].map((k, i) => L[o + k] - a[i]), d = n ? [3, 7, 11].map((k) => L[12 * side + k]) : inward.map((v) => (side ? -v : v)), u = Math.min(1, Math.max(0, ab.reduce((s, v, k) => s + v * (w[k] - a[k]), 0) / ab.reduce((s, v) => s + v * v, 1e-9))), v = w.map((x, k) => x - a[k] - u * ab[k])
    const s = v.reduce((t, x, k) => t + x * d[k], 0), f = v.map((x, k) => x - s * d[k]), into = Math.max(0, -d.reduce((t, x, k) => t + x * out[k], 0)), l = f.reduce((t, x) => t + x * x, 0) / PRESS.wide ** 2, r = PRESS.room[n] + (PRESS.room[n + 1] - PRESS.room[n]) * u, push = Math.min(left / Math.max(into, 0.5), Math.max(0, r * (1 - l) - s) * (1 - soft(1, 2, l)) * soft(-0.17, -0.11, s) * share * Math.hypot(...d))
    if (push <= 0) continue; left = Math.max(0, left - push * into); for (let k = 0; k < 3; k++) { way[k] += push * d[k]; lean[k] -= push * (d[k] + (2 * r * f[k]) / PRESS.wide ** 2) } most += push
  }
  return [way, lean, Math.min(0.8, most / 0.02)]
}
/** The share of the level part of the way d that a point p of a trouser leg can go when a bent knee pulls the leg back: the leg stops at the shaft of the boot. The same as overBoot in skin.js. */
export function overBoot([x, y, z], d) {
  if (y > 0.26) return 1; const s = z < 0 ? -1 : 1, rx = 0.053 + 0.6 * Math.max(0, 0.11 - y - d[1]), rz = 0.047, a = (x + 0.01) / rx, b = (s * z - 0.085) / rz, u = d[0] / rx, v = (s * d[2]) / rz, A = u * u + v * v, B = a * u + b * v, C = a * a + b * b - 1, D = B * B - A * C
  if (A < 1e-9 || B >= 0) return 1; const t = Math.min(1, Math.max(0, (-B - Math.sqrt(Math.max(0, D))) / A)), k = Math.max(soft(0.17, 0.26, y), soft(0, 0.9, -D / A)); // a way that passes close by is held in part, so that the hem does not tear
  return t * (1 - k) + k
}
/** The way out of the trunk at a place at rest: the trunk is an oval. */
export const outward = ([x, , z]) => { const a = (x + 0.01) / 0.0144, b = z / 0.0289, l = Math.hypot(a, b) || 1; return [a / l, 0, b / l] }
const soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The row of the shapes for an arm that goes up forward, degrees. */
export const ARMS = [45, 77, 103, 128, 154]
/** What raised arms and bent legs do to these clothes: right arm, left arm, right leg, left leg, right elbow, left elbow, four numbers each: how far the loose shirt goes up with an arm or the sleeve slides up it (m; for the elbows the last number is how far the sleeve rolls round the arm, radians), the place in the row of shapes (1 is the first, 1.5 half of the first and half of the second), how much of the row, how much
 * of the last shape. Rows: arm forward (ARMS), hip 45 and 90, elbow 60 and 120 degrees; the last shape: arm to the side 90, knee 90 degrees. M: matrices of figure.js. The same rule in scripts/garments/outfit/weights.py. */
export function drives(M, out = new Float32Array(24)) {
  const turn = (a, b) => [0, 1, 2].map((k) => M[12 * a + k] * M[12 * b + 1] + M[12 * a + 4 + k] * M[12 * b + 5] + M[12 * a + 8 + k] * M[12 * b + 9]), deg = 180 / Math.PI, angle = (c) => Math.acos(Math.max(-1, Math.min(1, c))) * deg
  for (const side of [0, 1]) {
    const d = turn(1, side ? 8 : 2).map((v) => -v), e = angle(-d[1]), q = Math.atan2(d[2] * (1 - 2 * side), d[0]) * deg
    const fore = along(Math.abs(q), [25, 1], [85, 0]), aside = along(q, [25, 0], [85, 1], [130, 1], [170, 0])
    const [rise, slide, roll] = pulls(side, e, fore, aside)
    out.set([rise, along(e, [0, 0], ...ARMS.map((v, i) => [v, i + 1])), fore, along(e, [0, 0], [90, 1], [160, 0]) * aside], 4 * side)
    const leg = side ? 13 : 10, t = turn(0, leg), hip = Math.atan2(-t[0], t[1]) * deg; out.set([0, along(hip, [0, 0], [90, 2]), 1, along(angle(turn(leg, leg + 1)[1]), [0, 0], [90, 1], [150, 1.3])], 8 + 4 * side)
    out.set([slide, along(angle(turn(side ? 8 : 2, side ? 9 : 3)[1]), [0, KEPT], [60, 1], [120, 2]), 1, roll], 16 + 4 * side)
  }
  return out
}
/** The form that her hair lies on (Field of docs/studies/faces/hair.js: chest with the present clothes, m * 4000) with the collar, yoke and fronts of the linen shirt added, and MORE room, because the grid is coarse: new values for the field. */
export function collarIn({ lo, h, n, v }, a) {
  const FAR = 0.03, MORE = 0.008, out = Int8Array.from(v), best = new Float32Array(v.length).fill(FAR), r = Math.ceil(FAR / h), sleeve = [3, 4, 5] // sleeves, turns and the hidden collar stand do not count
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
