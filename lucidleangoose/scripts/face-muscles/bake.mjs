// Muscles of the face and jaw of Ana as thin closed bodies between her skin and her skull: writes public/characters/ana-face-muscles.bin.
//   node scripts/face-muscles/bake.mjs [folder for pictures]      (about a minute)
// Forms: forms.mjs, our own; no mesh of an atlas. Each point hangs on a place of the skin (three corners of the face mesh) and on skull or jaw bone; src/engine/ana/face-muscles.js moves it.
// Run it again after a change of her face, her skull or a form, then check.mjs. Record: docs/face-muscles-20261229.md.
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { a, bodies, eye, face, hard, near, outer, place, root, Surface, tooth } from './head.mjs'
import { CARTILAGE, HYOID, FORMS } from './forms.mjs'
const { hypot, max, min, abs, floor, round, sqrt, sin, cos, PI } = Math, XYZ = [0, 1, 2], MM = 0.001
const clamp = (v, lo = 0, hi = 1) => min(hi, max(lo, v)), soft = (e, f, x) => { const t = clamp((x - e) / (f - e || 1e-9)); return t * t * (3 - 2 * t) }, mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t), unit = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l) }, dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
const middle = (face.eyes[0].at[2] + face.eyes[1].at[2]) / 2, P = face.pos.slice(0, 3 * face.n), W = face.W, skin = new Surface(P, outer)
// ---------- normals of the skin without its small folds
{
  const N = skin.N, next = new Map(), add = (i, j) => (next.has(i) ? next.get(i).add(j) : next.set(i, new Set([j]))); for (let t = 0; t < outer.length; t += 3) for (const k of XYZ) { add(outer[t + k], outer[t + ((k + 1) % 3)]); add(outer[t + ((k + 1) % 3)], outer[t + k]) }
  for (let r = 0; r < 10; r++) { const M = N.slice(); for (const [i, s] of next) { const q = XYZ.map((k) => { let v = N[3 * i + k]; for (const j of s) v += N[3 * j + k]; return v }), u = unit(q); for (const k of XYZ) M[3 * i + k] = u[k] } N.set(M) }
}
const ofEar = (t) => { const x = (P[3 * outer[t] + 2] - middle), y = P[3 * outer[t] + 1] - face.eyes[0].at[1], z = P[3 * outer[t]] - face.eyes[0].at[0]; return abs(x) > 0.0745 && y < 0.02 && y > -0.075 && z < -0.055 && z > -0.13 }
const jawOf = (t) => (W[outer[t]] + W[outer[t + 1]] + W[outer[t + 2]]) / 3
/** The skin in front of [x, y] cm: the first hit from the front. */
const cells = new Map(), inverse = (p) => { const O = place([0, 0, 0]), ax = XYZ.map((r) => XYZ.map((k) => place(XYZ.map((q) => +(q === r)))[k] - O[k])), d = p.map((v, k) => v - O[k]); return ax.map((v) => dot(d, v) / dot(v, v)) }; { for (let t = 0; t < outer.length; t += 3) { const q = XYZ.map((k) => inverse([P[3 * outer[t + k]], P[3 * outer[t + k] + 1], P[3 * outer[t + k] + 2]])); for (let x = floor(4 * min(...q.map((v) => v[0]))); x <= 4 * max(...q.map((v) => v[0])); x++) for (let y = floor(4 * min(...q.map((v) => v[1]))); y <= 4 * max(...q.map((v) => v[1])); y++) { const k = x + 1000 * y; cells.has(k) ? cells.get(k).push(q) : cells.set(k, [q]) } } }
function front(x, y) { let z = -99; for (const [A, B, C] of cells.get(floor(4 * x) + 1000 * floor(4 * y)) ?? []) { const D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]), b = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / D, c = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / D; if (b >= -1e-6 && c >= -1e-6 && b + c <= 1 + 1e-6) z = max(z, A[2] + b * (B[2] - A[2]) + c * (C[2] - A[2])) } if (z < -90) throw Error('no skin in front of ' + x + ' ' + y); return z }
/** The place of the skin in front of a place. */
const ahead = (p) => { const c = inverse(p); return place([c[0], c[1], front(c[0], c[1])]) }
const at = (p, s) => { const x = s ? -p[0] : p[0]; return place([x, p[1], p[2] ?? front(x, p[1])]) }
// ---------- lines between the control points (Catmull-Rom)
const curve = (c, t) => { const n = c.length - 1; if (n < 1) return c[0]; const i = min(n - 1, floor(t * n)), f = t * n - i, p = (k) => (k < 0 ? c[0].map((v, q) => 2 * v - c[1][q]) : k > n ? c[n].map((v, q) => 2 * v - c[n - 1][q]) : c[k]), [A, B, C, D] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return B.map((v, q) => 0.5 * (2 * v + (C[q] - A[q]) * f + (2 * A[q] - 5 * v + 4 * C[q] - D[q]) * f * f + (3 * v - A[q] - 3 * C[q] + D[q]) * f * f * f)) }
// ---------- how much soft tissue lies under a place of the skin
function room(s, n, most = 0.016) { let z = 0.0004; while (z < most) { const p = s.map((v, k) => v - n[k] * z), d = min(hard(p).d, eye(p) - 0.0003); if (d < 0.0001) return z; if (z > 0.001 && z < 0.012 && skin.nearest(p, 0.004)?.d > 0) return z - 0.0004; z += max(0.00025, d * 0.8) } return most }
/** One grid of points: { nu, nv, C, N, h, ... } from a form. */
function sheet(id, form, s) {
  let point, nu, nv, closed = false, keep = (t) => !ofEar(t)
  if (form.ring === 'eye') { // round the opening of the lids: from the inner corner over the upper lid
    const e = face.eyes[s], U = [...a.lashU].map((i) => (s ? a.mirror[i] : i)), L = [...a.lashL].map((i) => (s ? a.mirror[i] : i)), of = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]], O = place([0, 0, 0]), c = at([3.3, 3.55, 10], s), sx = s ? 1 : -1 // z of the figure: her right
    const ring = (list, up) => list.map(of).map((p) => ({ p, t: Math.atan2(p[1] - e.at[1] + 0.0005 * (up ? 1 : -1), (p[2] - e.at[2]) * sx * -1) })), all = [...ring(U, 1), ...ring(L, 0)] // angle 0: away from the nose
    all.sort((p, q) => p.t - q.t)
    const edge = (t) => { let x = 0, w = 0, m = [0, 0, 0]; for (const { p, t: q } of all) { const d = abs(Math.atan2(sin(t - q), cos(t - q))), k = Math.exp(-((d / 0.13) ** 2)) + 1e-9; w += k; p.forEach((v, i) => (m[i] += k * v)) } return m.map((v) => v / w) }
    closed = true; nu = 56; nv = id === 'oculiLid' ? 7 : 11
    point = (u, v) => { const t = PI + 2 * PI * -u, m = edge(t), r = form.from + (form.to - form.from) * v, rx = cos(t) > 0 ? 0.0225 : 0.0345 /* to the nose, to the temple */, ry = sin(t) > 0 ? 0.0265 : 0.0275, o = [m[0], e.at[1] - 0.001 + ry * sin(t), e.at[2] - sx * rx * cos(t)]; const q = mix(m, o, r); return mix(q, ahead(q), soft(0.05, 0.3, r)) }
    keep = (t) => true
  } else if (form.ring === 'mouth') { // half a ring: from the middle of the upper lip round the corner to the middle of the lower lip
    const up = [...a.lipU], low = [...a.lipL], of = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]], sgn = s ? 1 : -1, half = (list) => list.map(of).filter((p) => (p[2] - middle) * sgn > -0.0005).sort((p, q) => abs(p[2] - middle) - abs(q[2] - middle)), A = half(up), B = half(low), corner = A.at(-1), wide = abs(corner[2] - middle)
    const along = (list, w) => { let i = 1; while (i < list.length - 1 && abs(list[i][2] - middle) < w) i++; const p = list[i - 1], q = list[i], f = clamp((w - abs(p[2] - middle)) / (abs(q[2] - middle) - abs(p[2] - middle) || 1)); return mix(p, q, f) }
    nu = 36; nv = 9; const line = corner[1]
    point = (u, v) => { const t = PI * u, r = form.from + (form.to - form.from) * v, w = wide * sin(t), inner = u < 0.5 ? along(A, w) : along(B, w), y = cos(t), o = [inner[0], line + (y > 0 ? 0.0225 : 0.0165) * Math.sign(y) * abs(y) ** 0.8, middle + sgn * (wide + 0.0075) * sin(t) ** 0.85], g = mix(inner, o, r); g[1] += 0.0014 * (1 - r) * Math.sign(y) * min(1, 3 * abs(y)); return r > 0.3 ? mix(g, ahead(g), soft(0.3, 0.6, r)) : g }
    keep = (t, u) => (u < 0.47 ? jawOf(t) < 0.5 : u > 0.53 ? jawOf(t) >= 0.35 : true)
  } else {
    const lines = form.lines.map((l) => l.map((p) => at(p, s))), wide = max(...[0, 0.5, 1].map((u) => { let d = 0; for (let k = 0; k < 8; k++) { const q = [k, k + 1].map((i) => curve(lines.map((l) => curve(l, u)), i / 8)); d += hypot(...XYZ.map((r) => q[0][r] - q[1][r])) } return d })), long = max(...lines.map((l) => { let d = 0; for (let k = 0; k < 8; k++) { const q = [k, k + 1].map((i) => curve(l, i / 8)); d += hypot(...XYZ.map((r) => q[0][r] - q[1][r])) } return d }))
    nu = clamp(round(long / 0.0033) + 1, 9, 30); nv = clamp(round(wide / 0.0024) + 1, 7, 29); point = (u, v) => curve(lines.map((l) => curve(l, u)), v)
  }
  const G = [], id2 = (i, j) => i + nu * j
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = closed ? i / nu : i / (nu - 1), v = j / (nv - 1), q = point(u, v), g = { u, v, q }
    const S = (g.S = skin.nearest(q, 0.045, (t) => keep(t, u))); if (!S) throw Error(id + ': no skin near ' + q)
    if (form.ray) { // on the bone, from the side
      const w = unit(XYZ.map((k) => (k === 2 ? form.ray[0] * (s ? 1 : -1) : k === 1 ? form.ray[1] : form.ray[2]))); let z = 0, d; const from = q.map((x, k) => x - w[k] * 0.004); while (z < 0.022 && (d = hard(from.map((x, k) => x + w[k] * z)).d) > 0.0001) z += max(0.0002, d * 0.8)
      g.n = w.map((x) => -x); g.bone = from.map((x, k) => x + w[k] * min(z, form.reach ?? 0.018)); g.hit = z < 0.022
    } else g.n = S.n
    G.push(g)
  }
  const ends = (g) => 1 // width of the profile along the muscle
  const profile = (g) => { const e = 1 - abs(2 * g.v - 1) ** 2.6, t = closed ? 1 : 0.35 + 0.65 * soft(0, 0.22, g.u) * soft(0, 0.18, 1 - g.u); return max(0.12, sqrt(max(0, e)) * t) }
  const ringProfile = (g) => max(0.12, sqrt(max(0, 1 - abs(2 * g.v - 1) ** 3)))
  for (const g of G) g.h = form.half * MM * (form.ring ? ringProfile(g) : profile(g)) * ends(g)
  // depth of the middle under the skin
  if (form.ray) {
    let D = G.map((g) => { g.C = g.bone.map((v, k) => v + g.n[k] * (form.off * MM + g.h)); return g.C })
    const blur = (v, n = 6) => { for (let r = 0; r < n; r++) v = v.map((c, at) => { const i = at % nu, j = floor(at / nu), l = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].filter(([x, y]) => x >= 0 && x < nu && y >= 0 && y < nv).map(([x, y]) => v[id2(x, y)]); return mix(c, XYZ.map((k) => l.reduce((q, p) => q + p[k], 0) / l.length), i === 0 || i === nu - 1 ? 0.15 : 0.55) }); return v }
    D = blur(D); G.forEach((g, i) => (g.C = D[i]))
    for (const g of G) { g.S = skin.nearest(g.C, 0.045, (t) => !ofEar(t)); g.n = unit(mix(g.n, g.S.n, 0.5)) }
    for (let r = 0; r < 4; r++) { for (const g of G) for (let k = 0; k < 6; k++) { const d = hard(g.C.map((v, q) => v - g.n[q] * g.h)).d; if (d < 0.0002) g.C = g.C.map((v, q) => v + g.n[q] * (0.0003 - d)) } if (r < 3) blur(G.map((g) => g.C), 1).forEach((c, i) => (G[i].C = c)) }
  } else if (form.free) {
    for (const g of G) g.C = g.q
    if (id === 'openers' || id === 'hyoid') for (let r = 0; r < 6; r++) for (const g of G) { const S = skin.nearest(g.C, 0.045), d = -S.d - g.h - 0.0015; if (d < 0) g.C = g.C.map((v, k) => v + S.n[k] * d) }
    for (let r = 0; r < 12; r++) for (const g of G) for (const [f, least] of [[(p) => hard(p).d, g.h * 0.75], [(p) => eye(p), g.h + 0.0004]]) { const d = f(g.C); if (d < least) { const e = 0.0008, w = unit(XYZ.map((k) => f(g.C.map((v, q) => v + (q === k ? e : 0))) - f(g.C.map((v, q) => v - (q === k ? e : 0))))); g.C = g.C.map((v, k) => v + w[k] * (least - d) * 0.6) } }
  } else {
    for (const g of G) { g.T = room(g.S.p, g.n); g.stand = g.T }
    let T = G.map((g) => g.T); for (let r = 0; r < 3; r++) T = T.map((t, q) => { const i = q % nu, j = floor(q / nu), l = [[closed ? (i + nu - 1) % nu : i - 1, j], [closed ? (i + 1) % nu : i + 1, j], [i, j - 1], [i, j + 1]].filter(([x, y]) => x >= 0 && x < nu && y >= 0 && y < nv).map(([x, y]) => T[id2(x, y)]); return min(G[q].T, 0.5 * t + (0.5 * l.reduce((x, y) => x + y, 0)) / l.length) })
    const least = id === 'oculiLid' ? 0.35 * MM : 0.7 * MM
    G.forEach((g, q) => {
      const t = T[q], bone = t - 0.15 * MM - g.h, over = form.over === 'bone' ? bone : (form.over + (form.sink ?? 0) * g.u) * MM, away = form.ring ? 1 : soft(0, form.rise || 1e-6, g.u); let d = bone + (min(over, bone) - bone) * (form.over === 'bone' ? 0 : away)
      if (form.fall) d += (min(form.end * MM, bone) - d) * soft(1 - form.fall, 1, g.u)
      if (2 * g.h > t - least - 0.15 * MM) g.h = max(0.12 * MM, (t - least - 0.15 * MM) / 2)
      g.D = max(least + g.h, min(d, t - 0.15 * MM - g.h))
    })
    for (let r = 0; r < 3; r++) { const D = G.map((g) => g.D); G.forEach((g, q) => { const i = q % nu, j = floor(q / nu), l = [[closed ? (i + nu - 1) % nu : i - 1, j], [closed ? (i + 1) % nu : i + 1, j], [i, j - 1], [i, j + 1]].filter(([x, y]) => x >= 0 && x < nu && y >= 0 && y < nv).map(([x, y]) => D[id2(x, y)]); g.D = max(least + g.h, min(0.5 * D[q] + (0.5 * l.reduce((x, y) => x + y, 0)) / l.length, T[q] - 0.15 * MM - g.h)) }) }
    for (const g of G) g.C = g.S.p.map((v, k) => v - g.n[k] * g.D)
  }
  // jaw bone or skull, and how much of the movement of the skin a point takes
  for (const g of G) {
    const b = hard(g.C), m = min(b.m, 0.004), c = min(b.c, 0.004), wa = XYZ.reduce((q, k) => q + g.S.w[k] * W[outer[g.S.t + k]], 0), D = abs(g.S.d ?? hypot(...XYZ.map((k) => g.C[k] - g.S.p[k])))
    let w = soft(-0.003, 0.003, c - m); const loose = soft(0.001, 0.004, min(c, m, b.t)); if (b.t < min(c, m)) w = b.jaw
    const under = g.T ?? D + 0.004, f = form.ray || form.free ? 0 : clamp(1 - soft(0.12, 0.92, g.D / under) * (1 - loose))
    g.f = f; g.w = form.still ?? (form.jaw ? (form.jaw === 'end' ? soft(id === 'temporalis' ? 0.6 : 0.02, 0.98, g.u) : 1 - 0.9 * soft(0, 1, g.u) /* the tongue bone goes down a little with the jaw */) : w * (1 - f) + wa * f)
    if (id === 'levatorPalpebrae') { g.f = soft(0.62, 1, g.u) * 0.9; g.w = 0 }
    const depth = form.free ? 0.02 : form.ray ? -skin.nearest(g.C, 0.045, (t) => !ofEar(t)).d : g.D
    g.grow = max(0, min(form.grow * g.h, depth - g.h - (id === 'oculiLid' ? 0.3 : 0.6) * MM)) // no more than there is room under the skin
  }
  return { id, side: s, nu, nv, closed, G, ends: form.ends ?? [0, 0], jaw: !!form.jaw, ragged: form.ragged ?? [0, 0], tone: form.tone ?? 1 }
}
const wanted = process.env.ONLY?.split(','), sheets = []
for (const s of [0, 1]) for (const [id, form] of [...Object.entries(FORMS), ['cartilage', CARTILAGE], ['hyoid', HYOID]]) if (!wanted || wanted.includes(id)) sheets.push(sheet(id, form, s))
export { sheets, skin }
// ---------- a point of the file: place, share of the skin, share of the jaw bone, three corners of the skin with their shares, growth. Two sides for each point of a grid: outer, then inner.
export function points(sh) {
  const out = []; for (const side of [1, -1]) for (const g of sh.G) {
    const p = g.C.map((v, k) => v + side * g.n[k] * g.h), t = g.S.t
    out.push({ p, f: g.f, w: g.w, ids: XYZ.map((k) => outer[t + k]), s: g.S.w, grow: g.n.map((v) => v * (side > 0 ? g.grow : 0)), g })
  } return out
}
export function triangles(sh, from = 0) {
  const { nu, nv, closed } = sh, T = [], n = nu * nv, last = closed ? nu : nu - 1
  for (const side of [0, 1]) for (let j = 0; j < nv - 1; j++) for (let i = 0; i < last; i++) { const A = i + nu * j, B = ((i + 1) % nu) + nu * j, C = A + nu, D = B + nu; for (const t of side ? [A, B, C, B, D, C] : [A, C, B, B, C, D]) T.push(from + side * n + t) }
  return T
}
if (process.argv[1]?.endsWith('bake.mjs')) {
  const list = [], P16 = [], F = [], I = [], S = [], R = []; let count = 0, tri = 0
  for (const sh of sheets) { const p = points(sh); list.push({ id: sh.id, side: sh.side, nu: sh.nu, nv: sh.nv, closed: +sh.closed, first: count, ends: sh.ends, jaw: +sh.jaw, ragged: sh.ragged, tone: sh.tone }); count += p.length; tri += triangles(sh).length / 3
    for (const q of p) { for (const k of XYZ) P16.push(round((q.p[k] - (k === 1 ? 1.6 : 0)) / 1e-5)); F.push(round(255 * q.f), round(255 * clamp(q.w))); I.push(...q.ids); S.push(round(65535 * clamp(q.s[0])), round(65535 * clamp(q.s[1]))); for (const k of XYZ) R.push(round(q.grow[k] / 1e-5)) } }
  const arrays = { p: Int16Array.from(P16), i: Uint16Array.from(I), s: Uint16Array.from(S), g: Int16Array.from(R), f: Uint8Array.from(F) }, head = { note: 'Muscles of the face and jaw of Ana. Our own forms (scripts/face-muscles/forms.mjs), fitted between her skin and her skull. unit m: 0.00001; y from 1.6.', points: count, muscles: list, arrays: {} }; let size = 0; const blobs = []
  for (const [k, v] of Object.entries(arrays)) { const b = Buffer.from(v.buffer, v.byteOffset, v.byteLength); head.arrays[k] = [size, v.length, v.constructor.name]; const pad = (8 - (b.length % 8)) % 8; blobs.push(b, Buffer.alloc(pad)); size += b.length + pad }
  let text = JSON.stringify(head); while ((8 + text.length) % 8) text += ' '; const top = Buffer.alloc(8); top.write('LGFM', 0); top.writeUInt32LE(text.length, 4); const packed = gzipSync(Buffer.concat([top, Buffer.from(text), ...blobs]), { level: 9 })
  writeFileSync(new URL('public/characters/ana-face-muscles.bin', root), packed); console.log(list.length, 'bodies,', count, 'points,', tri, 'triangles,', packed.length, 'bytes')
}
