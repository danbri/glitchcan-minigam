// Hair as single strands: the groom (scalp map, guides, clumps, strands), the movement of the guides, the light volume, and the shader text for WebGL2 and
// WebGPU. No Three.js here. Meshes for Three.js: hair-view.js. Interface, sources, costs and choices: docs/people-body/hair.md.
import { STYLES, FACE_HAIR } from './hair-styles.js?v=1'
export { STYLES, FACE_HAIR }
export const POINTS = 17 // points on a guide
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], along = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k], flat = (d, n) => unit(along(d, n, -dot(d, n)))
export const random = seed => { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const table = (x, xs, ys) => { let i = 0; if (x <= xs[0]) return ys[0]; while (i < xs.length - 2 && x > xs[i + 1]) i++; return mix(ys[i], ys[i + 1], clamp((x - xs[i]) / (xs[i + 1] - xs[i]))) }
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = t => t * t * (3 - 2 * t), u = e(x - i), v = e(y - j), w = e(z - k), c = (a, b, d) => hash(i + a, j + b, k + d); return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1 }

/** Signed distance (m) and its gradient from a grid of <name>.hair.bin. */
export class Field {
  constructor({ lo, h, n }, v) { Object.assign(this, { lo, h, n, v, x0: lo[0], y0: lo[1], z0: lo[2], k: 1 / h, n0: n[0], n1: n[1], n2: n[2] }) }
  at(x, y, z, g) {
    const { x0: X0, y0: Y0, z0: Z0, k: K, n0, n1, n2, v } = this; let a = (x - X0) * K, b = (y - Y0) * K, c = (z - Z0) * K; if (a < -1 || b < -1 || c < -1 || a > n0 || b > n1 || c > n2) { if (g) { g[0] = g[2] = 0; g[1] = 1 } return .032 }
    a = a < 0 ? 0 : a > n0 - 1.001 ? n0 - 1.001 : a; b = b < 0 ? 0 : b > n1 - 1.001 ? n1 - 1.001 : b; c = c < 0 ? 0 : c > n2 - 1.001 ? n2 - 1.001 : c; const i = a | 0, j = b | 0, k = c | 0, u = a - i, s = b - j, w = c - k, X = 1, Y = n0, Z = n0 * n1, o = i + Y * j + Z * k
    const p = v[o], q = v[o + X], r = v[o + Y], t = v[o + X + Y], P = v[o + Z], Q = v[o + X + Z], R = v[o + Y + Z], T = v[o + X + Y + Z], x0 = p + (q - p) * u, x1 = r + (t - r) * u, x2 = P + (Q - P) * u, x3 = R + (T - R) * u, y0 = x0 + (x1 - x0) * s, y1 = x2 + (x3 - x2) * s
    if (g) { const gx = ((q - p) * (1 - s) + (t - r) * s) * (1 - w) + ((Q - P) * (1 - s) + (T - R) * s) * w, gy = (x1 - x0) * (1 - w) + (x3 - x2) * w, gz = y1 - y0, l = Math.hypot(gx, gy, gz) || 1; g[0] = gx / l; g[1] = gy / l; g[2] = gz / l }
    return (y0 + (y1 - y0) * w) / 4000 }
}

// Where hair grows. All in cm on the mean head.
const LINE_Y = [-6, -4, -2, 0, 1.6, 2.2, 3.4, 5.2, 6.6, 7.8, 8.8, 9.6, 10.6], LINE_Z = [-4, -2.8, -2.6, -2.6, 3.5, 4.2, 4.5, 5, 6.2, 7, 8.2, 9.4, 11.5]
export const WHORL = [.9, 13, -4.6]
/** Share of hairs at a place on the scalp, 0 to 1. */
export function scalp(style, X, Y, Z) {
  const { line } = style, x = Math.abs(X), front = step(0, 4, Z), seed = style.seed
  const raise = (line.lift ?? 0) * front * step(6, 9, Y), wob = .22 * noise(X * .9 + seed, Y * .9, Z * .9) + .12 * noise(X * 2.3, Y * 2.3 + seed, Z * 2.3) + .10 * noise(seed, X * .35, Y * .3)
  const corner = (line.temple ?? 0) * Math.exp(-(((x - 5.2) / 2) ** 2)) * step(5.5, 8, Y) * front, peak = (line.peak ?? .25) * Math.exp(-((X / 1.3) ** 2)) * front
  let d = table(Y, LINE_Y, LINE_Z) - Z - 1.3 * raise - 1.5 * corner + peak + wob
  // round the ear: an oval, 6 mm above its root
  const ear = Math.hypot((Y - 1.4) / 4.4, (Z - .1) / 2.7) - 1; if (x > 5.5) d = Math.min(d, ear * 3.2)
  if (Z > -2 && Y < 3.2) d = Math.min(d, Y - 1.9 + wob) // side burn
  d = Math.min(d, (Y + 5.6 + .5 * x / 7 + .8 * wob) * 1.2) // nape
  let k = step(-.4 * (line.soft ?? .5), line.soft ?? .5, d) * step(9.6, 8.2, Z + (line.lift ?? 0) * 0 - 2 * step(8.6, 9.6, Y))
  if (line.crown) { const r = Math.hypot(X - WHORL[0], Y - WHORL[1], Z - WHORL[2]); k *= 1 - line.crown[1] * (1 - step(line.crown[0] * .45, line.crown[0] * 1.3, r + 1.2 * wob)) }
  if (line.bald) k *= 1 - line.bald[1] * step(line.bald[0] - 2.4, line.bald[0] + .6, Y + .22 * Z * step(-6, 6, Z) + 1.4 * wob)
  return k * (style.thin ? mix(style.thin, 1, step(11, 6, Y)) : 1)
}

/** The frame of the mean head for a person: to cm and back. */
export const frameOf = person => { const s = person.size, m = person.move; return { s, cm: p => [-(p[2] - m[2]) / s, (p[1] - m[1]) / s, (p[0] - m[0]) / s], m: q => [m[0] + s * q[2], m[1] + s * q[1], m[2] - s * q[0]], dir: q => [q[2], q[1], -q[0]], back: d => [-d[2], d[1], d[0]] } }

/** Direction in which the hair is combed at a place (unit, along the skin). n: direction out of the skin. */
function comb(S, zone, q, n) {
  const [X, Y, Z] = q, down = [0, -1, 0]; let c
  if (S.flow === 'out') return n
  if (zone === 2) return flat([S.fringe.sweep, -.5, 1], n)
  const w = [X - WHORL[0], Y - WHORL[1], Z - WHORL[2]], r = len(w), radial = flat(w, n), spin = cross(n, radial), twist = 1.1 * Math.exp(-r / 3.2), whorl = unit([0, 1, 2].map(k => radial[k] * Math.cos(twist) + spin[k] * Math.sin(twist)))
  if (S.flow === 'part') { const s = zone === 3 ? clamp(X / 3, -1, 1) : zone ? 1 : -1, behind = step(-1, -6, Z), high = step(6, 12, Y); c = flat([s * mix(1, .06, behind), -.55, mix(-.42, -.1, behind) * high], n); return unit(along(c, whorl, .6 * behind * high)) }
  const side = step(5, 7.6, Math.abs(X)); if (S.flow === 'swept') { const top = step(7.5, 11, Y) * step(-6, -1, Z), s = -Math.sign(S.part); c = unit(along(whorl, flat([s * 1, .15, -.12], n), 3 * top)); return unit(along(c, flat([0, -1, -.55], n), 1.6 * side * (1 - top))) }
  return unit(along(along(whorl, flat([0, -.2, 1], n), (S.forward ?? 0) * step(9, 12.5, Y) * step(-5, 0, Z)), flat([0, -1, -.35], n), 1.4 * side))
}
const zoneOf = (S, X, Y, Z) => S.fringe && Z > S.fringe.deep + .12 * Math.abs(X) * 2 && Math.abs(X - .4) < S.fringe.half && Y > 7.6 ? 2 : S.flow === 'part' ? Z < -5.2 || Y < 7 && Z < -1 ? 3 : +(X > S.part + .25 * Math.sin(Z * .7 + S.seed)) : 0
function lengthAt(S, X, Y, Z) { const top = step(6.5, 10.5, Y), back = step(1, -4, Z); let l = mix(mix(S.side, S.back, back), S.top, top); if (S.fade) { const k = step(S.fade[0] - 5, S.fade[1], Y); l = mix(.22, l, .12 + .88 * k) } return l }

function grow(S, frame, head, chest, root, n, zone, rnd) {
  const q = frame.cm(root), [X, Y, Z] = q, nc = frame.back(n), s = frame.s, g = [0, 0, 0], ds = .25, pts = [root], rank = clamp((Y + 4) / 18), out = (S.thick * mix(.22, 1, rank) * mix(.75, 1.15, rnd())) * (zone === 2 ? .55 : 1)
  let L = lengthAt(S, X, Y, Z) * mix(.94, 1.04, rnd()); if (zone === 2) L = 12
  if (S.form) { const { at, r } = S.form; let a = 0; for (let k = 0; k < 16; k++) { const p = along(q, nc, a), e = Math.hypot((p[0] - at[0]) / r[0], (p[1] - at[1]) / r[1], (p[2] - at[2]) / r[2]); a += (1 - e) * r[0] * .6; if (a < 0) a = 0 } L = Math.max(.5, a) * mix(.93, 1.05, rnd()) * (1 + .05 * noise(X * .5, Y * .5, Z * .5 + S.seed)) }
  let d = unit(along(comb(S, zone, q, nc), nc, S.flow === 'out' ? 0 : S.lift * 1.6)), p = root; const jx = .10 * noise(X, Y, Z + S.seed), jy = .10 * noise(X + 9, Y, Z), short = L < 14
  for (let u = 0; u < L; u += ds) {
    const c = frame.cm(p); let sd = head.at(p[0], p[1], p[2], g) / s, gc = frame.back(g); const b = chest ? chest.at(p[0], p[1], p[2]) / s : 9; if (b < sd) { chest.at(p[0], p[1], p[2], g); sd = b; gc = frame.back(g) }
    if (S.flow === 'out') { d = unit([d[0] + .02 * (jx + rnd() - .5), d[1] - .010 * u * ds, d[2] + .02 * (jy + rnd() - .5)]) } else {
      const near = step(4, 1.6, sd), hold = near * (zone === 2 ? 1 : short ? .5 : step(-1, 5, c[1]) * .55 + .0), w = comb(S, zone, c, gc), fall = short ? .05 + .02 * u : zone === 2 ? .30 : .10 + .30 * step(9, 1, c[1]) + .02 * Math.min(u, 10)
      d = [0, 1, 2].map(k => d[k] + ds * (hold * 1.6 * w[k] + (k === 1 ? -fall * 2 : 0) + (k === 0 ? jx * .5 : k === 2 ? jy * .5 : 0)))
      const want = Math.min(out * step(0, 2.2 + out, u + .5), out), miss = want - sd; if (miss > 0) { const into = dot(d, gc); d = along(d, gc, Math.max(0, -into) * .8 + miss * (short ? .5 : 1.1) * ds * 2) } else if (sd < 3.4 && c[1] > -1 && !short) d = along(d, gc, miss * .35 * ds) // lie on the layer below, do not stand off
      if (S.turn && c[1] < -3) { const mid = unit([-c[0], 0, -1.5 - c[2]]); d = along(d, mid, S.turn * ds * .16 * step(-4, -9, c[1])) }
      d = unit(d) }
    p = along(p, frame.dir(d), ds * s); const e = head.at(p[0], p[1], p[2], g), least = Math.min(.0012 * u + .0004, .003) + (b < 9 ? 0 : 0); if (e < least) p = along(p, g, least - e); if (chest) { const e2 = chest.at(p[0], p[1], p[2], g); if (e2 < .004) p = along(p, g, .004 - e2) }
    pts.push(p); const now = frame.cm(p)
    if (zone === 2 && now[1] < S.fringe.cut + .10 * Math.abs(now[0]) * -1 + .35 * noise(X * 1.3, S.seed, Y) + .2) break
    if (S.cut && zone !== 2 && now[1] < S.cut.y - S.cut.front * clamp(now[2] / 6, -1, 1) + .7 * noise(X * .8, Z * .8, S.seed)) break }
  // the same number of points on each guide, equal steps
  const sum = [0]; for (let i = 1; i < pts.length; i++) sum.push(sum[i - 1] + len(along(pts[i], pts[i - 1], -1))); const all = sum.at(-1), o = new Float32Array(3 * POINTS); for (let k = 0, i = 0; k < POINTS; k++) { const w = all * k / (POINTS - 1); while (i < pts.length - 2 && sum[i + 1] < w) i++; const t = pts.length < 2 ? 0 : clamp((w - sum[i]) / (sum[i + 1] - sum[i] || 1)); for (let j = 0; j < 3; j++) o[3 * k + j] = mix(pts[i][j], (pts[i + 1] ?? pts[i])[j], t) }
  return { p: o, long: all }
}

/** Points drawn on the skin with a chance that follows share(p in cm). */
function sampler(face, frame, share, rnd, pick = i => true) {
  const { rest, nor, n } = face, a = face.common.a, w = new Float32Array(n), fold = v => v < n ? v : a.dup[v - n]; for (let i = 0; i < n; i++) if (!a.part[i] && pick(i)) w[i] = share(...frame.cm([rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]))
  const tri = [], sum = []; let all = 0, area = 0; for (let t = 0; t < a.tri.length; t += 3) { const q = [fold(a.tri[t]), fold(a.tri[t + 1]), fold(a.tri[t + 2])], m = Math.max(w[q[0]], w[q[1]], w[q[2]]); if (m <= .003 || a.part[q[0]] || a.part[q[1]] || a.part[q[2]]) continue; const [A, B, C] = q.map(i => [rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]), s = len(cross(along(B, A, -1), along(C, A, -1))) / 2; area += s * (w[q[0]] + w[q[1]] + w[q[2]]) / 3; all += s; tri.push(q); sum.push(all) }
  return { w, area, next() { for (let go = 0; go < 200; go++) { const r = rnd() * all; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (sum[m] < r) lo = m + 1; else hi = m } const q = tri[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v } const b = [1 - u - v, u, v], mixed = f => [0, 1, 2].map(k => b[0] * f[3 * q[0] + k] + b[1] * f[3 * q[1] + k] + b[2] * f[3 * q[2] + k]), p = mixed(rest), sure = Math.min(w[q[0]], w[q[1]], w[q[2]]) > .985; if (rnd() < (sure ? 1 : share(...frame.cm(p)))) return { p, n: unit(mixed(nor)), q, b } } return null } }
}
const cellKey = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512
/** Points of a sampler with a least distance between them. */
function spaced(s, dist, tries, most) {
  const out = [], cell = new Map(), D = dist * dist; for (let i = 0; i < tries && out.length < most; i++) { const r = s.next(); if (!r) break; const [X, Y, Z] = r.p, a = Math.floor(X / dist), b = Math.floor(Y / dist), c = Math.floor(Z / dist); let ok = true
    for (let x = a - 1; x < a + 2 && ok; x++) for (let y = b - 1; y < b + 2 && ok; y++) for (let z = c - 1; z < c + 2 && ok; z++) { const l = cell.get(cellKey(x, y, z)); if (l) for (const o of l) if ((o[0] - X) ** 2 + (o[1] - Y) ** 2 + (o[2] - Z) ** 2 < D) { ok = false; break } }
    if (ok) { out.push(r); const k = cellKey(a, b, c), l = cell.get(k); l ? l.push(r.p) : cell.set(k, [r.p]) } } return out }

/** Build the hair of a person. face: Face of face.js in its rest pose. fields: { head, chest } as Field. most: strands of the nearest level. */
export function groom(who, face, fields, most = 22000) {
  const S = STYLES[who.name], rnd = random(S.seed), frame = frameOf(face.person), share = (x, y, z) => scalp(S, x, y, z), pickR = sampler(face, frame, share, rnd), { head, chest } = fields
  const seeds = spaced(pickR, S.long ? .0138 : .0125, 6000, 400), G = seeds.length, P = POINTS, rest = new Float32Array(3 * G * P), long = new Float32Array(G), zone = new Uint8Array(G)
  seeds.forEach((r, i) => { zone[i] = zoneOf(S, ...frame.cm(r.p)); const g = grow(S, frame, head, chest, r.p, r.n, zone[i], rnd); rest.set(g.p, 3 * P * i); long[i] = g.long })
  const roots = spaced(pickR, S.clump[0] / 1000, 14000, 4000), C = roots.length, clumps = new Float32Array(16 * C)
  roots.forEach((r, i) => { const z = zoneOf(S, ...frame.cm(r.p)), near = [[9, 0], [9, 0], [9, 0]]; for (let g = 0; g < G; g++) { const s = seeds[g], d = len(along(s.p, r.p, -1)) + (zone[g] === z ? 0 : zone[g] < 3 && z < 3 ? 1 : .012); if (d < near[2][0]) { near[2] = [d, g]; near.sort((a, b) => a[0] - b[0]) } }
    const w = near.map(([d]) => d > .9 ? 0 : 1 / (d * d + 2e-5)), sum = w[0] + w[1] + w[2] || 1; if (!w[0]) w[0] = sum
    // the side vector: at right angles to the whole path of the first guide, thus it never lies along the strand
    const o = 3 * P * near[0][1], A = k => [rest[o + 3 * k], rest[o + 3 * k + 1], rest[o + 3 * k + 2]], u = unit(along(A(P >> 2), A(0), -1)), v = unit(along(A(P - 1), A(P >> 2), -1)); let side = cross(u, v); if (len(side) < .15) side = along(cross(r.n, v), cross([0, 1, 0], v), .3); if (len(side) < .1) side = cross([.3, .2, 1], v); side = unit(side)
    clumps.set([...r.p, rnd(), near[0][1], near[1][1], near[2][1], mix(.86, 1.04, rnd()), w[0] / sum, w[1] / sum, w[2] / sum, rnd() < .5 ? -1 : 1, ...side, rnd()], 16 * i) })
  // strands: [root from the clump root (m) xyz, clump], then 8 bytes: r0, r1, r2, r3, window start, window size, grey, length
  const N = Math.round(most * S.count * clamp(pickR.area / .052, .25, 1.15)), a = new Float32Array(4 * N), b = new Uint8Array(8 * N), grid = new Map(), h = .009, key = cellKey; roots.forEach((r, i) => { const k = key(...r.p.map(v => Math.floor(v / h))); grid.has(k) ? grid.get(k).push(i) : grid.set(k, [i]) })
  let n = 0; for (let i = 0; i < N; i++) { const r = pickR.next(); if (!r) break; const c = r.p.map(v => Math.floor(v / h)); let best = 9, at = 0; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const l = grid.get(key(c[0] + x, c[1] + y, c[2] + z)); if (l) for (const j of l) { const q = roots[j].p, d = (q[0] - r.p[0]) ** 2 + (q[1] - r.p[1]) ** 2 + (q[2] - r.p[2]) ** 2; if (d < best) { best = d; at = j } } } if (best > .0004) continue
    a.set([...along(r.p, roots[at].p, -1), at], 4 * n); const win = S.window ?? 1, grey = rnd() < S.grey * mix(.75, 1.25, step(8, 0, Math.abs(frame.cm(r.p)[2] - 2))), short = 1 - .32 * rnd() ** 2.2 - (rnd() < .07 ? .4 * rnd() : 0), rag = rnd() < S.fly ? 1 : 0
    b.set([255 * rnd(), 255 * rnd(), 255 * rnd(), rag ? 200 + 55 * rnd() : 180 * rnd(), 255 * (1 - win) * rnd() ** .7, 255 * win, grey ? 200 + 55 * rnd() : 60 * rnd(), 255 * short], 8 * n); n++ }
  return { who, S, frame, centre: frame.m([0, 5, 0]), G, C, N: n, rest, long, zone, clumps, a: a.subarray(0, 4 * n), b: b.subarray(0, 8 * n), head, chest, share: pickR.w, area: pickR.area, roots: seeds }
}

/** Colour of a fibre: absorption for red, green, blue in one radius of the fibre (Chiang 2016, d'Eon 2011), and the colour of thick hair of that kind. */
export const absorb = ([eu, pheo]) => [.419 * eu + .187 * pheo, .697 * eu + .4 * pheo, 1.37 * eu + 1.05 * pheo]
export const albedo = (sigma, b = .3) => { const k = 5.969 - .215 * b + 2.532 * b ** 2 - 10.73 * b ** 3 + 5.574 * b ** 4 + .245 * b ** 5; return sigma.map(s => Math.exp(-Math.sqrt(s) * k)) }
export const GREY = [.045, .062, .10]

/** Movement of the guides: position based, fixed step, in the world of the body. */
export class Motion {
  constructor(g) { this.g = g; this.x = g.rest.slice(); this.old = g.rest.slice(); this.out = g.rest.slice(); this.owed = 0; this.time = 0; this.awake = 1; this.last = null; const { rest, head, chest, G } = g, P = POINTS; this.keep = new Float32Array(G * P); this.link = new Float32Array(G * P); for (let j = 1; j < G * P; j++) this.link[j] = Math.hypot(rest[3 * j] - rest[3 * j - 3], rest[3 * j + 1] - rest[3 * j - 2], rest[3 * j + 2] - rest[3 * j - 1]); for (let i = 0; i < G * P; i++) { const x = rest[3 * i], y = rest[3 * i + 1], z = rest[3 * i + 2]; this.keep[i] = .8 * Math.max(0, Math.min(head.at(x, y, z), chest ? chest.at(x, y, z) : 1, .03)) } }
  /** H, C: rest to world of head and chest (column order of Three.js, 16 numbers). wind: m/s in the world. calm: 0 to 1. Returns true when the picture changed. */
  step(dt, H, C, wind = [0, 0, 0], calm = 0) {
    const h = 1 / 60, W = Math.hypot(...wind) * (1 - calm), pose = [...H, ...C]; if (!this.last || pose.some((v, i) => Math.abs(v - this.last[i]) > 2e-5) || W > .02) this.awake = 1.2; if (!this.last) this.last = pose; if (this.awake <= 0) return false; this.awake -= dt
    this.owed = Math.min(this.owed + dt, 3 * h); if (this.owed < h * .5) return false; const from = this.last, n = Math.max(1, Math.round(this.owed / h)); for (let k = 1; k <= n; k++) { const t = k / n, m = pose.map((v, i) => mix(from[i], v, t)); this.tick(h, m.slice(0, 16), m.slice(16), wind, W, calm) } this.owed = 0; this.last = pose; this.pull(H); return true
  }
  tick(h, H, C, wind, W, calm) {
    const { g, x, old, keep, link } = this, { rest, G, S, long, head, chest } = g, P = POINTS, q = [0, 0, 0], T = (this.time += h), stiff = S.flow === 'out' ? .5 : S.long ? .035 : .22, damp = mix(.955, .8, calm), jump = Math.hypot(H[12] - (this.hx ?? H[12]), H[13] - (this.hy ?? H[13]), H[14] - (this.hz ?? H[14])) > .25; [this.hx, this.hy, this.hz] = [H[12], H[13], H[14]]
    // At rest and upright the groom already carries its weight. Only the change of gravity in the frame of the head moves it.
    const gx = 9.81 * H[4], gy = 9.81 * (H[5] - 1), gz = 9.81 * H[6]
    for (let i = 0; i < G; i++) { const soft = clamp(long[i] / .25), free = 1 - mix(stiff, .5, 1 - soft)
      for (let k = 0; k < P; k++) { const j = i * P + k, o = 3 * j, a = rest[o], b = rest[o + 1], c = rest[o + 2], X = H[0] * a + H[4] * b + H[8] * c + H[12], Y = H[1] * a + H[5] * b + H[9] * c + H[13], Z = H[2] * a + H[6] * b + H[10] * c + H[14]; if (k < 2 || jump) { x[o] = old[o] = X; x[o + 1] = old[o + 1] = Y; x[o + 2] = old[o + 2] = Z; continue }
        const t = k / (P - 1), vx = clamp((x[o] - old[o]) * damp, -.05, .05), vy = clamp((x[o + 1] - old[o + 1]) * damp, -.05, .05), vz = clamp((x[o + 2] - old[o + 2]) * damp, -.05, .05); old[o] = x[o]; old[o + 1] = x[o + 1]; old[o + 2] = x[o + 2]
        const gust = W ? (.55 + .45 * Math.sin(T * 2.3 + a * 9 + c * 7) + .35 * Math.sin(T * 5.9 + b * 21 + i * .7)) * t * 1.6 : 0; x[o] += vx + h * h * (gx + wind[0] * gust * (1 - calm)); x[o + 1] += vy + h * h * (gy + (wind[1] + .12 * W * Math.sin(T * 4.1 + i)) * gust * (1 - calm)); x[o + 2] += vz + h * h * (gz + wind[2] * gust * (1 - calm))
        // shape: towards the rest place of the head, and towards the rest bend from the point before
        const p = o - 3, e = free * soft, whole = (1 - e) * (1 - .55 * t) * .5 + .012; let dx = X - x[o], dy = Y - x[o + 1], dz = Z - x[o + 2]; x[o] += dx * whole; x[o + 1] += dy * whole; x[o + 2] += dz * whole
        const ra = a - rest[p], rb = b - rest[p + 1], rc = c - rest[p + 2], bend = .10 + .25 * (1 - soft); dx = x[p] + H[0] * ra + H[4] * rb + H[8] * rc - x[o]; dy = x[p + 1] + H[1] * ra + H[5] * rb + H[9] * rc - x[o + 1]; dz = x[p + 2] + H[2] * ra + H[6] * rb + H[10] * rc - x[o + 2]; x[o] += dx * bend; x[o + 1] += dy * bend; x[o + 2] += dz * bend
        // contact with the head, then with neck, shoulders and clothes, each in its own frame
        for (let b2 = 0; b2 < (chest ? 2 : 1); b2++) { const M = b2 ? C : H, f = b2 ? chest : head, ux = x[o] - M[12], uy = x[o + 1] - M[13], uz = x[o + 2] - M[14], d = f.at(M[0] * ux + M[1] * uy + M[2] * uz, M[4] * ux + M[5] * uy + M[6] * uz, M[8] * ux + M[9] * uy + M[10] * uz, q), miss = Math.min(keep[j], b2 ? .006 : 1) - d; if (miss > 0) { const s = Math.min(miss, .02); x[o] += s * (M[0] * q[0] + M[4] * q[1] + M[8] * q[2]); x[o + 1] += s * (M[1] * q[0] + M[5] * q[1] + M[9] * q[2]); x[o + 2] += s * (M[2] * q[0] + M[6] * q[1] + M[10] * q[2]) } }
        // the length stays (follow the leader, Müller and others 2012)
        dx = x[o] - x[p]; dy = x[o + 1] - x[p + 1]; dz = x[o + 2] - x[p + 2]; const l = Math.hypot(dx, dy, dz) || 1, s = link[j] / l; x[o] = x[p] + dx * s; x[o + 1] = x[p + 1] + dy * s; x[o + 2] = x[p + 2] + dz * s } }
  }
  /** The guides in the frame of the head, for the picture. */
  pull(H) { const { x, out } = this; for (let o = 0; o < x.length; o += 3) { const a = x[o] - H[12], b = x[o + 1] - H[13], c = x[o + 2] - H[14]; out[o] = H[0] * a + H[1] * b + H[2] * c; out[o + 1] = H[4] * a + H[5] * b + H[6] * c; out[o + 2] = H[8] * a + H[9] * b + H[10] * c } }
}

/** How much light reaches each place in and near the hair: a small volume in the frame of the head. Red: first light, green: second light, blue: sky, alpha: hair density. */
export class Volume {
  constructor(g, h = .012) {
    const lo = [9, 9, 9], hi = [-9, -9, -9], { rest, head } = g; for (let i = 0; i < rest.length; i++) { lo[i % 3] = Math.min(lo[i % 3], rest[i]); hi[i % 3] = Math.max(hi[i % 3], rest[i]) } for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k] - .02, head.lo[k]); hi[k] = Math.max(hi[k] + .02, head.lo[k] + head.h * (head.n[k] - 1)) }
    const n = this.n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h) + 1), N = n[0] * n[1] * n[2]; Object.assign(this, { g, h, lo, size: n.map(v => v * h), N, data: new Uint8Array(4 * N).fill(255), sigma: new Float32Array(N), solid: new Float32Array(N), tau: new Float32Array(N), sum: new Float32Array(N), dirs: [null, null], fresh: false })
    for (let k = 0, o = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++, o++) { const p = [lo[0] + i * h, lo[1] + j * h, lo[2] + k * h], out = p.some((v, a) => v < head.lo[a] - 1e-6 || v > head.lo[a] + head.h * (head.n[a] - 1)); this.solid[o] = out ? 0 : 420 * step(-.003, -.012, head.at(...p)) }
  }
  /** Hair length in each cell from the guides. real: hairs on the whole head, thick: diameter (m). */
  fill(guides, real = 95000, thick = 7e-5) {
    const { g, n, h, lo, sigma, solid, N } = this, P = POINTS, per = real * g.S.count * clamp(g.area / .052, .1, 1.2) / g.G * thick / h ** 3, raw = this.tau.fill(0), Y = n[0], Z = n[0] * n[1]
    for (let i = 0; i < g.G; i++) for (let k = 0; k < P - 1; k++) { const o = 3 * (i * P + k), l = g.long[i] / (P - 1) * per * .5; for (const t of [.25, .75]) { const a = clamp((mix(guides[o], guides[o + 3], t) - lo[0]) / h, 0, n[0] - 1.01), b = clamp((mix(guides[o + 1], guides[o + 4], t) - lo[1]) / h, 0, n[1] - 1.01), c = clamp((mix(guides[o + 2], guides[o + 5], t) - lo[2]) / h, 0, n[2] - 1.01), x = a | 0, y = b | 0, z = c | 0, u = a - x, v = b - y, w = c - z, q = x + Y * y + Z * z
      raw[q] += l * (1 - u) * (1 - v) * (1 - w); raw[q + 1] += l * u * (1 - v) * (1 - w); raw[q + Y] += l * (1 - u) * v * (1 - w); raw[q + Y + 1] += l * u * v * (1 - w); raw[q + Z] += l * (1 - u) * (1 - v) * w; raw[q + Z + 1] += l * u * (1 - v) * w; raw[q + Z + Y] += l * (1 - u) * v * w; raw[q + Z + Y + 1] += l * u * v * w } }
    for (let o = 0; o < N; o++) { const s = raw[o] * .4 + .1 * ((raw[o - 1] || 0) + (raw[o + 1] || 0) + (raw[o - Y] || 0) + (raw[o + Y] || 0) + (raw[o - Z] || 0) + (raw[o + Z] || 0)); sigma[o] = Math.min(600, s); this.data[4 * o + 3] = Math.min(255, s * .4) }
    this.fresh = false
  }
  /** Depth (hairs in the way) towards one light, one slice after the other. */
  sweep(d) {
    const { n, h, sigma, solid, tau } = this, a = Math.abs(d[0]) > Math.abs(d[1]) ? Math.abs(d[0]) > Math.abs(d[2]) ? 0 : 2 : Math.abs(d[1]) > Math.abs(d[2]) ? 1 : 2, b = (a + 1) % 3, c = (a + 2) % 3, st = [1, n[0], n[0] * n[1]], up = d[a] > 0 ? 1 : -1, db = d[b] / Math.abs(d[a]), dc = d[c] / Math.abs(d[a]), l = h / Math.abs(d[a])
    for (let i = up > 0 ? n[a] - 1 : 0; i >= 0 && i < n[a]; i -= up) { const pi = i + up, open = pi < 0 || pi >= n[a]; for (let k = 0; k < n[c]; k++) for (let j = 0; j < n[b]; j++) { const o = i * st[a] + j * st[b] + k * st[c]; if (open) { tau[o] = 0; continue } const y = j + db, z = k + dc; if (y < 0 || z < 0 || y > n[b] - 1 || z > n[c] - 1) { tau[o] = 0; continue } const y0 = Math.min(y | 0, n[b] - 2), z0 = Math.min(z | 0, n[c] - 2), u = y - y0, v = z - z0, q = pi * st[a] + y0 * st[b] + z0 * st[c], f = m => tau[m] + (sigma[m] + solid[m]) * l; tau[o] = (f(q) * (1 - u) + f(q + st[b]) * u) * (1 - v) + (f(q + st[c]) * (1 - u) + f(q + st[b] + st[c]) * u) * v } } return tau
  }
  /** lights: directions to the lights in the frame of the head. Returns true when the data changed. */
  light(lights) {
    const same = (a, b) => a && b && dot(a, b) > .9995; let changed = false; if (!this.fresh) { this.sum.fill(0); const sky = [[0, 1, .1], [.7, .6, .1], [-.7, .6, .1], [.1, .55, .8], [.1, .55, -.8], [.9, -.3, .1], [0, -.35, .9], [0, -.35, -.9]], w = [.24, .15, .13, .13, .13, .10, .06, .06]; sky.forEach((d, i) => { const t = this.sweep(unit(d)); for (let o = 0; o < this.N; o++) this.sum[o] += w[i] * Math.exp(-.1 * t[o]) }); for (let o = 0; o < this.N; o++) this.data[4 * o + 2] = 255 * this.sum[o]; changed = true }
    for (const i of [0, 1]) if (lights[i] && (!this.fresh || !same(this.dirs[i], lights[i]))) { const t = this.sweep(lights[i]); for (let o = 0; o < this.N; o++) this.data[4 * o + i] = 255 * Math.exp(-.1 * t[o]); this.dirs[i] = [...lights[i]]; changed = true } this.fresh = true; return changed
  }
}
