// Hair as single strands: the groom (scalp map, guides, clumps, strands), the movement of the guides, the light volume, and the shader text for WebGL2 and
// WebGPU. No Three.js here. Meshes for Three.js: hair-view.js. Interface, sources, costs and choices: docs/people-body/hair.md.
import { STYLES, FACE_HAIR } from './hair-styles.js?v=26'
export { STYLES, FACE_HAIR }
export const POINTS = 17, FULL = 22000 // points on a guide; strands on a head at the nearest level
/** Levels: most strands as a share, segments. The ribbons become wider when they are fewer, thus the covered area stays the same. */
export const LEVELS = { near: [1, 16], middle: [.4, 8], far: [.1, 4], phone: [.75, 12] }
export const WIDTH = .00009, WIDE = 3, LEAST = .75 // width of a ribbon at the full number of strands, in hairs; least width in pixels
export const levelOf = (g, name, most) => { const [share, seg] = LEVELS[name]; return { share, seg: g.S.window ? Math.max(6, seg) : seg, wide: WIDE * FULL / most / share } }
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
    if (g) { const gx = ((q - p) * (1 - s) + (t - r) * s) * (1 - w) + ((Q - P) * (1 - s) + (T - R) * s) * w, gy = (x1 - x0) * (1 - w) + (x3 - x2) * w, gz = y1 - y0, l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; g[0] = gx / l; g[1] = gy / l; g[2] = gz / l }
    return (y0 + (y1 - y0) * w) / 4000 }
}

// Where hair grows. All in cm on the mean head.
const LINE_Y = [-6, -4, -2, 0, 1.6, 2.2, 3.4, 5.2, 6.6, 7.8, 8.8, 9.6, 10.6], LINE_Z = [-4, -2.8, -2.6, -2.6, 3.5, 4.2, 4.5, 5, 6.2, 7, 8.2, 9.4, 11.5]
export const WHORL = [.9, 13, -4.6]
/** Share of hairs at a place on the scalp, 0 to 1. close: cm by which the line goes nearer to the ear, behind and above it. */
export function scalp(style, X, Y, Z, far, close = 0) {
  const { line } = style, by = close && close * step(-5.4, -2.5, Y) * step(3.6, 1.8, Y), x = Math.abs(X), front = step(0, 4, Z), seed = style.seed
  const raise = (line.lift ?? 0) * front * step(6, 9, Y), wob = .22 * noise(X * .9 + seed, Y * .9, Z * .9) + .12 * noise(X * 2.3, Y * 2.3 + seed, Z * 2.3) + .10 * noise(seed, X * .35, Y * .3)
  const corner = (line.temple ?? 0) * Math.exp(-(((x - 5.2) / 2) ** 2)) * step(5.5, 8, Y) * front, peak = (line.peak ?? .25) * Math.exp(-((X / 1.3) ** 2)) * front
  let d = table(Y, LINE_Y, LINE_Z) + by - Z - 1.3 * raise - 1.5 * corner + peak + wob
  // round the ear: an oval, 6 mm above its root
  const ear = Math.hypot((Y - 1.4) / 4.4, (Z - .1) / 2.7) - 1; if (x > 5.5 && (far || !line.ear)) d = Math.min(d, ear * 3.2)
  if (Z > -2 && Y < 3.2) d = Math.min(d, Y - 1.9 + wob) // side burn
  d = Math.min(d, (Y + 5.4 - .7 * Math.exp(-((x / 2.2) ** 2)) + .14 * x + 1.6 * wob) * .42) // nape
  if (far) return d
  let k = step(-.4 * (line.soft ?? .5), line.soft ?? .5, d) * step(9.6, 8.2, Z + (line.lift ?? 0) * 0 - 2 * step(8.6, 9.6, Y))
  // round the ear: hair comes near the ear, thinner and shorter over about 1 cm
  if (line.ear && x > 5.5) k *= step(-.1, line.ear, (Math.hypot((Y - 1.5) / (3.75 - (Y > 1.5 ? close : 0)), (Z - .1) / (2.2 - (Z < .1 ? close : 0))) - 1) * 2.9 + 1.6 * wob + .35 * noise(X * 3.1, Y * 3.1, Z * 3.1 + seed))
  if (line.crown) { const r = Math.hypot(X - WHORL[0], Y - WHORL[1], Z - WHORL[2]); k *= 1 - line.crown[1] * (1 - step(line.crown[0] * .45, line.crown[0] * 1.3, r + 1.2 * wob)) }
  if (line.bald) k *= 1 - line.bald[1] * step(line.bald[0] - 2.4, line.bald[0] + .6, Y + .22 * Z * step(-6, 6, Z) + 1.4 * wob)
  return k * (style.thin ? mix(style.thin, 1, step(11, 6, Y)) : 1)
}

/** The frame of the mean head for a person: to cm and back. */
export const frameOf = person => { const s = person.size, m = person.move; return { s, cm: p => [-(p[2] - m[2]) / s, (p[1] - m[1]) / s, (p[0] - m[0]) / s], m: q => [m[0] + s * q[2], m[1] + s * q[1], m[2] - s * q[0]], dir: q => [q[2], q[1], -q[0]], back: d => [-d[2], d[1], d[0]] } }

/** Direction in which the hair is combed at a place (unit, along the skin). n: direction out of the skin. */
function comb(S, zone, q, n) {
  const [X, Y, Z] = q, down = [0, -1, 0]; let c
  if (S.flow === 'out') return unit(along(n, [0, .75, -.15], step(2, 8, Z)))
  if (zone === 2) return flat([S.fringe.sweep + (S.fringe.fan ?? 0) * X, -.5, 1], n)
  const w = [X - WHORL[0], Y - WHORL[1], Z - WHORL[2]], r = len(w), radial = flat(w, n), spin = cross(n, radial), twist = 1.1 * Math.exp(-r / 3.2), whorl = unit([0, 1, 2].map(k => radial[k] * Math.cos(twist) + spin[k] * Math.sin(twist)))
  if (S.flow === 'part') { const s = zone >= 3 ? clamp(X / 3, -1, 1) : zone ? 1 : -1, behind = step(-1, -6, Z), high = step(6, 12, Y); c = flat([s * mix(1, .06, behind), -.55, mix(-.42, -.1, behind) * high], n); return unit(along(c, whorl, .6 * behind * high)) }
  const side = step(5, 7.6, Math.abs(X)); if (S.flow === 'swept') { const s = -Math.sign(S.part), front = step(-6, -2, Z), over = S.order ? 1 - step(-2.5, 3, X * -s - Math.abs(S.part)) : zone ? 0 : 1, high = step(6, 9, Y); c = unit(along(whorl, flat([s * mix(-1, 1, over), mix(-.8, .1, over), mix(-.5, -.12, over)], n), 3 * front * high * (S.order ?? 1))); return unit(along(c, flat([0, -1, -.55], n), 1.6 * side * (over ? 1 - high * step(4, 0, X * s) : 1))) }
  return unit(along(along(whorl, flat([0, -.2, 1], n), (S.forward ?? 0) * step(9, 12.5, Y) * step(-5, 0, Z)), flat([0, -1, -.35], n), 1.4 * side))
}
/** Side of an ear that shows, if this place is on it. tuck: -1 right, 1 left, 2 both. */
const earSide = (S, X) => S.tuck === 2 ? Math.sign(X) : S.tuck && X * S.tuck > 0 ? S.tuck : 0
const byEar = (S, X, Y, Z) => earSide(S, X) && Y < 5.4 && Z > -2.6 // the short hair round an ear that shows: zone 4, never mixed with long hair
/** A narrow parting (style key `parted`): its line on the head and half the width of the bare skin, in cm. The skin draws the same line: PART_WGSL. */
const LINE = [[.17, .55, 1.3], [.10, 1.6, .4], [.035, 3.9, 2.1]], HALF = [.042, [.014, 2.7, 1], [.010, 6.1, 0]], OPEN = [-1.2, 5]
export const partAt = (S, Z) => LINE.reduce((x, [a, f, p]) => x + a * Math.sin(f * Z + p), S.part), partHalf = Z => (HALF[0] + HALF[1][0] * Math.sin(HALF[1][1] * Z + HALF[1][2]) + HALF[2][0] * Math.sin(HALF[2][1] * Z + HALF[2][2])) * step(...OPEN, Z)
const wave = ([a, f, p]) => `${a.toFixed(4)}*sin(${f.toFixed(3)}*z+${p.toFixed(3)})`
/** x: the line at z, from the number `part` of the style; y: half its width. */
export const PART_WGSL = `fn partLine(z:f32)->vec2f{ return vec2f(${LINE.map(wave).join('+')},(${HALF[0].toFixed(4)}+${HALF.slice(1).map(wave).join('+')})*smoothstep(${OPEN[0].toFixed(2)},${OPEN[1].toFixed(2)},z)); }`
const zoneOf = (S, X, Y, Z) => byEar(S, X, Y, Z) ? 4 : S.fringe && Z > S.fringe.deep + .24 * Math.abs(X) + 1.1 * noise(X * .9, Z * .7, S.seed) && Math.abs(X - .4) < S.fringe.half && Y > 7.6 ? 2 : S.flow === 'part' ? Z < -5.2 || Y < 7 && Z < -1 ? 3 : +(X > (S.parted ? partAt(S, Z) : S.part + .25 * Math.sin(Z * .7 + S.seed) + .7 * noise(X * 1.7, Z * 1.7, S.seed))) : S.flow === 'swept' && !S.order && Y > 6 && Z > -3.5 ? +(X * Math.sign(S.part) > Math.abs(S.part) + .2 * Math.sin(Z * .8 + S.seed) + .7 * noise(X * 1.7, Z * 1.7, S.seed)) : S.flow === 'swept' ? 3 : 0
function lengthAt(S, X, Y, Z) { const top = step(6.5, 10.5, Y), back = step(1, -4, Z); let l = mix(mix(S.side, S.back, back), S.top, top); if (S.fade) { const k = step(S.fade[0] - 5, S.fade[1], Y); l = mix(.22, l, .12 + .88 * k) } return l }

function grow(S, frame, head, chest, root, n, zone, rnd) {
  const q = frame.cm(root), [X, Y, Z] = q, nc = frame.back(n), s = frame.s, crown = (S.crown ?? 0) * step(8, 11.5, Y) * step(4.5, 1, Z), /* more volume at the crown, not at the forehead */ g = [0, 0, 0], ds = .25, pts = [root], rank = clamp((Y + 4) / 18), out = (S.thick * mix(.22, 1, rank) * mix(.75, 1.15, rnd())) * (zone === 2 ? S.fringe.thick ?? .55 : 1) * (1 + crown)
  let L = lengthAt(S, X, Y, Z) * mix(.94, 1.04, rnd()); if (zone === 2) L = 12
  if (S.form) { const { at, r } = S.form; let a = 0; const way = comb(S, 0, q, nc); for (let k = 0; k < 16; k++) { const p = along(q, way, a), e = Math.hypot((p[0] - at[0]) / r[0], (p[1] - at[1]) / r[1], (p[2] - at[2]) / r[2]); a += (1 - e) * r[0] * .6; if (a < 0) a = 0 } L = Math.max(.5, a) * mix(.93, 1.05, rnd()) * (1 + .05 * noise(X * .5, Y * .5, Z * .5 + S.seed)) }
  let d = unit(along(comb(S, zone, q, nc), nc, S.flow === 'out' ? 0 : S.lift * 1.6 * (1 + crown))), p = root; { const m = S.mess ?? .12; d = unit(along(d, [rnd() - .5, rnd() - .5, rnd() - .5], 2 * m)) } const jx = .10 * noise(X, Y, Z + S.seed), jy = .10 * noise(X + 9, Y, Z), short = L < 14, roam = .09 * step(0, 6, L) * (S.roam ?? 1), way = [.36 + .2 * rnd(), 0, .3 + .2 * rnd()], turns = [6.3 * noise(X * .22, Z * .22, S.seed), 0, 6.3 * noise(X * .22, S.seed, Z * .22)]
  // tuck: on this side (-1 right) the long hair in front of the ear goes over the ear and falls behind it
  const by = earSide(S, X); let tuck = by && zone !== 2 && Z > -2.6 ? 1 : 0; const ear = [8 * by, 6.3 + .9 * rnd() + .10 * Math.max(0, Y - 6), -3.1 - .5 * rnd()]
  if (zone === 4) { tuck = 0; L = Z > .8 ? .5 + .8 * rnd() : .3 } // the short hair in front of the ear
  const rests = .5 + .5 * noise(X * 1.7, Z * 1.7, S.seed + 3), tail = .3 + 1.1 * rnd(), layer = (S.cut?.layer ?? 0) * rnd() ** 1.5
  for (let u = 0; u < L; u += ds) {
    const c = frame.cm(p); let sd = head.at(p[0], p[1], p[2], g) / s, gc = frame.back(g); const b = chest ? chest.at(p[0], p[1], p[2]) / s : 9; let body = false; if (b < sd) { body = !!S.land; chest.at(p[0], p[1], p[2], g); sd = b; gc = frame.back(g) }
    if (S.flow === 'out') { d = unit([d[0] + .02 * (jx + rnd() - .5), d[1] - .010 * u * ds, d[2] + .02 * (jy + rnd() - .5)]) } else {
      const near = step(4, 1.6, sd), hold = near * (zone === 2 ? 1 : short ? .5 : step(-1, 5, c[1]) * .55 + .0), w = comb(S, zone, c, gc), fall = short ? .05 + .02 * u : zone === 2 ? .30 : .10 + .30 * step(9, 1, c[1]) + .02 * Math.min(u, 10)
      d = [0, 1, 2].map(k => d[k] + ds * (hold * 1.6 * w[k] + (k === 1 ? -fall * 2 : 0) + (k === 0 ? jx * .5 : k === 2 ? jy * .5 : 0) + (short || k === 1 ? 0 : roam * Math.sin(u * way[k] + turns[k]))))
      const want = Math.min(out * step(0, zone < 2 && S.flow === 'part' ? 6.5 : 2.2 + out, u + .5), out) * (body ? .2 : 1) * mix(1, S.dome ?? 1, step(0, 12.5, c[1])), miss = want - sd; if (miss > 0) { const into = dot(d, gc); d = along(d, gc, Math.max(0, -into) * .8 + miss * (short ? .5 : 1.1) * ds * 2) } else if (S.dome && c[1] > 3) d = along(d, gc, Math.max(-.6, miss) * ds * 1.6); else if (c[1] > -1 && !short) d = sd < 3.15 ? along(d, gc, miss * .35 * ds) : along(unit(d), unit([-c[0], -9, -1.5 - c[2]]), 1.2 * ds) /* outside the stored field there is no direction to the head: back to its axis, and down */ // lie on the layer below, do not stand off
      if (tuck) { if (c[2] < -2.7) tuck = 0; else { const to = along(ear, c, -1), far = len(to); d = along(unit(d), flat(to, gc), ds * mix(2.6, .5, step(3, 10, far))) } } else if (by && zone !== 2 && c[0] * by > 3 && c[1] < 6 && c[1] > -3) d = along(d, [0, 0, -1], ds * 1.4 * step(-3.6, -2, c[2]))
      if (by && zone !== 2 && zone !== 4 && c[1] < 0) d = along(d, [by * .55, 0, S.cut.fore ?? 0], ds * .36 * step(0, -4, c[1]) * step(4.5, 1, c[2]) * step(2, 5, c[0] * by)) // below the ear the side hair comes forward again, in front of the shoulder
      if (S.cut?.hang && zone !== 2 && zone !== 4 && c[1] < 3) { const r = [c[0], 0, c[2] + 1.5], R = len(r); d = along(d, unit(r), ds * 1.2 * step(S.cut.hang, S.cut.hang - 2, R)) } // the long hair hangs outside the collar
      if (zone === 2 && S.fringe.open) { const x = c[0] - S.part, sg = X < S.part ? -1 : 1, edge = S.fringe.open * table(c[1], [-3, 1, 4.4, 6, 8, 9.5], [7, 6, 1.4, .6, .2, 0]) + .35 * Math.abs(X - S.part) * step(8, 5, c[1]); if (x * sg < edge) d = along(d, [sg, 0, 0], Math.min(1.5, edge - x * sg) * ds * .8) } // the curtain opens over the eyes
      if (S.sweep && c[1] < 9) d = along(d, [0, 0, -1], ds * S.sweep * step(9, 5, c[1]) * step(0, 3.5, c[2])) // the side hair falls back from the face
      if (S.sweep && zone < 2 && c[2] > 2 && c[1] < 11.5 && c[1] > -4) { const sg = zone ? 1 : -1, edge = table(c[1], [-4, 5, 8, 10, 11.5], [6.8, 6.8, 6.2, 4, 0]) - c[0] * sg; if (edge > 0) d = along(d, [sg, .3, -.6], Math.min(1.6, .5 + edge) * ds * 2.2) } // the front hair stays beside the face
      if (S.slim && zone !== 2 && c[1] < 8) { const over = Math.abs(c[0]) - S.slim * table(c[1], [-10, -3, 2, 8], S.flare ?? [1, 1, .98, .9]) * mix(.9, 1, rank); if (over > 0) d = along(unit(d), [-Math.sign(c[0]), 0, 0], Math.min(1.2, 1.1 * over) * step(8, 6, c[1]) * ds * 2) } // from the temple the side hair falls in one line, not out over the ear
      if (S.turn && c[1] < -3) { const mid = unit([-c[0], 0, -1.5 - c[2]]); d = along(d, mid, S.turn * ds * .16 * step(-4, -9, c[1])) }
      d = unit(d) }
    p = along(p, frame.dir(d), ds * s); const e = head.at(p[0], p[1], p[2], g), least = Math.min(.0012 * u + .0004, .003) + (b < 9 ? 0 : 0); if (e < least) p = along(p, g, least - e); if (chest) { const e2 = chest.at(p[0], p[1], p[2], g); if (e2 < .004) p = along(p, g, .004 - e2) }
    pts.push(p); const now = frame.cm(p)
    if (S.land && zone !== 2 && now[1] < S.land + 3 * rests ** 2 && chest && chest.at(p[0], p[1], p[2]) < .0055) break // the ends rest on the shoulder and do not slide out along it
    if (zone === 2 && now[1] < S.fringe.cut - (S.fringe.tilt ?? 0) * now[0] - (S.fringe.drop ?? 0) * step(S.fringe.from ?? 3, 6, Math.abs(now[0])) * (S.fringe.rag ? 1 : tail) + .10 * Math.abs(now[0]) * -1 + (S.fringe.rag ?? .35) * noise(X * 1.3, S.seed, Y) + .2) break
    if (S.cut && zone !== 2 && now[1] < S.cut.y + layer - S.cut.front * clamp(now[2] / 6, -1, 1) + (S.cut.rag ?? .7) * noise(X * .8, Z * .8, S.seed)) break }
  return even(pts)
}
/** The same number of points on each guide, equal steps. */
function even(pts) {
  const sum = [0]; for (let i = 1; i < pts.length; i++) sum.push(sum[i - 1] + len(along(pts[i], pts[i - 1], -1))); const all = sum.at(-1), o = new Float32Array(3 * POINTS); for (let k = 0, i = 0; k < POINTS; k++) { const w = all * k / (POINTS - 1); while (i < pts.length - 2 && sum[i + 1] < w) i++; const t = pts.length < 2 ? 0 : clamp((w - sum[i]) / (sum[i + 1] - sum[i] || 1)); for (let j = 0; j < 3; j++) o[3 * k + j] = mix(pts[i][j], (pts[i + 1] ?? pts[i])[j], t) }
  return { p: o, long: all }
}

/** A guide that meets the collar slides along it with a sharp corner, which draws a loop beside the jaw. It ends at the first corner over `most` degrees under the jaw (5 cm under the middle of the head and lower). */
function short(g, frame, most = 38) {
  const P = i => [g.p[3 * i], g.p[3 * i + 1], g.p[3 * i + 2]], way = i => unit(along(P(i + 1), P(i), -1))
  for (let k = 2; k < POINTS - 1; k++) if (frame.cm(P(k))[1] < -5 && (dot(way(k - 1), way(k)) < Math.cos(most / 57.3) || k < POINTS - 2 && dot(way(k - 1), way(k + 1)) < Math.cos(1.6 * most / 57.3))) return even(Array.from({ length: k + 1 }, (_, i) => P(i)))
  return g
}

/** A guide that comes to the rim of the ear steps over it with a corner. Here such a corner becomes a round bend that stays out of the head and the ear. most: degrees between two links. */
function round(g, frame, head, most = 34) {
  const p = Array.from({ length: POINTS }, (_, i) => [g.p[3 * i], g.p[3 * i + 1], g.p[3 * i + 2]]), q = [0, 0, 0], cos = Math.cos(most / 57.3); let any = false
  for (let r = 0; r < 12; r++) for (let k = 2; k < POINTS - 1; k++) { const y = frame.cm(p[k])[1]; if (y > 9 || y < -3) continue; const u = unit(along(p[k], p[k - 1], -1)), v = unit(along(p[k + 1], p[k], -1)); if (dot(u, v) > cos) continue; any = true
    p[k] = p[k].map((x, i) => mix(x, (p[k - 1][i] + p[k + 1][i]) / 2, .5)); const e = head.at(...p[k], q); if (e < .003) p[k] = along(p[k], q, .003 - e) }
  return any ? even(p) : g
}

/** Points drawn on the skin with a chance that follows share(p in cm). */
function sampler(face, frame, share, rnd, pick = i => true) {
  const { rest, nor, n } = face, a = face.common.a, w = new Float32Array(n), fold = v => v < n ? v : a.dup[v - n]; for (let i = 0; i < n; i++) if (!a.part[i] && pick(i)) w[i] = share(...frame.cm([rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]))
  const tri = [], sum = []; let all = 0, area = 0; for (let t = 0; t < a.tri.length; t += 3) { const q = [fold(a.tri[t]), fold(a.tri[t + 1]), fold(a.tri[t + 2])], m = Math.max(w[q[0]], w[q[1]], w[q[2]]); if (m <= .003 || a.part[q[0]] || a.part[q[1]] || a.part[q[2]]) continue; const [A, B, C] = q.map(i => [rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]), s = len(cross(along(B, A, -1), along(C, A, -1))) / 2; area += s * (w[q[0]] + w[q[1]] + w[q[2]]) / 3; all += s; tri.push(q); sum.push(all) }
  return { w, area, next() { for (let go = 0; go < 200; go++) { const r = rnd() * all; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (sum[m] < r) lo = m + 1; else hi = m } const q = tri[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v } const b = [1 - u - v, u, v], mixed = f => [0, 1, 2].map(k => b[0] * f[3 * q[0] + k] + b[1] * f[3 * q[1] + k] + b[2] * f[3 * q[2] + k]), p = mixed(rest), sure = Math.min(w[q[0]], w[q[1]], w[q[2]]) > .985; const w1 = sure ? 1 : share(...frame.cm(p)); if (rnd() < w1) return { w: w1, p, n: unit(mixed(nor)), q, b } } return null } }
}
/** The next point, from four, that is farthest from all the points before it: an even layer without a grid. */
function apart(s, before) {
  let best = null, far = -1; for (let k = 0; k < 4; k++) { const r = s.next(); if (!r) return null; const [x, y, z] = r.p; let d = 1; for (let i = 0; i < before.length; i += 3) { const a = before[i] - x, b = before[i + 1] - y, c = before[i + 2] - z, e = a * a + b * b + c * c; if (e < d) d = e } if (d > far) { far = d; best = r } }
  before.push(...best.p); return best
}
const cellKey = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512
/** Points of a sampler with a least distance between them. */
function spaced(s, dist, tries, most) {
  const out = [], cell = new Map(), D = dist * dist; for (let i = 0; i < tries && out.length < most; i++) { const r = s.next(); if (!r) break; const [X, Y, Z] = r.p, a = Math.floor(X / dist), b = Math.floor(Y / dist), c = Math.floor(Z / dist); let ok = true
    for (let x = a - 1; x < a + 2 && ok; x++) for (let y = b - 1; y < b + 2 && ok; y++) for (let z = c - 1; z < c + 2 && ok; z++) { const l = cell.get(cellKey(x, y, z)); if (l) for (const o of l) if ((o[0] - X) ** 2 + (o[1] - Y) ** 2 + (o[2] - Z) ** 2 < D) { ok = false; break } }
    if (ok) { out.push(r); const k = cellKey(a, b, c), l = cell.get(k); l ? l.push(r.p) : cell.set(k, [r.p]) } } return out }

/** The build of the faces pressed the scalp in under the hair shell of the source, which leaves dents where hair has gone. Smooth that part (Taubin 1995). */
function smooth({ person, common: { a }, n, rest, size }) {
  const mark = person.a.hair, fold = v => v < n ? v : a.dup[v - n], sum = new Float32Array(3 * n), deg = new Uint16Array(n), k0 = new Float32Array(n); for (let i = 0; i < n; i++) k0[i] = !a.part[i] && (mark[i] > 2 || (rest[3 * i + 1] - person.move[1]) / size > 6.4) ? 1 : 0
  const edges = []; for (let t = 0; t < a.tri.length; t += 3) for (let k = 0; k < 3; k++) { const i = fold(a.tri[t + k]), j = fold(a.tri[t + (k + 1) % 3]); if (k0[i] || k0[j]) { edges.push(3 * i, 3 * j); deg[i]++; deg[j]++ } } const E = Uint32Array.from(edges), move = [...k0.keys()].filter(i => k0[i])
  for (let r = 0; r < 44; r++) { sum.fill(0); for (let e = 0; e < E.length; e += 2) { const i = E[e], j = E[e + 1]; sum[i] += rest[j]; sum[i + 1] += rest[j + 1]; sum[i + 2] += rest[j + 2]; sum[j] += rest[i]; sum[j + 1] += rest[i + 1]; sum[j + 2] += rest[i + 2] } const f = r % 2 ? -.52 : .5; for (const i of move) for (let q = 0; q < 3; q++) rest[3 * i + q] += f * (sum[3 * i + q] / deg[i] - rest[3 * i + q]) }
}
export function heal(face) {
  const { n, rest } = face, a = face.common.a; if (!face.person.a.hair || face.healed) return; face.healed = true; smooth(face)
  face.L0 = [a.foldA, a.foldB].map(f => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = face.gap(rest, f[2 * i], f[2 * i + 1]); return o }) // or the skin shows folds that are not there
  face.first = null; face.pose()
}
const stills = new WeakMap()
/** The face that the groom sees. Style key `still`: the stored points of the person without the forms that face.js adds (mouth, age, eyes), so a new form there cannot arrange the locks again. */
export function rootFace(S, face) {
  if (!S.still) return face; const { person, common, n, size } = face, a = common.a, old = stills.get(person); if (old) return old
  const rest = new Float32Array(person.a.p.subarray(0, 3 * n)).map((v, i) => v * person.a.p.k + person.at[i % 3]), nor = new Float32Array(3 * n), f = { person, common, n, size, rest, nor }, T = Uint32Array.from(a.tri, v => 3 * (v < n ? v : a.dup[v - n])); if (person.a.hair) smooth(f)
  for (let t = 0; t < T.length; t += 3) { const i = T[t], j = T[t + 1], k = T[t + 2], X = rest[i], Y = rest[i + 1], Z = rest[i + 2], a = rest[j] - X, b = rest[j + 1] - Y, c = rest[j + 2] - Z, d = rest[k] - X, e = rest[k + 1] - Y, g = rest[k + 2] - Z, x = b * g - c * e, y = c * d - a * g, z = a * e - b * d; for (let q = 0; q < 3; q++) { const v = T[t + q]; nor[v] += x; nor[v + 1] += y; nor[v + 2] += z } }
  for (let i = 0; i < 3 * n; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; for (let q = 0; q < 3; q++) nor[i + q] /= l }
  stills.set(person, f); return f
}
/** Brows and beard: hairs with roots in triangles of the moving face. */
export function faceHair(who, live, line = 0, S = STYLES[who.name], F = FACE_HAIR[who.name]) {
  const face = rootFace(S, live), rnd = random(S.seed + 5), frame = frameOf(face.person), K = face.common.marks, mirror = face.common.a.mirror, rest = face.rest, P = i => frame.cm([rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]), used = new Map(), list = []
  const add = (r, dir, lift, long, grey, beard) => { let [i, j, k] = r.q, [, u, v] = r.b; const Q = q => [rest[3 * q], rest[3 * q + 1], rest[3 * q + 2]], A = Q(i); if (dot(cross(along(Q(j), A, -1), along(Q(k), A, -1)), r.n) < 0) { [j, k] = [k, j]; [u, v] = [v, u] } const e = unit(along(Q(j), A, -1)), n = unit(cross(e, along(Q(k), A, -1))), f = cross(n, e), d = frame.dir(dir); let an = Math.atan2(dot(d, f), dot(d, e)) / 6.28319; if (an < 0) an += 1; const id = q => { if (!used.has(q)) used.set(q, used.size); return used.get(q) }; list.push([id(i), id(j), id(k), rnd() * .999, u, v, an, lift, long, 0, grey, beard]) }
  for (const s of [0, 1]) { const side = i => P(s ? mirror[i] : i), a = side(K.browIn), b = side(K.browMid), c = side(K.browOut), sx = Math.sign(b[0]), x0 = Math.abs(a[0]), x1 = Math.abs(b[0]), x2 = Math.abs(c[0]), line = x => a[1] * (x - x1) * (x - x2) / ((x0 - x1) * (x0 - x2)) + b[1] * (x - x0) * (x - x2) / ((x1 - x0) * (x1 - x2)) + c[1] * (x - x0) * (x - x1) / ((x2 - x0) * (x2 - x1)), from = (F.brow[3] ? .85 : 1.05) + .2 * rnd(), to = 5.75 + .3 * rnd(), off = .10 * (rnd() - .5) - (F.brow[3] ? .15 : 0)
    const share = (X, Y, Z) => { const x = X * sx, t = (x - from) / (to - from); if (t < 0 || t > 1 || Z < 4) return 0; const half = table(t, [0, .12, .5, .8, 1], [F.brow[3] ? .24 : .2, F.brow[3] ? .38 : .42, F.brow[3] ? .38 : .34, F.brow[3] ? .21 : .2, F.brow[3] ? .14 : .06]) * (who.form === 'M' ? 1.15 : .92), d = Math.abs(Y - line(x) - off) / half; return d > (F.brow[3] ? 2.1 : 1.25) ? 0 : (F.brow[3] ? Math.max(.005, step(1.2, .5, d)) : step(1.25, .5, d)) * (F.brow[3] ? step(-.03, .34, t) ** 1.6 : step(0, .12, t)) * (F.brow[3] ? mix(1, .13, step(.4, .97, t)) : .75 + .25 * Math.sin(x * 9 + S.seed)) }, pick = sampler(face, frame, share, rnd), roots = []
    for (let i = 0; i < F.brow[0] * 1.5; i++) { const r = F.brow[3] ? apart(pick, roots) : pick.next(); if (!r) break; const q = frame.cm(r.p), x = q[0] * sx, t = clamp((x - from) / (to - from)), up = (q[1] - line(x) - off) / .3, wild = F.brow[2], an = (F.brow[3] ? table(t, [0, .15, .5, 1], [66, 40, 13, -25]) - 18 * clamp(up, -1.2, 1.2) * step(.06, .32, t) + (rnd() + rnd() + rnd() - 1.5) * mix(24, 15, step(.05, .3, t)) : table(t, [0, .15, .5, 1], [78, 50, 16, -24]) - 16 * up * step(.1, .4, t) + (rnd() - .5) * 34 * wild) * Math.PI / 180; add(r, [sx * Math.cos(an), Math.sin(an), 0], .05 + (F.brow[3] ? .12 : .22) * rnd() * wild + (F.brow[3] ? 0 : .09), mix(F.brow[3] ? .42 : .6, 1, rnd()) * mix(.75, 1, step(0, .3, t)) * mix(1, F.brow[3] ? .55 : .7, step(.6, 1, t)), rnd() < S.grey * .8 ? .4 + .6 * rnd() : 0, 0)
      if (F.brow[3] && (i % 2 || rnd() < .8 * step(.45, .85, t))) { list.at(-1)[8] = mix(.13, .24, rnd()) * mix(1, .75, step(.6, 1, t)); list.at(-1)[9] = mix(.64, .9, rnd()) * mix(1, .62, step(.4, .9, t)) } } } // every second hair is short and fine: the even layer under the strong ones, so no skin shows as a gap. At the outer end nearly all are, or the end looks drawn
  if (F.beard) { const [dense, long, , grey] = F.beard, up = P(K.lipUpMid), low = P(K.lipLowMid), c = P(K.corner), dyU = up[1] + 2.75, dyL = low[1] + 4.0, share = (X, Y, Z) => { const x = Math.abs(X); if (Z < 1.6 || Y > 1.6) return 0; const lipTop = table(x, [0, .35, .75, 1.3, 2, 2.6], [-2.5, -2.4, -2.3, -2.5, -3.0, -3.4]) + dyU, lipLow = table(x, [0, .6, 1.2, 1.8, 2.3, 2.6], [-4.5, -4.5, -4.35, -4.1, -3.8, -3.5]) + dyL; if (x < 2.75 && Y < lipTop + .08 && Y > lipLow - .12) return 0
      const w = .3 * noise(X * 1.1, Y * 1.1, S.seed), jaw = step(-3.6, -4.5, Y - .66 * Math.max(0, x - 3) + w), lip = Math.exp(-((x / 2.9) ** 4) - (((Y - (lipTop + .55)) / .55) ** 2)), corner = Math.exp(-(((x - 3) / .55) ** 2)) * step(-2, -3, Y) * step(-6, -4, Y), burn = step(5.4, 6.4, x) * step(1.6, .6, Y) * step(4.6, 3.6, Z) * step(1.4, 2.2, Z), soul = x < .45 ? 1 : mix(.35, 1, step(.45, 1.1, x)); return Math.max(jaw * (Y > -5.6 ? soul : 1), lip * (x > .18 ? 1 : .5), .8 * corner, burn) * step(-10.4, -8.6, Y + .25 * Math.max(0, 8 - Z)) * step(1.6, 2.8, Z) }, pick = sampler(face, frame, share, rnd)
    for (let i = 0, m = Math.round(4200 * dense * (long > 5 ? 1.25 : 1)); i < m; i++) { const r = pick.next(); if (!r) break; const [X, Y, Z] = frame.cm(r.p), x = Math.abs(X), sx = Math.sign(X), tash = Y > -3 && x < 2.8, j = () => (rnd() - .5) * .5; add(r, unit(tash ? [sx * (.35 + .22 * x) + j() * .5, -1, .1] : [j() - .1 * X, -1 + j() * .5, .35 + j()]), long > 5 ? mix(.3, .7, rnd()) : mix(.4, .9, rnd()), (tash ? .62 : Y > -4.5 ? .6 : 1) * mix(.55, 1, rnd()), rnd() < grey * (Y < -6 ? 1.3 : .9) ? .5 + .5 * rnd() : 0, 1) } }
  // The edge of the hair on the forehead and the temples: short fine hairs, flat on the skin, that thin out over about 10 mm. line: how many. In info: length as a share of 25 mm, share of the pigment of the head hair.
  const before = list.length; if (line) { const own = random(S.seed + 71), away = (X, Y, Z) => scalp(S, X, Y, Z, true), pick = sampler(face, frame, (X, Y, Z) => { const d = away(X, Y, Z); if (Z < 1 || Y < 3 || d < -1.8) return 0; const wide = 1.15 + .45 * noise(X * .9 + 3, Y * .9, Z * .9), gap = mix(.12, 1, step(-.35, .2, noise(X * 2.1, Y * 2.1 + S.seed, Z * 2.1))); return step(-wide - .35, .15, d) ** 1.25 * gap * step(1.3, .5, d) * step(3, 4.5, Y) * step(1, 2.5, Z) }, own)
    for (let i = 0; i < line; i++) { const r = pick.next(); if (!r) break; const [X, Y, Z] = frame.cm(r.p), s = Math.sign(X - (S.part ?? 0)) || 1, out = step(0, -1.5, away(X, Y, Z)), low = step(8, 5, Y), wild = own() < .08, wisp = !wild && own() < .07, an = (own() + own() - 1) * (wild ? 2.4 : mix(.8, 1.3, out)) + .45 * noise(X * .8, Y * .8, Z * .8 + S.seed), c = Math.cos(an), n = Math.sin(an), a = [s * mix(.75, .1, low), wisp ? -.5 : mix(.35, -.55, low), mix(-.6, -.85, low)], b = cross(r.n, a); add(r, unit([0, 1, 2].map(k => a[k] * c + b[k] * n)), .04 + .14 * own(), mix(.36, .26, out) * (wisp ? mix(1.4, 2.6, own()) : mix(.25, 1.5, own() ** 1.7)) * (wild ? .6 : 1), 0, 0); list.at(-1)[9] = mix(.72, .28, out) * mix(.6, 1.25, own()) * (wild ? .7 : 1) } }
  const front = list.length - before
  // The same at the nape and round the ears, where the hair thins out in all directions: the longer hairs inside, the shortest on the skin.
  if (line && S.parted) { const own = random(S.seed + 73), close = S.line.close ?? 0, round = (X, Y, Z) => [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].reduce((m, [y, z]) => m + scalp(S, X, Y + y, Z + z, false, close) / 5, 0)
    const pick = sampler(face, frame, (X, Y, Z) => { if (Y > 8 || Y > 3 && Z > 2.5) return 0; const m = round(X, Y, Z); return step(.03, .3, m) * step(.95, .6, m) }, own)
    for (let i = 0; i < .75 * line; i++) { const r = pick.next(); if (!r) break; const [X, Y, Z] = frame.cm(r.p), m = step(.1, .8, round(X, Y, Z)), nape = step(-2.5, -5, Z), an = (own() - .5) * mix(1.5, .8, m) + .9 * noise(X * .8, Y * .8, Z * .8 + S.seed), c = Math.cos(an), n = Math.sin(an), a = [-Math.sign(X) * .3 * nape, -1, mix(Z > 1 ? -.25 : -.75, -.1, nape)], b = cross(r.n, a); add(r, unit([0, 1, 2].map(k => a[k] * c + b[k] * n)), .04 + .10 * own(), .8 * mix(.24, .75, m) * mix(.35, 1.2, own()), 0, 0); list.at(-1)[9] = mix(.45, .8, m) * mix(.8, 1.15, own()) } }
  const N = list.length, tri = new Float32Array(4 * N), info = new Uint8Array(8 * N); list.forEach((l, i) => { tri.set(l.slice(0, 4), 4 * i); tri[4 * i + 3] = l[3]; info.set(l.slice(4).map(v => 255 * v), 8 * i) }); return { N, brows: before, line: front, tri, info, ids: Uint16Array.from(used.keys()), longest: [F.brow[1] / 1000, (F.beard?.[1] ?? 0) / 1000], curl: (F.beard?.[2] ?? 0) / 1000 }
}

/** The place of a strand of a groom at rest, with the formula of strand() in hair-gpu.js without fuzz and wind. t: 0 at the root, 1 at the end of its lock. Returns { p, s (length to p), loose, c (lock) }. */
export function strandPlace(g, n, t) {
  const { S } = g, P = POINTS, c = g.a[4 * n + 3], o = 16 * c, q = g.clumps, R = [0, 1, 2].map(k => g.b[8 * n + k] / 255), r3 = g.b[8 * n + 3] / 255, tight = S.clump[1], long = S.wave[1] / 1000, a = [0, 0, 0], b = [0, 0, 0], p = [q[o], q[o + 1], q[o + 2]]
  let L = 0, z = clamp(t) * (P - 1); const k = Math.min(z | 0, P - 2); z -= k
  for (let i = 0; i < 3; i++) { const w = q[o + 8 + i]; if (w < .01) continue; const j = 3 * q[o + 4 + i] * P; for (let m = 0; m < 3; m++) { p[m] -= w * g.rest[j + m]; a[m] += w * g.rest[j + 3 * k + m]; b[m] += w * g.rest[j + 3 * k + 3 + m] } L += w * g.long[q[o + 4 + i]] }
  const T = unit(along(b, a, -1)), side = [q[o + 12], q[o + 13], q[o + 14]], U = unit(along(side, T, -dot(T, side))), B = cross(T, U), s = t * L, loose = r3 > .75 ? (r3 - .75) * 4 : 0, pull = tight * Math.abs(q[o + 11]) * (1 - .7 * loose), root = 1 - pull * step(0, .05, s) * step(0, .5, t)
  const an = 6.2832 * R[0], rad = Math.sqrt(R[1]) * S.clump[0] / 2000 * (S.ends ? mix(.6, 1.5, c * .618034 % 1) : 1) * step(0, .035, s) * (1 + .5 * loose) * mix(1 - .35 * pull, .5 - .42 * pull, t * t), wave = S.wave[0] / 1000 * step(S.wave[2] - .02, S.wave[2] + .4, t) * (.7 + .6 * q[o + 3]), ph = 6.2832 * (s / (long * (.8 + .45 * q[o + 15])) + q[o + 15] * 7) * Math.sign(q[o + 11]) + (R[2] - .5) * mix(2.2, .7, tight), x = rad * Math.cos(an) + wave * Math.cos(ph), y = rad * Math.sin(an) + wave * Math.sin(ph)
  return { p: p.map((v, m) => v + mix(a[m], b[m], z) + g.a[4 * n + m] * root + x * U[m] + y * B[m]), s, loose, c }
}
/** A short hair ends where the skin or the ear would push it into a sharp bend (more than 25 degrees between two of 16 links): one such hair in front of the ear looks like a hook. */
function straight(g) {
  const M = 16, q = [0, 0, 0]
  for (let n = 0; n < g.N; n++) { const w = g.b[8 * n + 7]; if (w >= 87) continue; const L = w / 255 * g.clumps[16 * g.a[4 * n + 3] + 7]; let a = null, u = null
    for (let k = 0; k <= M; k++) { let { p, s } = strandPlace(g, n, k / M * L); const d = g.head.at(...p, q), least = Math.min(.0002 + .05 * s, .0011); if (d < least && d > -.02) p = along(p, q, (least - d) * step(-.012, -.004, d)); const v = a && unit(along(p, a, -1)); if (u && k > 2 && dot(u, v) < .906) { g.b[8 * n + 7] = Math.max(6, w * (k - 1) / M); break } a = p; u = v } }
}
/** Beside the jaw a strand ends where its wave folds back in a view from the side: in front of the skin a few such hairs look like loops of wire. */
function unfold(g, most = 50) {
  const M = 16, ways = [[.64, 0, .77], [1, 0, 0], [.75, .3, .59], [.94, .3, .17]], cos = Math.cos(most / 57.3), locks = new Map(), p = [], d = [], fold = (e, u, v) => { const x = dot(u, e), y = dot(v, e), a = dot(u, u) - x * x, b = dot(v, v) - y * y, c = dot(u, v) - x * y; return a > .0625 && b > .0625 && c < cos * Math.sqrt(a * b) }; let cut = 0
  for (let n = 0; n < g.N; n++) { const w = g.b[8 * n + 7], L = w / 255 * g.clumps[16 * g.a[4 * n + 3] + 7]; if (L * g.long[0] < .05) continue
    const lock = g.a[4 * n + 3]; if (!locks.has(lock)) locks.set(lock, [.5, .65, .8, 1].some(t => { const [X, Y, Z] = g.frame.cm(strandPlace(g, n, t * L).p); return Z > -1.5 && Y < -1 && Y > -13 && Math.abs(X) > 2 })); if (!locks.get(lock)) continue
    let from = M + 1; do { from--; p[from] = g.frame.cm(strandPlace(g, n, from / M * L).p); if (from < M) d[from + 1] = along(p[from + 1], p[from], -1) } while (from > 2 && p[from][1] < -1.4) // from the tip up, only the part under the ear
    for (let k = from + 1; k < M; k++) { if (p[k][1] > -2 || p[k][2] < -.5) continue; const side = Math.sign(p[k][0]); if (ways.some(([x, y, z]) => fold([x * side, y, z], d[k], d[k + 1]))) { g.b[8 * n + 7] = Math.max(6, Math.round(w * k / M)); cut++; break } } }
  return cut
}
/** A strand ends where its groom goes into the shirt: that part would be hidden, or it comes out again through the cloth. cloth: fields.chest with the collar (withCollar() of scripts/check-hair-collar.mjs). near: m from the cloth. */
function atCollar(g, cloth, near = .003) {
  const M = 32; for (let n = 0; n < g.N; n++) { const w = g.b[8 * n + 7], L = w / 255 * g.clumps[16 * g.a[4 * n + 3] + 7]; { const e = strandPlace(g, n, L).p; if (e[1] > 1.56 && g.frame.cm(e)[1] > -2.6) continue }
    for (let k = 12; k <= M; k++) { const { p } = strandPlace(g, n, k / M * L), [X, Y, Z] = g.frame.cm(p); if (Y < -2.6 - 3.2 * (g.b[8 * n] / 255) ** 2 && (Math.abs(X) < 7 && Z > -4.5 && Z < 1 || Math.abs(X) < 8.6 && Z > -6 && Z < -1.5)) { g.b[8 * n + 7] = Math.floor(w * (k - 1) / M); break } /* hair of the nape that comes forward beside the neck: seen from the front, thin dark lines under the jaw */ const far = Math.abs(X) > 8.8; /* beside the collar the field of the cloth has no inside: there the body with 7 mm of cloth */ if (p[1] < 1.56 && (far ? g.chest.at(...p) < .007 : cloth.at(...p) < near)) { g.b[8 * n + 7] = Math.floor(w * (k - 1) / M); break } } }
}
/** Strands with at most `few` strands (itself included) within about 6 mm on a part of their way are left out: one hair away from the others looks like a wire. Strands that the wave of their lock carries over the face go too. */
function company(g, few) {
  const M = 9, h = .004, D = 128, near = 2, grid = new Uint16Array(D ** 3), last = new Int32Array(D ** 3).fill(-1), cell = new Int32Array(g.N * M), off = new Uint8Array(g.N)
  for (let n = 0; n < g.N; n++) for (let k = 0; k < M; k++) { const { p, s } = strandPlace(g, n, (k + 1) / M * g.b[8 * n + 7] / 255 * g.clumps[16 * g.a[4 * n + 3] + 7]), v = p.map((x, i) => Math.floor((x - g.centre[i]) / h) + (i === 1 ? 84 : 64)), id = s < .025 || v.some(x => x < near || x >= D - near) ? -1 : v[0] + D * (v[1] + D * v[2]); cell[n * M + k] = id; if (s > .03) { const [X, Y, Z] = g.frame.cm(p); if (Z > 4 && Y > -2 && Math.abs(X) < table(Y, [-2, 5, 8, 10], [6.7, 6.8, 5.7, 0])) off[n] = 1 } if (id >= 0 && last[id] !== n) { last[id] = n; grid[id]++ } }
  let to = 0; for (let n = 0; n < g.N; n++) { let alone = off[n] > 0; for (let k = 0; k < M && !alone; k++) { const id = cell[n * M + k]; if (id < 0) continue; let all = 0; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) all += grid[id + x + D * (y + D * z)]; alone = all <= few } if (alone) continue; g.cut.kept[n] = 1; keep(g, to++, n) }
  return end(g, to)
}
const keep = (g, to, n) => { g.a.copyWithin(4 * to, 4 * n, 4 * n + 4); g.b.copyWithin(8 * to, 8 * n, 8 * n + 8); g.rim[to] = g.rim[n]; g.off?.copyWithin(3 * to, 3 * n, 3 * n + 3) }, end = (g, N) => { g.N = N; g.a = g.a.subarray(0, 4 * N); g.b = g.b.subarray(0, 8 * N); return g }
/** straight(), unfold(), atCollar() and company() take 1 s on a desktop computer. Their result is one bit for each strand (kept or not), one bit for each kept strand (shorter or not) and the new length: scripts/store-hair-cuts.mjs keeps it in <name>.hair.bin. The key says if it belongs to this groom. */
function keyOf(g) {
  let h = 2166136261; const put = v => { h = Math.imul(h ^ v, 16777619) }; for (const c of JSON.stringify(g.S)) put(c.charCodeAt(0)); for (let i = 0; i < 8 * g.N; i++) put(g.b[i]); for (let n = 0; n < g.N; n++) put(g.a[4 * n + 3]); for (const v of g.rest) put(Math.round(v * 1e4)); return h >>> 0
}
/** All that a groom takes from an unpacked <name>.hair.bin: the fields for the collisions, and the stored cuts by number of strands. */
export const fieldsOf = u => ({ head: new Field(u.head, u.a.head), chest: u.chest ? new Field(u.chest, u.a.chest) : null, cuts: Object.fromEntries(Object.entries(u.a).filter(([k]) => k.startsWith('cuts')).map(([k, v]) => [k.slice(4), v])) })
/** The stored form of the cuts of a groom that was calculated here: key, number of strands, number of shorter ones (32 bits each), the two rows of bits, the lengths (6 bits each, in steps of 4). */
export function cutsOf(g) {
  const { key, long, kept } = g.cut, bits = new Uint8Array((long.length + 7 >> 3) + (g.N + 7 >> 3)), next = 8 * (long.length + 7 >> 3), short = []; let to = 0; for (let n = 0; n < long.length; n++) if (kept[n]) { bits[n >> 3] |= 1 << (n & 7); const l = g.b[8 * to + 7]; if (l !== long[n]) { bits[next + to >> 3] |= 1 << (to & 7); short.push(l >> 2) } to++ }
  const most = short.length; while (short.length % 4) short.push(0); const six = []; for (let i = 0; i < short.length; i += 4) { const v = short[i] | short[i + 1] << 6 | short[i + 2] << 12 | short[i + 3] << 18; six.push(v & 255, v >> 8 & 255, v >> 16) }
  return Uint8Array.from([...new Uint8Array(Uint32Array.of(key, long.length, most).buffer), ...bits, ...six])
}
function trim(g, cuts) {
  const [key, N, most] = new Uint32Array(cuts.slice(0, 12).buffer); if (N !== g.N || key !== keyOf(g)) return false; const bits = cuts.subarray(12), next = 8 * (N + 7 >> 3); let to = 0; for (let n = 0; n < N; n++) if (bits[n >> 3] >> (n & 7) & 1) keep(g, to++, n)
  const from = cuts.length - 3 * (most + 3 >> 2); for (let n = 0, at = 0; n < to; n++) if (bits[next + n >> 3] >> (n & 7) & 1) { const o = from + 3 * (at >> 2), v = cuts[o] | cuts[o + 1] << 8 | cuts[o + 2] << 16; g.b[8 * n + 7] = (v >> 6 * (at++ & 3) & 63) << 2 }
  end(g, to); return true
}

/** Beside the parting: moves the root r off the bare line, by a different length for each hair, and gives the side of its lock (0 or 1; 9: not at the parting). A few hairs lie across. */
function beside(S, frame, r, i) {
  const q = frame.cm(r.p); if (q[1] < 7 || q[2] < -5.2) return 9
  const x = q[0] - partAt(S, q[2]), half = partHalf(q[2]) * mix(.3, 1.9, hash(i, 3, S.seed)), side = x > 0, over = Math.abs(x) < .35 && hash(i, 5, S.seed) < .32
  if (Math.abs(x) < 2 * half && !over) r.p = frame.m([q[0] + (side ? 1 : -1) * (half - Math.abs(x) / 2), q[1], q[2]])
  return +(side !== over)
}
/** Build the hair of a person. face: Face of face.js in its rest pose. fields: { head, chest } as Field. most: strands of the nearest level. */
export function groom(who, live, fields, most = FULL) {
  const S = STYLES[who.name], face = rootFace(S, live), way = face === live ? null : r => [0, 1, 2].map(k => r.q.reduce((m, q, i) => m + r.b[i] * (live.rest[3 * q + k] - face.rest[3 * q + k]), 0)) /* how far the skin at a root is from the skin of the groom */, rnd1 = random(S.draw ?? S.seed), rnd = rnd1, frame = frameOf(face.person), share = (x, y, z) => scalp(S, x, y, z), pickR = sampler(face, frame, share, rnd), { head, chest } = fields
  const seeds = spaced(pickR, S.long ? .0155 : .0135, 6000, 400), G = seeds.length, P = POINTS, rest = new Float32Array(3 * G * P), long = new Float32Array(G), zone = new Uint8Array(G)
  seeds.forEach((r, i) => { zone[i] = zoneOf(S, ...frame.cm(r.p)); const g = S.bend ? round(short(grow(S, frame, head, chest, r.p, r.n, zone[i], rnd), frame), frame, head) : grow(S, frame, head, chest, r.p, r.n, zone[i], rnd); rest.set(g.p, 3 * P * i); long[i] = g.long })
  // A wave needs length: a lock shorter than wave[3] cm has less of it, or it looks like a curl. The strand moves by .7 + .6 of this number.
  const waved = (r, l) => S.wave[3] ? ((.7 + .6 * r) * step(S.wave[3] / 3, S.wave[3], 100 * l) - .7) / .6 : r
  const roots = spaced(pickR, S.clump[0] / 1000, 14000, 4000), C = roots.length, clumps = new Float32Array(16 * C), sides = new Uint8Array(C)
  roots.forEach((r, i) => { const q = frame.cm(r.p), blur = S.blur ?? 0, z0 = zoneOf(S, q[0] + (rnd() - .5) * (S.parted ? 0 : .6) * blur, q[1], q[2] + (rnd() - .5) * 2.4 * blur), z = byEar(S, ...q) ? 4 : z0 === 4 ? 0 : z0, near = [[9, 0], [9, 0], [9, 0]]; sides[i] = z; for (let g = 0; g < G; g++) { const s = seeds[g], d = len(along(s.p, r.p, -1)) + (zone[g] === z ? 0 : zone[g] === 4 || z === 4 ? 1 : zone[g] < 3 && z < 3 ? 1 : .012); if (d < near[2][0]) { near[2] = [d, g]; near.sort((a, b) => a[0] - b[0]) } }
    const w = near.map(([d]) => d > .9 ? 0 : 1 / (d * d + 2e-5)), sum = w[0] + w[1] + w[2] || 1; if (!w[0]) w[0] = sum
    // the side vector: at right angles to the whole path of the first guide, thus it never lies along the strand
    const o = 3 * P * near[0][1], A = k => [rest[o + 3 * k], rest[o + 3 * k + 1], rest[o + 3 * k + 2]], u = unit(along(A(P >> 2), A(0), -1)), v = unit(along(A(P - 1), A(P >> 2), -1)); let side = cross(u, v); if (len(side) < .15) side = along(cross(r.n, v), cross([0, 1, 0], v), .3); if (len(side) < .1) side = cross([.3, .2, 1], v); side = unit(side)
    // No lock hangs far below the others (cut.low, cm): a single long one reads as a rat's tail.
    const over = S.cut?.low === undefined ? 0 : Math.max(0, S.cut.low - near.reduce((m, [, g], k) => m + w[k] * frame.cm([0, 1, 2].map(q => rest[3 * (P * g + P - 1) + q]))[1], 0) / sum), all = near.reduce((m, [, g], k) => m + w[k] * long[g], 0) / sum
    clumps.set([...r.p, waved(rnd(), near.reduce((m, [, g], k) => m + w[k] * long[g], 0) / sum), near[0][1], near[1][1], near[2][1], 1 + (S.rag ?? 1) * mix(-.14, over ? 0 : .04, rnd()) - 1.2 * over / Math.max(5, 100 * all), w[0] / sum, w[1] / sum, w[2] / sum, (z === 2 ? S.fringe.pull ?? .55 : S.ends ? mix(.45, 1.15, hash(i, 7, S.seed)) : 1) * (S.sync || rnd() > .5 ? 1 : -1), ...side, mix(rnd(), clamp(.5 + .6 * noise(q[0] * .16, q[1] * .16, q[2] * .16 + S.seed)), S.sync ?? 0)], 16 * i) })
  // strands: [root from the clump root (m) xyz, clump], then 8 bytes: r0, r1, r2, r3, window start, window size, grey, length
  const N = Math.round(most * S.count * clamp(pickR.area / .052, .25, 1.15)), grid = new Map(), h = .009, key = cellKey; roots.forEach((r, i) => { const k = key(...r.p.map(v => Math.floor(v / h))); grid.has(k) ? grid.get(k).push(i) : grid.set(k, [i]) })
  // The groom leaves skin free round the ear, because hanging hair covers it. When the head lies on its side that hair falls away: more hairs close the gap. They have their own chance, thus all others stay as they are, and they take the place of the last ones, thus the count stays.
  const close = S.line.close ?? 0, rnd2 = random((S.draw ?? S.seed) + 7), pickE = close ? sampler(face, frame, (x, y, z) => Math.abs(x) > 4.4 && z < 1 ? Math.max(0, scalp(S, x, y, z, false, close) - share(x, y, z)) : 0, rnd2) : { area: 0 }, E = Math.round(N * pickE.area / (pickR.area + pickE.area)), every = E ? Math.floor(N / E) : 0, a = new Float32Array(4 * N), b = new Uint8Array(8 * N), rim = new Uint8Array(N), off = way && new Float32Array(3 * N)
  let n = 0; for (let i = 0; i < N; i++) { const more = every && i % every === every - 1, r = (more ? pickE : pickR).next(); if (!r) break; const rnd = more ? rnd2 : rnd1, side = S.parted ? beside(S, frame, r, i) : 9, c = r.p.map(v => Math.floor(v / h)); let best = 9, at = 0; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const l = grid.get(key(c[0] + x, c[1] + y, c[2] + z)); if (l) for (const j of l) { const q = roots[j].p, d = (q[0] - r.p[0]) ** 2 + (q[1] - r.p[1]) ** 2 + (q[2] - r.p[2]) ** 2 + (side < 2 && sides[j] < 2 && sides[j] !== side ? .0003 : 0); if (d < best) { best = d; at = j } } } if (best > .0004) continue
    a.set([...along(r.p, roots[at].p, -1), at], 4 * n); const win = S.window ?? 1, edge = mix(2.2, S.window < .3 ? .8 : 1.15, step(.2, .95, r.w)), grey = rnd() < S.grey * mix(.75, 1.25, step(8, 0, Math.abs(frame.cm(r.p)[2] - 2))), short = 1 - (S.rag ?? 1) * (.32 * rnd() ** 2.2 + (rnd() < .07 ? .4 * rnd() : 0)), rag = rnd() < S.fly && !(S.sweep && frame.cm(r.p)[2] > 0) ? 1 : 0 /* no loose hair from the front: it would cross the face */, small = more ? mix(.05, .45, r.w * rnd()) /* fine and short, like the first hairs beside an ear */ : S.long ? mix(.04, 1, step(.05, .75, r.w)) : mix(.3, 1, step(.02, .6, r.w))
    b.set([255 * rnd(), 255 * rnd(), 255 * rnd(), rag ? 205 + 50 * rnd() : 180 * rnd(), 255 * (1 - win) * rnd() ** edge, 255 * win, grey ? 255 * mix(.4, .95, rnd() ** (S.grey < .3 ? 2 : S.grey < .7 ? 1 : .4)) : S.pale && !S.grey && frame.cm(r.p)[2] > 0 ? 190 * step(.97, .5, r.w) : 0, 255 * short * small], 8 * n); if (off) off.set(way(r), 3 * n); rim[n] = more ? 255 : 255 * step(.995, .8, r.w); if (S.ends && !more && r.w < .98 && hash(i, 11, S.seed) > step(-.12, .3, r.w - .5 - .55 * noise(frame.cm(r.p)[0] * 1.3 + 7, frame.cm(r.p)[1] * 1.3, S.seed) - .2 * noise(frame.cm(r.p)[0] * 3.4, frame.cm(r.p)[1] * 3.4, S.seed)) && frame.cm(r.p)[1] > 3 && frame.cm(r.p)[2] > 1) continue /* the front rows stand back from the line by a changing distance, and thin out */; n++ }
  const g = { who, S, frame, centre: frame.m([0, 5, 0]), G, C, N: n, rest, long, zone, clumps, a: a.subarray(0, 4 * n), b: b.subarray(0, 8 * n), rim /* how much a strand belongs to the hairline, of 255 */, head, chest, share: close ? pickR.w.map((w, i) => { w = Math.min(1, w + .8 * pickE.w[i]); return S.ends && face.rest[3 * i + 1] - frame.m([0, 3, 0])[1] > 0 && face.rest[3 * i] - frame.m([0, 0, 1])[0] > 0 ? w ** 1.5 : w }) : pickR.w, area: pickR.area, roots: seeds, off }
  const cuts = fields.cuts?.[most]; if (cuts && trim(g, cuts)) g.stored = true; else { g.cut = S.lone && { key: keyOf(g), long: Uint8Array.from({ length: n }, (_, i) => b[8 * i + 7]), kept: new Uint8Array(n) }; if (S.bend) { straight(g); unfold(g); if (fields.cloth) atCollar(g, fields.cloth) } if (g.cut) for (let i = 0; i < n; i++) { const o = 8 * i + 7; if (b[o] !== g.cut.long[i]) b[o] &= 252 } /* the file keeps 6 bits of a cut length */ if (S.lone) company(g, S.lone * most / (2 * FULL)) }
  if (off) { const w = roots.map(way); w.forEach((d, i) => d.forEach((v, k) => { clumps[16 * i + k] += v })); for (let n = 0; n < g.N; n++) for (let k = 0; k < 3; k++) g.a[4 * n + k] += off[3 * n + k] - w[g.a[4 * n + 3]][k] } // now the roots go with the skin
  return g
}

/** Colour of a fibre: absorption for red, green, blue in one radius of the fibre (Chiang 2016, d'Eon 2011), and the colour of thick hair of that kind. */
export const absorb = ([eu, pheo]) => [.419 * eu + .187 * pheo, .697 * eu + .4 * pheo, 1.37 * eu + 1.05 * pheo]
export const albedo = (sigma, b = .3) => { const k = 5.969 - .215 * b + 2.532 * b ** 2 - 10.73 * b ** 3 + 5.574 * b ** 4 + .245 * b ** 5; return sigma.map(s => Math.exp(-Math.sqrt(s) * k)) }
export const GREY = [.045, .062, .10]
/** The second pigment of a head: grey, or for a style with pale: the lighter brown near the roots of the first rows (fourth number 1). */
export const greyOf = S => S.pale && !S.grey ? [...absorb(S.melanin).map((v, i) => v * (i ? .5 : .4)), 1] /* half of the pigment, warm: faint() in hair-gpu.js */ : [...GREY, 0]

/** Movement of the guides: position based, fixed step, in the world of the body. */
export class Motion {
  /** floor: height of a level floor in the world, m; null: none. */
  floor = null
  constructor(g) { this.g = g; this.x = g.rest.slice(); this.old = g.rest.slice(); this.out = g.rest.slice(); this.owed = 0; this.time = 0; this.awake = 1; this.last = null; this.still = !(Math.max(...g.long) > .10); // short hair keeps its shape; the shader bends it in the wind
    const { rest, head, chest, G } = g, P = POINTS; this.a = new Float32Array(rest.length); this.b = new Float32Array(rest.length); this.near = new Uint16Array(4 * G)
    for (let i = 0; i < G; i++) { const l = []; for (let j = 0; j < G; j++) if (j !== i) { let d = g.zone[i] === g.zone[j] ? 0 : .05; for (const k of [0, P >> 1, P - 1]) d += Math.hypot(...[0, 1, 2].map(q => rest[3 * (i * P + k) + q] - rest[3 * (j * P + k) + q])); l.push([d, j]) } l.sort((a, b) => a[0] - b[0]); for (let q = 0; q < 4; q++) this.near[4 * i + q] = l[q]?.[1] ?? i }
    this.goal = new Float32Array(rest.length); this.goal0 = null; this.fall = new Float32Array(G * P); for (let i = 0; i < G * P; i++) if (i % P) { const o = 3 * i, d = [0, 1, 2].map(k => rest[o + k] - rest[o + k - 3]); this.fall[i] = step(.25, .85, -d[1] / (len(d) || 1)) } this.own = Float32Array.from({ length: G }, (_, i) => .55 + .9 * (Math.sin(i * 78.233) * 43758.5453 % 1 + 1) % 1); this.wait = new Uint8Array(4 * G * P); this.keep = new Float32Array(G * P); this.deep = new Float32Array(2 * G * P); for (let i = 0; i < G * P; i++) { const p = [rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]; this.deep[2 * i] = Math.min(0, head.at(...p)); this.deep[2 * i + 1] = chest ? Math.min(0, chest.at(...p)) : 0 } /* m that a point of the groom lies in the head or the chest */ this.link = new Float32Array(G * P); for (let j = 1; j < G * P; j++) this.link[j] = Math.hypot(rest[3 * j] - rest[3 * j - 3], rest[3 * j + 1] - rest[3 * j - 2], rest[3 * j + 2] - rest[3 * j - 1]); for (let i = 0; i < G * P; i++) { const x = rest[3 * i], y = rest[3 * i + 1], z = rest[3 * i + 2]; this.keep[i] = .8 * Math.max(0, Math.min(head.at(x, y, z), chest ? chest.at(x, y, z) : 1, .03)) } if (g.S.bend) this.turns() }
  /** The largest turn from one link of a guide to the next, as sine and cosine: S.bend degrees in the first 5 cm, 1.5 times that from 10 cm, and never less than in the groom. */
  turns() { const { link } = this, { rest, G, S, frame } = this.g, P = POINTS, m = this.most = new Float32Array(2 * G * P); for (let i = 0; i < G; i++) { let s = 0; for (let k = 2; k < P; k++) { const j = i * P + k, o = 3 * j, d = n => along([rest[n], rest[n + 1], rest[n + 2]], [rest[n - 3], rest[n - 2], rest[n - 1]], -1); s += link[j - 1]; const own = Math.acos(clamp(dot(unit(d(o)), unit(d(o - 3))), -1, 1)), a = Math.max(own, S.bend / 57.3 * mix(1, 1.5, step(.05, .10, s))); m[2 * j] = Math.sin(a); m[2 * j + 1] = Math.cos(a); if (k === 2) { const [X, Y, Z] = frame.cm([rest[o - 6], rest[o - 5], rest[o - 4]]); m[2 * j - 2] = 1 - step(3, 6, Y) * Math.max(step(1, 4, Z), step(6, 4, Math.abs(X - (S.part ?? 0)))); m[2 * j - 1] = Math.cos(own) } } } } // the first joint: how much it turns also at rest (not at the forehead and the parting), and the bend of the groom there
  /** H, C: rest to world of head and chest (column order of Three.js, 16 numbers). wind: m/s in the world. calm: 0 to 1. Returns true when the picture changed. */
  step(dt, H, C, wind = [0, 0, 0], calm = 0) {
    if (this.still) return false; const h = 1 / 60, W = Math.hypot(...wind) * (1 - calm), pose = [...H, ...C], most = this.last ? 3 : 1 /* the first picture has enough to do */; if (!this.last || pose.some((v, i) => Math.abs(v - this.last[i]) > 2e-5) || W > .02) this.awake = 1.2; if (!this.last) this.last = pose; if (this.awake <= 0 && calm) return false; this.awake -= dt
    const most1 = this.rests(dt, H), ease = Math.min(1, most1 / .004); if (most1 < 3e-5) { this.owed = 0; this.last = pose; return false }
    this.owed = Math.min(this.owed + dt, most * h); if (this.owed < h * .5) return false; const from = this.last, n = Math.max(1, Math.round(this.owed / h)); for (let k = 1; k <= n; k++) { const t = k / n, m = pose.map((v, i) => mix(from[i], v, t)); this.tick(h, m.slice(0, 16), m.slice(16), wind, W, calm) } this.owed = 0; this.last = pose
    if (most1 < .03) { const { x, old, out } = this, b = out.slice(); this.pull(H, C); for (let o = 0; o < x.length; o += 3) { const u = out[o] - b[o], v = out[o + 1] - b[o + 1], w = out[o + 2] - b[o + 2], f = Math.min(1, most1 / (Math.sqrt(u * u + v * v + w * w) || 1)); out[o] = b[o] + f * u; out[o + 1] = b[o + 1] + f * v; out[o + 2] = b[o + 2] + f * w; for (let q = o; q < o + 3; q++) old[q] = mix(x[q], old[q], ease) } } else this.pull(H, C); return true
  }
  /** How far (m) a point of the hair may move in one picture against the head. No limit until her head lies on the floor; then it falls with the speed of the head, so a head that creeps does not shake the hair, and one that lies still has hair that lies still. */
  rests(dt, H) {
    if (this.floor === null) return 1; const c = this.g.centre, at = q => [0, 1, 2].map(r => H[r] * c[0] + H[4 + r] * (c[1] + q) + H[8 + r] * c[2] + H[12 + r]), now = [...at(0), ...at(.12)], was = this.lay ?? now; this.lay = now
    const move = Math.max(Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]), Math.hypot(now[3] - was[3], now[4] - was[4], now[5] - was[5])) / Math.max(1, dt * 60); if (now[1] - this.floor > .3) { this.slow = 0; this.speed = move; return 1 }
    this.speed = mix(this.speed ?? move, move, .2); this.slow = this.speed > .002 ? Math.max(0, (this.slow ?? 0) - 3 * dt) : (this.slow ?? 0) + dt; return (.03 * Math.exp(-this.slow / .2) + 2 * this.speed) * Math.max(1, dt * 60)
  }
  tick(h, H, C, wind, W, calm) {
    const { g, x, old, keep, link, wait } = this, { rest, G, S, long, zone, head, chest } = g, P = POINTS, q = [0, 0, 0], T = (this.time += h), was = this.held ?? H; this.held = H
    const jump = Math.hypot(H[12] - was[12], H[13] - was[13], H[14] - was[14]) > .25
    // A head faster than 2 m/s comes from a slow picture rate, not from a neck: the excess carries the hair with it.
    if (!jump) { const move = Math.hypot(H[12] - was[12], H[13] - was[13], H[14] - was[14]) + .15 * Math.hypot(...[0, 1, 2, 4, 5, 6, 8, 9, 10].map(i => H[i] - was[i])), e = 1 - .035 / Math.max(move, .035); if (e > 0) for (const l of [x, old]) for (let o = 0; o < l.length; o += 3) { const a = l[o] - was[12], b = l[o + 1] - was[13], c = l[o + 2] - was[14], u = was[0] * a + was[1] * b + was[2] * c, v = was[4] * a + was[5] * b + was[6] * c, w = was[8] * a + was[9] * b + was[10] * c; l[o] = mix(l[o], H[0] * u + H[4] * v + H[8] * w + H[12], e); l[o + 1] = mix(l[o + 1], H[1] * u + H[5] * v + H[9] * w + H[13], e); l[o + 2] = mix(l[o + 2], H[2] * u + H[6] * v + H[10] * w + H[14], e) } }
    // The place each point wants: the groom from its root on the head, but the hanging part hangs along the gravity of the room, also when the head tilts.
    // Each piece keeps its length, thus the hair does not fold. U: the head turned upright on the shortest way.
    const goal = this.goal, fall = this.fall, D = S.move ?? {}, inner = (D.inner ?? 4.8) + 9 * calm, drag = 1.6, still = .05 * (1 - calm), hh = h * h, vx0 = -H[6], vz0 = H[4], m = 1 / Math.max(.15, 1 + H[5]), U = [0, 4, 8].flatMap(k => { const a = H[k], b = H[k + 1], c = H[k + 2], e = [-vz0 * b, vz0 * a - vx0 * c, vx0 * b], f = [-vz0 * e[1], vz0 * e[0] - vx0 * e[2], vx0 * e[1]]; return [a + e[0] + m * f[0], b + e[1] + m * f[1], c + e[2] + m * f[2]] })
    const m0 = g.centre, mx = H[0] * m0[0] + H[4] * m0[1] + H[8] * m0[2] + H[12], mz = H[2] * m0[0] + H[6] * m0[1] + H[10] * m0[2] + H[14] // the middle of the head on the floor
    const first = !this.goal0; if (first) this.goal0 = new Float32Array(goal.length); else this.goal0.set(goal); const goal0 = this.goal0
    for (let i = 0; i < G; i++) for (let k = 0; k < P; k++) { const j = i * P + k, o = 3 * j, a = rest[o], b = rest[o + 1], c = rest[o + 2]; if (!k) { goal[o] = H[0] * a + H[4] * b + H[8] * c + H[12]; goal[o + 1] = H[1] * a + H[5] * b + H[9] * c + H[13]; goal[o + 2] = H[2] * a + H[6] * b + H[10] * c + H[14]; continue }
      const u = a - rest[o - 3], v = b - rest[o - 2], w = c - rest[o - 1], f = fall[j], e = 1 - f; let x1 = e * (H[0] * u + H[4] * v + H[8] * w) + f * (U[0] * u + U[3] * v + U[6] * w), y1 = e * (H[1] * u + H[5] * v + H[9] * w) + f * (U[1] * u + U[4] * v + U[7] * w), z1 = e * (H[2] * u + H[6] * v + H[10] * w) + f * (U[2] * u + U[5] * v + U[8] * w); const n = link[j] / (Math.sqrt(x1 * x1 + y1 * y1 + z1 * z1) || 1); goal[o] = goal[o - 3] + x1 * n; goal[o + 1] = goal[o - 2] + y1 * n; goal[o + 2] = goal[o - 1] + z1 * n
      // a tilted head: hair that would fall through it drapes over it
      if (H[5] < .985 && k > 1) for (let r = 0; r < 2; r++) { const ux = goal[o] - H[12], uy = goal[o + 1] - H[13], uz = goal[o + 2] - H[14], d = Math.min(keep[j], .008) - head.at(H[0] * ux + H[1] * uy + H[2] * uz, H[4] * ux + H[5] * uy + H[6] * uz, H[8] * ux + H[9] * uy + H[10] * uz, q); if (d <= 0) break; const p = o - 3, X = goal[o] + d * (H[0] * q[0] + H[4] * q[1] + H[8] * q[2]) - goal[p], Y = goal[o + 1] + d * (H[1] * q[0] + H[5] * q[1] + H[9] * q[2]) - goal[p + 1], Z = goal[o + 2] + d * (H[2] * q[0] + H[6] * q[1] + H[10] * q[2]) - goal[p + 2], l = link[j] / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); goal[o] = goal[p] + X * l; goal[o + 1] = goal[p + 1] + Y * l; goal[o + 2] = goal[p + 2] + Z * l }
      // on the floor the rest of a lock lies flat and goes away from the head
      if (this.floor !== null && k > 1) { const lie = this.floor + .003 + .012 * this.own[i]; if (goal[o + 1] < lie) { const p = o - 3, dy = clamp(lie - goal[p + 1], -.98 * link[j], .98 * link[j]), cx = goal[p] - mx, cz = goal[p + 2] - mz, far = Math.hypot(cx, cz) || 1, X = goal[o] - goal[p] + .4 * link[j] * cx / far, Z = goal[o + 2] - goal[p + 2] + .4 * link[j] * cz / far, l = Math.sqrt(link[j] ** 2 - dy * dy) / (Math.hypot(X, Z) || 1); goal[o] = goal[p] + X * l; goal[o + 1] = goal[p + 1] + dy; goal[o + 2] = goal[p + 2] + Z * l } } }
    if (first) goal0.set(goal)
    for (let i = 0; i < G; i++) {
      // a hanging chain: first frequency 1.2 sqrt(g / length); the pull is strongest at the root, which carries all the weight. Each lock has its own mass.
      const w1 = (D.pull ?? 1.4) * mix(2.2, 1, step(.14, .24, long[i])) * 9.81 / Math.max(.05, long[i] - .10 * step(.14, .24, long[i])) * this.own[i], s1 = Math.sin(T * 1.1 + this.own[i] * 40), s2 = Math.sin(T * .83 + this.own[i] * 60)
      for (let k = 0; k < P; k++) { const j = i * P + k, o = 3 * j, a = rest[o], b = rest[o + 1], c = rest[o + 2], X = goal[o], Y = goal[o + 1], Z = goal[o + 2]; if (k < 2 || jump) { x[o] = old[o] = X; x[o + 1] = old[o + 1] = Y; x[o + 2] = old[o + 2] = Z; continue }
        const t = k / (P - 1), Ux = X - goal0[o], Uy = Y - goal0[o + 1], Uz = Z - goal0[o + 2]
        let vx = x[o] - old[o], vy = x[o + 1] - old[o + 1], vz = x[o + 2] - old[o + 2]; old[o] = x[o]; old[o + 1] = x[o + 1]; old[o + 2] = x[o + 2]
        // friction between hairs slows the move against the head; air slows the move against the room, more at the loose ends
        const f = inner * h, r = drag * (.4 + 1.2 * t) * h, gust = W ? .55 + .45 * Math.sin(T * 2.3 + a * 9 + c * 7) + .35 * Math.sin(T * 5.9 + b * 21) : 0, ax = wind[0] * gust * (1 - calm) + still * s1, az = wind[2] * gust * (1 - calm) + still * s2, ay = (wind[1] + .12 * W * Math.sin(T * 4.1 + a * 9)) * gust * (1 - calm)
        vx = (vx + f * Ux + r * ax * h) / (1 + f + r); vy = (vy + f * Uy + r * ay * h) / (1 + f + r); vz = (vz + f * Uz + r * az * h) / (1 + f + r)
        const e = w1 * (1 + (D.root ?? 5) * (1 - t) ** 2) * hh, s0 = 1 / (1 + e); x[o] = (x[o] + vx + e * X) * s0; x[o + 1] = (x[o + 1] + vy + e * Y) * s0; x[o + 2] = (x[o + 2] + vz + e * Z) * s0 }
      if (jump) { wait.fill(0); continue }
      // bending stiffness against the bend of the groom, then length, from the root to the end; the pair shares the correction, thus the end pulls back on the middle
      for (let r = 0; r < 3; r++) for (let k = 2; k < P; k++) { const o = 3 * (i * P + k), p = o - 3
        if (!r) { const m = D.bend ?? .05; for (let q = 0; q < 3; q++) x[o + q] += m * (x[p + q] + goal[o + q] - goal[p + q] - x[o + q]) }
        const dx = x[o] - x[p], dy = x[o + 1] - x[p + 1], dz = x[o + 2] - x[p + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, s = link[o / 3] / l - 1, up = k > 2 ? .45 * s : 0, dn = k > 2 ? .55 * s : s; x[p] -= up * dx; x[p + 1] -= up * dy; x[p + 2] -= up * dz; x[o] += dn * dx; x[o + 1] += dn * dy; x[o + 2] += dn * dz }
      // contact with the head, then with neck, shoulders and clothes, each in its own frame; a touching hair rubs
      for (let k = 2; k < P; k++) { const j = i * P + k, o = 3 * j; for (let b2 = 0; b2 < (chest ? 2 : 1); b2++) { const n = 4 * j + b2; if (wait[n] && !jump) { wait[n]--; continue } const M = b2 ? C : H, f = b2 ? chest : head, ux = x[o] - M[12], uy = x[o + 1] - M[13], uz = x[o + 2] - M[14], d = f.at(M[0] * ux + M[1] * uy + M[2] * uz, M[4] * ux + M[5] * uy + M[6] * uz, M[8] * ux + M[9] * uy + M[10] * uz, q), miss = Math.min(keep[j], b2 ? .006 : 1) - d; wait[n] = clamp(-miss / .012, 0, 5); if (miss > 0) { const s = Math.min(miss, .02), z = .15; x[o] += s * (M[0] * q[0] + M[4] * q[1] + M[8] * q[2]); x[o + 1] += s * (M[1] * q[0] + M[5] * q[1] + M[9] * q[2]); x[o + 2] += s * (M[2] * q[0] + M[6] * q[1] + M[10] * q[2]); old[o] = mix(old[o], x[o], z); old[o + 1] = mix(old[o + 1], x[o + 1], z); old[o + 2] = mix(old[o + 2], x[o + 2], z) } }
        // hair lies on the floor, lock on lock, and rubs there
        if (this.floor !== null) { const up = this.floor + .002 + .012 * this.own[i] - x[o + 1]; if (up > 0) { x[o + 1] += up; old[o + 1] = x[o + 1]; old[o] = mix(old[o], x[o], .7); old[o + 2] = mix(old[o + 2], x[o + 2], .7) } } }
    }
  }
  /** The guides in the frame of the head, for the picture. Hairs rub on their neighbours: each move is a mean with the four nearest guides and with the points beside it; then length and contact again. */
  pull(H, C) { const { x, out, near, a: A, b: B, link, wait, most } = this, { rest, G, head, chest } = this.g, P = POINTS, W = 3 * P, q = [0, 0, 0]
    for (let o = 0; o < x.length; o += 3) { const a = x[o] - H[12], b = x[o + 1] - H[13], c = x[o + 2] - H[14]; A[o] = H[0] * a + H[1] * b + H[2] * c - rest[o]; A[o + 1] = H[4] * a + H[5] * b + H[6] * c - rest[o + 1]; A[o + 2] = H[8] * a + H[9] * b + H[10] * c - rest[o + 2] }
    for (let i = 0; i < G; i++) for (let k = 0; k < W; k++) { const o = i * W + k; B[o] = .64 * A[o]; for (let q = 0; q < 4; q++) B[o] += .09 * A[near[4 * i + q] * W + k] }
    for (let r = 0; r < 2; r++) for (let i = 0; i < G; i++) { const o = i * W; for (let q = 0; q < 3; q++) { let was = B[o + q]; B[o + q] = B[o + 3 + q] = was = 0; for (let k = 2; k < P; k++) { const j = o + 3 * k + q, now = B[j], next = k < P - 1 ? B[j + 3] : now; B[j] = .5 * now + .25 * (was + next); was = now } } }
    const tilt = H[5] < .985 // then the mean over near guides can lie far from each of them
    // head to chest
    const R = [0, 1, 2].flatMap(c => [0, 1, 2].map(r => C[4 * r] * H[4 * c] + C[4 * r + 1] * H[4 * c + 1] + C[4 * r + 2] * H[4 * c + 2])), t = [0, 1, 2].map(r => C[4 * r] * (H[12] - C[12]) + C[4 * r + 1] * (H[13] - C[13]) + C[4 * r + 2] * (H[14] - C[14]))
    for (let i = 0; i < G; i++) for (let k = 0, owed = 0, want = 0, off = [0, 0, 0]; k < P; k++) { const o = 3 * (i * P + k); want = k > 1 ? link[o / 3] + clamp(owed, -.5 * link[o / 3], .5 * link[o / 3]) : 0; let a = rest[o] + B[o], b = rest[o + 1] + B[o + 1], c = rest[o + 2] + B[o + 2]; const a0 = a, b0 = b, c0 = c; if (most && k > 1) { a += off[0]; b += off[1]; c += off[2] }
      // a hair bends where it leaves the skin, and there the bend does not show: the first link takes three quarters of the turn, and what it moved goes on to the next points and fades (off)
      if (most && k === 1) { const u = [a - out[o - 3], b - out[o - 2], c - out[o - 1]], v = [0, 1, 2].map(q => rest[o + 3 + q] + B[o + 3 + q] - [a, b, c][q]), l = link[o / 3], s = unit(u), z = unit(v), d = unit(along(s, z, 3 * Math.max(most[2 * o / 3], step(0, .25, most[2 * o / 3 + 1] - dot(s, z))))); a = out[o - 3] + l * d[0]; b = out[o - 2] + l * d[1]; c = out[o - 1] + l * d[2]; const e = Math.min(this.keep[o / 3], .004) - head.at(a, b, c, q); if (e > 0) { a += e * q[0]; b += e * q[1]; c += e * q[2] } }
      if (k > 1) for (let z = 0; z < 4; z++) { const px = out[o - 3], py = out[o - 2], pz = out[o - 1], s = want / (Math.sqrt((a - px) ** 2 + (b - py) ** 2 + (c - pz) ** 2) || 1); a = px + (a - px) * s; b = py + (b - py) * s; c = pz + (c - pz) * s; if (most) { const ux = px - out[o - 6], uy = py - out[o - 5], uz = pz - out[o - 4], n = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1), dx = a - px, dy = b - py, dz = c - pz, along = (ux * dx + uy * dy + uz * dz) * n, cs = most[2 * o / 3 + 1]; if (along < cs * want) { const sn = most[2 * o / 3], ex = dx - along * n * ux, ey = dy - along * n * uy, ez = dz - along * n * uz, f = sn * want / (Math.sqrt(ex * ex + ey * ey + ez * ez) || 1), g2 = cs * want * n; a = px + g2 * ux + f * ex; b = py + g2 * uy + f * ey; c = pz + g2 * uz + f * ez } }
        if (z > 2) break; let hit = 0
        const own = Math.min(this.keep[o / 3], .004), n = 4 * o / 3; let d = wait[n] && !tilt ? 0 : own - head.at(a, b, c, q); if (d > 0) { hit = 1; a += d * q[0]; b += d * q[1]; c += d * q[2] }
        if (chest && (tilt || !wait[n + 1])) { d = own - chest.at(R[0] * a + R[3] * b + R[6] * c + t[0], R[1] * a + R[4] * b + R[7] * c + t[1], R[2] * a + R[5] * b + R[8] * c + t[2], q); if (d > 0) { hit = 1; d = Math.min(d, .02); a += d * (R[0] * q[0] + R[1] * q[1] + R[2] * q[2]); b += d * (R[3] * q[0] + R[4] * q[1] + R[5] * q[2]); c += d * (R[6] * q[0] + R[7] * q[1] + R[8] * q[2]) } } if (!hit) break }
      if (k > 1) for (let z = 0; z < 8; z++) { const d = this.deep[2 * o / 3] - (most ? .0042 : .0045) - head.at(a, b, c, q); if (d <= 0) break; a += d * q[0]; b += d * q[1]; c += d * q[2] // no point stays deep in the head: this goes before length
        if (z < 6) { const px = out[o - 3], py = out[o - 2], pz = out[o - 1], s = want / (Math.sqrt((a - px) ** 2 + (b - py) ** 2 + (c - pz) ** 2) || 1); a = px + (a - px) * s; b = py + (b - py) * s; c = pz + (c - pz) * s } }
      if (chest && k > 1) { const d = this.deep[2 * o / 3 + 1] - .005 - chest.at(R[0] * a + R[3] * b + R[6] * c + t[0], R[1] * a + R[4] * b + R[7] * c + t[1], R[2] * a + R[5] * b + R[8] * c + t[2], q); if (d > 0) { a += d * (R[0] * q[0] + R[1] * q[1] + R[2] * q[2]); b += d * (R[3] * q[0] + R[4] * q[1] + R[5] * q[2]); c += d * (R[6] * q[0] + R[7] * q[1] + R[8] * q[2]) } }
      if (this.floor !== null && k > 1) { const d = this.floor + .002 + .010 * this.own[i] - (H[1] * a + H[5] * b + H[9] * c + H[13]); if (d > 0) { a += d * H[1]; b += d * H[5]; c += d * H[9] } }
      out[o] = a; out[o + 1] = b; out[o + 2] = c; if (most) { off = [a - a0, b - b0, c - c0].map(v => .65 * v) } if (k > 1 || k && most) owed += link[o / 3] - Math.sqrt((a - out[o - 3]) ** 2 + (b - out[o - 2]) ** 2 + (c - out[o - 1]) ** 2) } } // a length that contact took goes to the next piece
}

/** How much light reaches each place in and near the hair: a small volume in the frame of the head. Red: first light, green: second light, blue: sky, alpha: hair density. */
export class Volume {
  constructor(g, h = .012) {
    const lo = [9, 9, 9], hi = [-9, -9, -9], { rest, head } = g; for (let i = 0; i < rest.length; i++) { lo[i % 3] = Math.min(lo[i % 3], rest[i]); hi[i % 3] = Math.max(hi[i % 3], rest[i]) } for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k] - .02, head.lo[k]); hi[k] = Math.max(hi[k] + .02, head.lo[k] + head.h * (head.n[k] - 1)) }
    const n = this.n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h) + 1), N = n[0] * n[1] * n[2]; Object.assign(this, { g, h, lo, size: n.map(v => v * h), N, data: new Uint8Array(4 * N).fill(255), sigma: new Float32Array(N), solid: new Float32Array(N), tau: new Float32Array(N), sum: new Float32Array(N), dirs: [null, null], fresh: false, left: new Float32Array(2 * POINTS).fill(1) }); if (g.S.ends) { const w = Float32Array.from({ length: g.N }, (_, i) => g.b[8 * i + 7] / 255 * g.clumps[16 * g.a[4 * i + 3] + 7]).sort(); let i = 0; for (let k = 0; k < 2 * POINTS - 2; k++) { while (i < g.N && w[i] < (k + .5) / (2 * POINTS - 2)) i++; this.left[k] = 1 - i / g.N } }
    for (let k = 0, o = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++, o++) { const p = [lo[0] + i * h, lo[1] + j * h, lo[2] + k * h], out = p.some((v, a) => v < head.lo[a] - 1e-6 || v > head.lo[a] + head.h * (head.n[a] - 1)); this.solid[o] = out ? 0 : 420 * step(-.003, -.012, head.at(...p)) }
  }
  /** Hair length in each cell from the guides, less at the ends, where many strands stop before their lock (left). real: hairs on the whole head, thick: diameter (m). */
  fill(guides, real = 95000, thick = 7e-5) {
    const { g, n, h, lo, sigma, solid, N } = this, P = POINTS, per = real * g.S.count * clamp(g.area / .052, .1, 1.2) / g.G * thick / h ** 3, raw = this.tau.fill(0), Y = n[0], Z = n[0] * n[1]
    for (let i = 0; i < g.G; i++) for (let k = 0; k < P - 1; k++) { const o = 3 * (i * P + k), L = g.long[i] / (P - 1) * per * .5; for (const t of [.25, .75]) { const l = L * this.left[2 * k + (t > .5)]; const a = clamp((mix(guides[o], guides[o + 3], t) - lo[0]) / h, 0, n[0] - 1.01), b = clamp((mix(guides[o + 1], guides[o + 4], t) - lo[1]) / h, 0, n[1] - 1.01), c = clamp((mix(guides[o + 2], guides[o + 5], t) - lo[2]) / h, 0, n[2] - 1.01), x = a | 0, y = b | 0, z = c | 0, u = a - x, v = b - y, w = c - z, q = x + Y * y + Z * z
      raw[q] += l * (1 - u) * (1 - v) * (1 - w); raw[q + 1] += l * u * (1 - v) * (1 - w); raw[q + Y] += l * (1 - u) * v * (1 - w); raw[q + Y + 1] += l * u * v * (1 - w); raw[q + Z] += l * (1 - u) * (1 - v) * w; raw[q + Z + 1] += l * u * (1 - v) * w; raw[q + Z + Y] += l * (1 - u) * v * w; raw[q + Z + Y + 1] += l * u * v * w } }
    for (let o = 0; o < N; o++) { const s = raw[o] * .4 + .1 * ((raw[o - 1] || 0) + (raw[o + 1] || 0) + (raw[o - Y] || 0) + (raw[o + Y] || 0) + (raw[o - Z] || 0) + (raw[o + Z] || 0)); sigma[o] = Math.min(600, s); this.data[4 * o + 3] = Math.min(255, s * .4) }
    this.fresh = false
  }
  /** Depth (hairs in the way) towards one light, one slice after the other. */
  sweep(d) {
    const { n, h, sigma, solid, tau } = this, a = Math.abs(d[0]) > Math.abs(d[1]) ? Math.abs(d[0]) > Math.abs(d[2]) ? 0 : 2 : Math.abs(d[1]) > Math.abs(d[2]) ? 1 : 2, b = (a + 1) % 3, c = (a + 2) % 3, st = [1, n[0], n[0] * n[1]], up = d[a] > 0 ? 1 : -1, db = d[b] / Math.abs(d[a]), dc = d[c] / Math.abs(d[a]), l = h / Math.abs(d[a])
    for (let i = up > 0 ? n[a] - 1 : 0; i >= 0 && i < n[a]; i -= up) { const pi = i + up, open = pi < 0 || pi >= n[a]; for (let k = 0; k < n[c]; k++) for (let j = 0; j < n[b]; j++) { const o = i * st[a] + j * st[b] + k * st[c]; if (open) { tau[o] = 0; continue } const y = j + db, z = k + dc; if (y < 0 || z < 0 || y > n[b] - 1 || z > n[c] - 1) { tau[o] = 0; continue } const y0 = Math.min(y | 0, n[b] - 2), z0 = Math.min(z | 0, n[c] - 2), u = y - y0, v = z - z0, q = pi * st[a] + y0 * st[b] + z0 * st[c], f = m => tau[m] + (sigma[m] + solid[m]) * l; tau[o] = (f(q) * (1 - u) + f(q + st[b]) * u) * (1 - v) + (f(q + st[c]) * (1 - u) + f(q + st[b] + st[c]) * u) * v } } return tau
  }
  /** lights: directions to the lights in the frame of the head. The first call does all; later at most two directions in a call, so that a moving head costs little in each frame.
   *  Returns true when the data changed. */
  light(lights) {
    const same = (a, b) => a && b && dot(a, b) > .998, { N, data, sum } = this; let left = this.lit ? 2 : 99, changed = false; if (!this.fresh) { this.fresh = true; this.age = [1, 1]; if (!(this.sky < SKY.length)) { this.sky = 0; sum.fill(0) } }
    for (const i of [0, 1]) if (left && lights[i] && (this.age[i] || !same(this.dirs[i], lights[i]))) { const t = this.sweep(lights[i]); for (let o = 0; o < N; o++) data[4 * o + i] = 255 * Math.exp(-.1 * t[o]); this.dirs[i] = [...lights[i]]; this.age[i] = 0; changed = true; left-- }
    while (left && this.sky < SKY.length) { const [w, ...d] = SKY[this.sky], t = this.sweep(unit(d)); for (let o = 0; o < N; o++) sum[o] += w * Math.exp(-.1 * t[o]); left--; if (++this.sky === SKY.length) { for (let o = 0; o < N; o++) data[4 * o + 2] = 255 * sum[o]; changed = true } }
    this.lit = true; return changed
  }
}
const SKY = [[.24, 0, 1, .1], [.15, .7, .6, .1], [.13, -.7, .6, .1], [.13, .1, .55, .8], [.13, .1, .55, -.8], [.10, .9, -.3, .1], [.06, 0, -.35, .9], [.06, 0, -.35, -.9]] // share and direction; choice
/** How much hair grows at the nearest place of the head, 0 to 1: a function for shell(). */
export const hairOver = ({ S, frame }) => p => scalp(S, ...frame.cm(p), false, S.line.close ?? 0)
/** The distance field of the head as RGBA8: direction out (0 to 1 for -1 to 1), then distance (0 to 1 for -32 to 32 mm). hairy: hairOver(g); then the direction is up to half as long where the nearest place of the head has hair. */
export function shell({ n, v, lo, h }, hairy) { const d = new Uint8Array(4 * v.length), [X, Y, Z] = n, id = (i, j, k) => Math.min(X - 1, Math.max(0, i)) + X * (Math.min(Y - 1, Math.max(0, j)) + Y * Math.min(Z - 1, Math.max(0, k))); for (let k = 0, o = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++, o++) { const g = [v[id(i + 1, j, k)] - v[id(i - 1, j, k)], v[id(i, j + 1, k)] - v[id(i, j - 1, k)], v[id(i, j, k + 1)] - v[id(i, j, k - 1)]], l = Math.hypot(...g) || 1, e = 127.5 * (hairy ? 1 - .5 * hairy([i, j, k].map((q, a) => lo[a] + h * q - g[a] / l * v[o] * .00025)) : 1); d.set([...g.map(q => 127.5 + e * q / l), 127.5 + v[o]], 4 * o) } return d }
