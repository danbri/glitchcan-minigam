// The old apple trees of the orchard: corners of wood, leaves and fruit from src/engine/apple-tree.js, and their WGSL. No picture files, no alpha test, no discard.
// Four levels: 0 the tree at the person (each leaf), 1 the next trees (fewer and larger leaves), 2 the trees far away, 3 those more than 15 m away. Record: docs/orchard-trees.md.
//   orchardTrees(list, options) -> { still, near, limbs, fruit, trees, stats }: `still` is for a stored picture; `near` is the bough at the person, for each picture.
//   Corners have 36 bytes (CORNER, for a vertex buffer); plain(mesh) gives the twelve numbers of orchard-ground.js.
import { applePoint } from '../engine/apple.js'
import { KIND, PERSON, PLACES, ROW, growAppleTree, leafTable, random, relight } from '../engine/apple-tree.js'
const { PI, cos, sin, sqrt, min, max, abs, floor, round, exp } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c)
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
const norm = (d) => { const l = hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l] }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const s8 = (v) => round(clamp(v, -1, 1) * 127), u8 = (v) => round(clamp(v) * 255), s16 = (v) => round(clamp(v, -1, 1) * 32767)
/** Materials, as in orchard-ground.js. The stalk of a wished apple has its own number in the near part. */
export const BARK = 1, LEAF = 2, APPLE = 3, STALK = 4
/** Bark coordinates in the four shorts: place in the section of the wood and radius to WIDE metres, length along the wood to LONG metres. The shader has the same numbers. */
export const WIDE = 0.5, LONG = 14
/** Layout of one corner. 0 place · 1 normal, w: how much a pull moves it · 2 colour as on a screen, w: material + 8 * group · 3 coordinates on the thing · 4 sun, sky, young wood or age, free · 5 wind: bough, its phase, shoot, its phase. */
export const CORNER = { arrayStride: 36, attributes: [['float32x3', 0], ['snorm8x4', 12], ['unorm8x4', 16], ['snorm16x4', 20], ['unorm8x4', 28], ['unorm8x4', 32]].map(([format, offset], shaderLocation) => ({ shaderLocation, format, offset })) }

// ---------- wind: how far each node goes with its bough and with its shoot. Both start at zero where the bough or the shoot starts, so nothing tears.
/** m at the value 1 */
export const SWAY = { bough: 0.075, shoot: 0.05 }
/** still: only the wished limbs move, because the rest of the tree is in a stored picture. */
export function windOf(tree, still = false) {
  const { wood } = tree, n = wood.count, bough = new Float32Array(n), shoot = new Float32Array(n), a = new Float32Array(n), b = new Float32Array(n), near = nearOf(tree), hash = (i, k) => { const v = sin((i + 1) * 12.9898 * k + tree.seed) * 43758.5453; return v - floor(v) }
  for (let i = 1; i < n; i++) {
    const p = wood.parent[i], l = hypot(wood.x[i] - wood.x[p], wood.y[i] - wood.y[p], wood.z[i] - wood.z[p]), w = wood.radius[i]
    if (!wood.kind[i] || (still && !near[i])) continue
    bough[i] = min(1, bough[p] + (l * 0.0045) / (w + 0.004)); a[i] = a[p] || 0.02 + 0.96 * hash(wood.axis[i], 1)
    if (wood.order[i] > 1 && !(still && wood.radius[i] > 0.012)) { shoot[i] = min(1, shoot[p] + (l * 0.003) / (w + 0.002)); b[i] = b[p] || 0.02 + 0.96 * hash(wood.axis[i], 2) }
  }
  return { bough, shoot, a, b }
}
/** The wood that belongs to the near part: the wished limbs and all that grows on them. */
export function nearOf(tree) { const { wood } = tree, near = new Uint8Array(wood.count); for (let i = 1; i < wood.count; i++) near[i] = wood.kind[i] === KIND.wished || near[wood.parent[i]] ? 1 : 0; return near }
/** Which wished apple moves this node when a hand pulls it, and how much: the bent line of a beam that is held at its thick end. */
export function pullsOf(tree) {
  const { wood, apples } = tree, group = new Uint8Array(wood.count), weight = new Float32Array(wood.count)
  for (const w of apples) {
    if (w.wish < 0 || w.missed) continue
    const line = [w.node], far = [0]
    for (let j = w.node; j !== w.rootNode; j = wood.parent[j]) { const p = wood.parent[j]; line.push(p); far.push(far.at(-1) + hypot(wood.x[p] - wood.x[j], wood.y[p] - wood.y[j], wood.z[p] - wood.z[j])) }
    line.forEach((j, k) => { const u = 1 - far[k] / (far.at(-1) || 1), v = (u * u * (3 - u)) / 2; if (v > 0) { weight[j] = v; group[j] = w.wish + 1 } })
  }
  for (let i = 1; i < wood.count; i++) { const p = wood.parent[i]; if (!group[i] && group[p]) { group[i] = group[p]; weight[i] = weight[p] } }
  return { group, weight }
}

/** A list of corners and triangles that grows. The corners go through `frame`: turn round the vertical, mirror, size, place. */
export function mesh(corners = 4096) {
  const S = CORNER.arrayStride; let bytes = new ArrayBuffer(corners * S), f = new Float32Array(bytes), i8 = new Int8Array(bytes), b8 = new Uint8Array(bytes), i16 = new Int16Array(bytes), n = 0, index = new Uint32Array(corners * 3), t = 0, c = 1, s = 0, m = 1, k = 1, ox = 0, oy = 0, oz = 0
  return {
    get count() { return n }, get triangles() { return t / 3 }, get vertices() { return new Uint8Array(bytes, 0, n * S) }, get indices() { return index.subarray(0, t) },
    frame({ turn = 0, mirror = false, size = 1, at = [0, 0, 0] } = {}) { c = cos(turn); s = sin(turn); m = mirror ? -1 : 1; k = size; [ox, oy, oz] = at },
    corner(x, y, z, nx, ny, nz, weight, kind, r, g, b, q0, q1, q2, q3, sun, sky, age, b0, b1, b2, b3) {
      if ((n + 1) * S > bytes.byteLength) { const more = new ArrayBuffer(bytes.byteLength * 2); new Uint8Array(more).set(b8); bytes = more; f = new Float32Array(bytes); i8 = new Int8Array(bytes); b8 = new Uint8Array(bytes); i16 = new Int16Array(bytes) }
      const o = n * S, p = o >> 2, h = (o >> 1) + 10; z *= m; nz *= m
      f[p] = ox + k * (c * x + s * z); f[p + 1] = oy + k * y; f[p + 2] = oz + k * (c * z - s * x); i8[o + 12] = s8(c * nx + s * nz); i8[o + 13] = s8(ny); i8[o + 14] = s8(c * nz - s * nx); i8[o + 15] = s8(weight)
      b8[o + 16] = u8(r); b8[o + 17] = u8(g); b8[o + 18] = u8(b); b8[o + 19] = kind; i16[h] = s16(q0); i16[h + 1] = s16(q1); i16[h + 2] = s16(q2); i16[h + 3] = s16(q3)
      b8[o + 28] = u8(sun); b8[o + 29] = u8(sky); b8[o + 30] = u8(age); b8[o + 31] = 0; b8[o + 32] = u8(b0); b8[o + 33] = u8(b1); b8[o + 34] = u8(b2); b8[o + 35] = u8(b3)
      return n++
    },
    tri(a, b, d) { if (t + 3 > index.length) { const more = new Uint32Array(index.length * 2); more.set(index); index = more } index[t++] = a; if (m > 0) { index[t++] = b; index[t++] = d } else { index[t++] = d; index[t++] = b } },
  }
}

// ---------- wood
const SIDES = [(r) => (r > 0.09 ? 17 : r > 0.05 ? 11 : r > 0.028 ? 7 : r > 0.015 ? 5 : r > 0.008 ? 4 : 3), (r) => (r > 0.09 ? 8 : r > 0.04 ? 6 : r > 0.02 ? 4 : 3), (r) => (r > 0.07 ? 5 : r > 0.045 ? 4 : 3), (r) => (r > 0.07 ? 4 : 3)]
const APART = [(r) => (r > 0.05 ? 0 : r > 0.006 ? 0.1 : 0.3), (r) => (r > 0.05 ? 0.12 : r > 0.015 ? 0.19 : 0.3), (r) => (r > 0.05 ? 0.32 : 0.6), (r) => (r > 0.05 ? 0.45 : 0.9)] // m between rings
const LEAST = [0, 0.0072, 0.013, 0.021] // axes that are thinner than this at their start are left out
// "Young" of the wood: below 0.8 bark that becomes smooth and red-brown; 0.9 a face cut by the saw; 1 the dark inside of a hollow.
const CUT = 0.9, HOLLOW = 1
/** Tubes along all axes of the tree, the roots, the cuts of the saw and the spurs. to(near): the mesh for the near part or for the rest. */
export function addWood(tree, level, to, facts, focus = [0.45, 1.4, 0.15]) {
  const { wood, spurs, scars } = tree, n = wood.count, { wind, pull, near } = facts, R = random(tree.seed + 31), ground = tree.at[1]
  const at = (i) => [wood.x[i], wood.y[i], wood.z[i]], onward = new Int32Array(n).fill(-1), starts = [], perp = (d) => norm(cross(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
  for (let i = 1; i < n; i++) if (wood.axis[i] === wood.axis[wood.parent[i]]) onward[wood.parent[i]] = i; else starts.push(i)
  const phase = [R.range(0, 6), R.range(0, 6), R.range(0, 6), R.range(0, 6)], oval = R.range(0.07, 0.15), twist = R.range(0.9, 2.2) * (R.u() < 0.5 ? -1 : 1), burrs = Array.from({ length: 5 }, () => [R.range(-PI, PI), R.range(0.25, tree.stem + 0.1), R.range(0.05, 0.11), R.range(0.12, 0.3)]), tone = R.vary(0.05)
  // The trunk swells below each limb, on the side of that limb.
  const swell = starts.filter((i) => !wood.kind[wood.parent[i]] && wood.radius[i] > 0.02).map((i) => { let e = i; for (let k = 0; k < 3 && onward[e] >= 0; k++) e = onward[e]; const d = norm([wood.x[e] - wood.x[wood.parent[i]], 0, wood.z[e] - wood.z[wood.parent[i]]]); return [d[0], d[2], wood.y[wood.parent[i]] - ground, min(1.1, wood.radius[i] / wood.radius[wood.parent[i]])] })
  const carries = new Float32Array(n); for (const i of starts) carries[wood.parent[i]] = max(carries[wood.parent[i]], wood.radius[i])
  let out = to(false), shut = 1
  const vertex = (x, y, z, mx, my, mz, cx, cy, along, r, i, young) => { const w = young < 0.85 ? min(1, young * 1.3) : 0; return out.corner(x, y, z, mx, my, mz, pull.weight[i], BARK + 8 * pull.group[i], 0.415 + tone - 0.02 * w, 0.385 + tone - 0.1 * w, 0.345 + tone - 0.12 * w, cx / WIDE, cy / WIDE, along / LONG, r / WIDE, wood.sun[i], wood.lit[i] * shut, young, wind.bough[i], wind.a[i], wind.shoot[i], wind.b[i]) }
  const youngOf = (i) => (wood.kind[i] ? 0.8 * clamp(1 - (wood.radius[i] - 0.0015) / 0.007) : 0)
  /** Shape of thick wood against a round tube at the angle a: oval, flutes that turn slowly round, burrs, the graft and the start of the roots. */
  function shape(a, along, y, trunk, dx = 0, dz = 0) {
    const t = a + (trunk ? twist * along : 0.8 * along)
    let q = 1 + (trunk ? oval : 0.05) * sin(2 * t + phase[2]) + 0.05 * sin(3 * t + phase[0]) + 0.035 * sin(5 * t + phase[1]) + 0.03 * sin(a * 2 + along * 9 + phase[3])
    if (trunk) {
      for (const [b, h, size, high] of burrs) { const d = abs(((((a - b) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI) * 0.13; q += high * exp(-(d * d + (y - h) ** 2) / (size * size)) }
      q += 0.13 * exp(-(((y - 0.17) / 0.06) ** 2)) * (1 + 0.5 * sin(a + phase[1])) + exp(-max(0, y) / 0.09) * (0.2 + 0.42 * max(0, sin(5 * a + phase[0])) ** 1.5)
      for (const [x, z, h, k] of swell) { const c = dx * x + dz * z; if (c > 0) { const t = clamp((y - h + 0.3) / 0.34); q += 0.2 * k * c * c * t * t * (3 - 2 * t) } }
    }
    return q
  }
  function ring(p, d, u, r, along, i, sides, lumpy, young = youngOf(i)) {
    const v = cross(d, u), first = out.count, trunk = !wood.kind[i] && !young, y = p[1] - ground
    for (let k = 0; k < sides; k++) {
      const a = (2 * PI * k) / sides, c = cos(a), s = sin(a), sq = (b, up = 0) => { const e = cos(b), f = sin(b); return shape(b, along + up, y + up, trunk, u[0] * e + v[0] * f, u[2] * e + v[2] * f) }
      const q = lumpy ? sq(a) : 1, tilt = lumpy ? (sq(a + 0.12) - sq(a - 0.12)) / 0.24 / q : 0, rise = lumpy && trunk ? ((sq(a, 0.02) - sq(a, -0.02)) / 0.04) * r : 0 // the slopes round and along the tube turn the normal
      const e = c + tilt * s, f = s - tilt * c, x = r * q, m = norm([u[0] * e + v[0] * f - d[0] * rise, u[1] * e + v[1] * f - d[1] * rise, u[2] * e + v[2] * f - d[2] * rise])
      vertex(p[0] + (u[0] * c + v[0] * s) * x, p[1] + (u[1] * c + v[1] * s) * x, p[2] + (u[2] * c + v[2] * s) * x, m[0], m[1], m[2], c * r, s * r, along, r, i, young)
    }
    return { first, sides }
  }
  /** Triangles between two rings with any number of sides. */
  function join(a, b) {
    let i = 0, j = 0
    while (i < a.sides || j < b.sides) {
      const A = a.first + (i % a.sides), B = b.first + (j % b.sides)
      if (j >= b.sides || (i < a.sides && (i + 1) / a.sides <= (j + 1) / b.sides)) { out.tri(A, B, a.first + ((i + 1) % a.sides)); i++ } else { out.tri(A, B, b.first + ((j + 1) % b.sides)); j++ }
    }
  }
  const cap = (a, p, d, i, along, r, young = youngOf(i)) => { const c = vertex(p[0], p[1], p[2], d[0], d[1], d[2], 0, 0, along, r, i, young); for (let k = 0; k < a.sides; k++) out.tri(a.first + k, c, a.first + ((k + 1) % a.sides)) }
  let foot = null
  function tube(start, parent) {
    const line = [start]; for (let i = onward[start]; i >= 0; i = onward[i]) line.push(i)
    const thick = wood.radius[start], trunk = parent < 0
    if (!trunk && thick < LEAST[level] && !(level === 1 && wood.kind[start] === KIND.water && line.length > 5)) return
    out = to(near[start])
    // The first ring is inside the wood that carries it. The limb is wider there: the crotch.
    const keep = trunk ? [] : [{ i: parent, p: at(parent), r: min(thick * 1.5, wood.radius[parent] * 0.92) }], bare = !trunk && !wood.kind[parent] && thick > 0.02 && level < 3 ? wood.radius[parent] : 0
    if (bare) { // a limb starts low in the trunk and comes out of it at a small angle, as a bundle opens
      const e = line[min(2, line.length - 1)], o = at(parent), q = norm(at(e).map((v, k) => v - o[k])), g = at(wood.parent[parent]), z = norm(o.map((v, k) => v - g[k])), k = dot(q, z), w = norm(q.map((v, m) => v - k * z[m])), put = (up, out, r) => ({ i: parent, p: o.map((v, m) => v + bare * (up * z[m] + out * w[m])), r: r * bare })
      const m = min(1, (1.15 * thick) / bare); keep[0] = put(-2.1, 0.12, 0.8 * m); keep.push(put(-1.1, 0.95 - 0.86 * m, 0.88 * m), put(-0.35, 1.12 - 0.86 * m, 0.88 * m))
    }
    let gone = 1e9, last = trunk ? at(start) : at(parent), far = 0
    line.forEach((i, k) => {
      const p = at(i), l = hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]), end = k === line.length - 1; gone += l; far += l; last = p
      if (!end && bare && far < bare * 0.75) return
      if (!end && !(trunk && level < 2) && (gone < APART[level](wood.radius[i]) || (level > 1 && wood.radius[i] < 0.006))) return
      gone = 0; keep.push({ i, p, r: wood.radius[i] * (trunk ? (end ? 0.62 : 1) : end ? (carries[i] > 0.6 * wood.radius[i] ? 0.95 : 0.55) : 1 + (bare ? 0.12 : 0.3) * exp(-far / (2.5 * thick + 0.01))) })
    })
    if (trunk) keep[0].p = [keep[0].p[0], keep[0].p[1] - 0.06, keep[0].p[2]]
    if (keep.length < 2) return
    let u = null, along = 0, before = null
    keep.forEach((k, j) => {
      const a = keep[max(0, j - 1)].p, b = keep[min(keep.length - 1, j + 1)].p, d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
      if (!u) u = perp(d); else { const t = dot(u, d); u = norm([u[0] - t * d[0], u[1] - t * d[1], u[2] - t * d[2]]) }
      if (j) along += hypot(k.p[0] - keep[j - 1].p[0], k.p[1] - keep[j - 1].p[1], k.p[2] - keep[j - 1].p[2])
      shut = trunk || j ? 1 : 0.35
      const here = ring(k.p, d, u, k.r, along + (trunk ? 0 : 0.37 * (start % 7)), k.i, SIDES[level](k.r), k.r > 0.02 && level < 2); shut = 1; if (trunk && !j) foot = [u, cross(d, u)]
      if (before) join(before, here); before = here
      if (j === keep.length - 1 && (trunk || k.r > 0.004)) cap(here, k.p.map((v, q) => v + d[q] * k.r * (trunk ? 0.5 : 0.6)), d, k.i, along, k.r)
    })
  }
  tube(0, -1)
  for (const i of starts) tube(i, wood.parent[i])
  out = to(false)
  if (level < 2) { // roots: they leave the trunk above the ground and go down into it
    const thick = wood.radius[1], base = at(0)
    for (let k = 0; k < 5; k++) { // at the ridges of the foot
      const g = (PI / 2 - phase[0] + 2 * PI * k) / 5, w = foot[0].map((v, m) => v * cos(g) + foot[1][m] * sin(g)), a = Math.atan2(w[2], w[0]), bend = R.vary(0.7), size = thick * R.range(0.32, 0.46), long = thick * R.range(1.2, 2.5), high = R.range(0.5, 0.8); let u = null, before = null, along = 0
      for (let j = 0; j < 5; j++) {
        const t = j / 4, q = a + bend * t * t, far = thick * 0.6 + long * t, p = [base[0] + cos(q) * far, base[1] + thick * high * (1 - t) ** 2 - 0.004 - 0.045 * t, base[2] + sin(q) * far], d = norm([cos(q), -1.2 * (1 - t) - 0.1, sin(q)])
        u ??= perp(d); const e = dot(u, d); u = norm(u.map((v, m) => v - e * d[m])); const here = ring(p, d, u, size * (1.15 - 0.75 * t), along, 1, level ? 5 : 8, false, 0.001); if (before) join(before, here); before = here; along += long / 4
      }
    }
  }
  if (level < 2) for (const s of scars) { // a limb that the saw took: a short stub, a rolled edge, a pale face or a dark hollow
    if (s.radius < (level ? 0.03 : 0.01) || wood.age[s.node] < 1) continue
    const i = s.node, r = min(s.radius, wood.radius[i] * 0.75), w = norm([s.way[0], max(-0.3, s.way[1]), s.way[2]]), u = perp(w), l = wood.radius[i] * 0.97 + r * 0.6, p = at(i), go = (q) => p.map((v, k) => v + w[k] * q), sides = level ? 5 : r > 0.02 ? 10 : 6, old = s.cycle < tree.cycles - 3 && r > 0.02
    out = to(near[i])
    const a = ring(p, w, u, r * 1.4, 0, i, sides, false, 0.001), b = ring(go(l), w, u, r * 1.12, l, i, sides, false, 0.001), c = ring(go(l + 0.18 * r), w, u, r * 0.86, l, i, sides, false, 0.001), e = ring(go(l + 0.02 * r), w, u, r * 0.66, l, i, sides, false, old ? HOLLOW : CUT)
    join(a, b); join(b, c); join(c, e); cap(e, go(l - (old ? 0.5 : 0.05) * r), w, i, l, r, old ? HOLLOW : CUT)
  }
  if (level === 0) for (const s of spurs) { // two bent pieces near the person, a cone elsewhere
    const i = s.node, tip = s.at.map((v, k) => v + s.way[k] * s.length), close = near[i] || hypot(s.at[0] - focus[0], s.at[1] - focus[1], s.at[2] - focus[2]) < 0.9, d = s.way, u = perp(d), root = s.at.map((v, k) => v - d[k] * 0.003)
    if (!close && i % 6) continue // the leaves hide them
    out = to(near[i]); const a = ring(root, d, u, 0.0036, 0, i, 3, false)
    if (close && s.length > 0.012) { const b = ring(root.map((v, k) => v + d[k] * s.length * 0.55 + u[k] * 0.003), d, u, 0.0031, 0.02, i, 4, false), c = ring(tip, d, u, 0.0044, 0.04, i, 4, false); join(a, b); join(b, c); cap(c, tip.map((v, k) => v + d[k] * 0.005), d, i, 0.05, 0.004) } else cap(a, tip, d, i, 0.03, 0.003)
  }
}

// ---------- leaves
/** Half width of the blade at t along it, 1 at the widest place: round at the base, widest a little under the middle, a short point. leafWide in WGSL is the same. */
export const leafWide = (t) => { const u = t ** 0.88, p = clamp((t - 0.75) / 0.25); return (4 * u * (1 - u)) ** 0.62 * (1 - 0.35 * p * p * (3 - 2 * p)) }
// Places at the edge, [along, across]. The lines between them touch the oval from outside, so that the shader can cut the fine teeth out of the leaves of the near part.
const EDGE = [[[0.04, 0.46], [0.24, 0.95], [0.52, 1.06], [0.8, 0.74]], [[0.1, 0.64], [0.48, 1.05], [0.82, 0.68]], [[0.27, 0.98], [0.72, 0.9]], [[0.07, 0.6], [0.55, 1.05]], [[0.42, 1.12]]]
const INSIDE = 0.64 // leaves with a smaller share of the light are inside the crown: they are larger and simpler, so that the crown is dense
/**
 * One leaf from the table d at o. The two halves are folded along the midrib, the point bends down.
 * detail 0: 14 triangles with a lower midrib, and a stalk · 1: 6 triangles · 2: 4 triangles, six corners, the fold is in the normals only · 3: 3 triangles, five corners · 4: 2 triangles.
 */
function addLeaf(out, d, o, larger, detail, { wind, pull, wood }) {
  const px = d[o], py = d[o + 1], pz = d[o + 2], ax = d[o + 3], ay = d[o + 4], az = d[o + 5], nx = d[o + 6], ny = d[o + 7], nz = d[o + 8], size = d[o + 9] * larger, hue = d[o + 10], i = d[o + 11], bx = ay * nz - az * ny, by = az * nx - ax * nz, bz = ax * ny - ay * nx
  const h = hue * 97.31, h1 = h - floor(h), h2 = h * 7.7 - floor(h * 7.7), h3 = h * 3.3 - floor(h * 3.3), h4 = h * 5.1 - floor(h * 5.1), fold = 0.14 + 0.4 * h1, curl = 0.05 + 0.3 * h2 * h2, wide = size * (0.26 + 0.05 * h3), cf = cos(fold), sf = sin(fold), flat = detail > 1
  const old = hue > 0.992 ? 1 : 0, r = old ? 0.56 : 0.24 + 0.085 * h4, g = old ? 0.5 : 0.36 + 0.075 * h4, b = old ? 0.17 : 0.14 + 0.03 * h2, weight = pull.weight[i], kind = LEAF + 8 * pull.group[i], sun = wood.sun[i], lit = wood.lit[i], w0 = wind.bough[i], w1 = wind.a[i], w2 = wind.shoot[i], w3 = wind.b[i], span = size / 0.5
  const corner = (across, t, side) => {
    const u = across * wide, e = u * cf * side, y = (flat ? 0.2 : 1) * u * sf - curl * size * t * t, l = size * t, c = 2 * curl * t, tilt = flat && !across ? 0 : side * sf; let mx = nx * cf - bx * tilt + ax * c, my = ny * cf - by * tilt + ay * c, mz = nz * cf - bz * tilt + az * c; const q = 1 / sqrt(mx * mx + my * my + mz * mz)
    return out.corner(px + ax * l + bx * e + nx * y, py + ay * l + by * e + ny * y, pz + az * l + bz * e + nz * y, mx * q, my * q, mz * q, weight, kind, r, g, b, side * across * 0.8, t, hue, span, sun, lit, old, w0, w1, w2, w3)
  }
  const edge = EDGE[detail]
  if (detail === 4) { const [[t, a]] = edge, base = corner(0, 0, 1), l = corner(a, t, -1), r = corner(a, t, 1), tip = corner(0, 1, 1); out.tri(base, r, l); out.tri(l, r, tip); return }
  if (flat) {
    const base = detail === 2 ? corner(0, 0, 1) : -1, [p, q] = edge, a = corner(p[1], p[0], -1), b = corner(p[1], p[0], 1), c = corner(q[1], q[0], -1), e = corner(q[1], q[0], 1), tip = corner(0, 1, 1)
    if (detail === 2) out.tri(base, b, a); out.tri(a, b, e); out.tri(a, e, c); out.tri(c, e, tip); return
  }
  const tri = (side, p, q, s) => (side > 0 ? out.tri(p, q, s) : out.tri(p, s, q))
  for (let side = -1; side < 2; side += 2) {
    const base = corner(0, 0, side); let e = corner(edge[0][1], edge[0][0], side), rib = base
    for (let k = 1; k < edge.length; k++) { const next = corner(edge[k][1], edge[k][0], side); tri(side, rib, e, next); e = next; if (!detail) { const mid = corner(0, edge[k][0], side); tri(side, rib, e, mid); rib = mid } }
    tri(side, rib, e, corner(0, 1, side))
  }
  if (!detail) { const c = [[0.02, 1], [0.02, -1], [-0.36, -0.8], [-0.36, 0.8]].map(([t, e]) => out.corner(px + ax * size * t + bx * e * 0.0009, py + ay * size * t + by * e * 0.0009, pz + az * size * t + bz * e * 0.0009, nx, ny, nz, weight, kind, 0.5, 0.42, 0.24, 0, 0, hue, span, sun, lit, 0, w0, w1, w2, w3)); out.tri(c[0], c[1], c[2]); out.tri(c[0], c[2], c[3]) }
}
export function addLeaves(tree, level, to, facts, options = {}) {
  const { near } = facts, R = random(tree.seed + 77), total = countLeaves(tree); let count = 0
  if (level) {
    const most = [0, options.next ?? 3300, options.away ?? 870, options.last ?? 400][level], share = min(1, most / total), larger = level === 1 ? min(1.7, share ** -0.5) : min(level === 2 ? 2.4 : 3.6, 0.85 * share ** -0.5), out = to(false), leaves = leafTable(tree, share, level === 1 ? 1.7 : 1)
    for (let k = 0; k < leaves.count; k++) { const inside = tree.wood.lit[leaves.data[k * ROW + 11]] < INSIDE; addLeaf(out, leaves.data, k * ROW, larger * (inside ? 1.3 : 0.95) * R.range(0.85, 1.15), inside || level > 2 ? 4 : 3, facts) }
    return leaves.count
  }
  // The leaves near the person are full ones. In the near part the first `fine` ones are full; the rest of the tree gives up some leaves, and the others get a little larger.
  const [fx, fy, fz] = options.focus ?? [0.5, 1.4, 0.15], { count: n, data: d } = leafTable(tree), far = new Float32Array(n), own = new Uint8Array(n), limit = (which, m) => { const v = far.filter((_, k) => own[k] === which).sort(); return v[min(m, v.length - 1)] ?? 0 }
  for (let k = 0; k < n; k++) { const o = k * ROW; far[k] = hypot(d[o] - fx, (d[o + 1] - fy) * 0.8, d[o + 2] - fz); own[k] = near[d[o + 11]] }
  const edge = min(1.1, limit(0, options.detail ?? 400)), fine = limit(1, options.fine ?? 420), next = limit(1, 1100); let fixed = 0
  for (let k = 0; k < n; k++) if (own[k] || far[k] <= edge) fixed++
  const share = clamp(((options.most ?? 17700) - fixed) / (n - fixed || 1), 0.2, 1), larger = min(1.25, share ** -0.5)
  for (let k = 0; k < n; k++) {
    const o = k * ROW, free = !own[k] && far[k] > edge; if (free && R.u() >= share) continue
    addLeaf(to(!!own[k]), d, o, free ? larger * (far[k] > 1.2 && tree.wood.lit[d[o + 11]] < INSIDE ? 1.25 : 1) : 1, own[k] ? (far[k] < fine ? 0 : far[k] < next ? 1 : 3) : !free ? 0 : far[k] < 2 || tree.wood.lit[d[o + 11]] > 0.8 ? 2 : 3, facts); count++
  }
  return count
}
const countLeaves = (tree) => tree.spurs.length * 6.8 + tree.wood.age.reduce((s, a, i) => s + (!a && tree.wood.kind[i] ? 2.9 * (tree.grain ?? 1) : 0), 0)

// ---------- fruit
/** The fruit of apple.js, rounder and with deeper hollows. */
const fruitPoint = (g, t) => { const y = cos(t), r = sin(t), p = applePoint(g, y, r); p[1] = 0.93 * (0.35 * p[1] + 0.65 * y) - 0.26 * exp(-((r / 0.26) ** 2)) * (y > 0 ? 1 : 0) + 0.15 * exp(-((r / 0.2) ** 2)) * (y < 0 ? 1 : 0); return p }
/** An apple with radius 1: place, normal and triangles. ways: angles from the top for the rows. */
const appleShape = (cols, ways, sepals = false) => {
  const at = [], n = [], index = []
  ways.forEach((t, j) => { for (let k = 0; k < cols; k++) {
    const g = (2 * PI * (k + 0.5 * (j % 2))) / cols, e = 1e-3, p = fruitPoint(g, t), q = fruitPoint(g + e, t).map((v, m) => v - p[m]), s = fruitPoint(g, t + e).map((v, m) => v - p[m]); at.push(p); n.push(norm(cross(q, s)))
    if (!j) continue
    const a = (j - 1) * cols, b = j * cols, k1 = (k + 1) % cols, pole = (v) => v < 0.03 || v > 3.11, open = !pole(ways[j - 1]), shut = !pole(t) // a row at a pole is one point
    if ((j - 1) % 2) { if (open) index.push(a + k, a + k1, b + k1); if (shut) index.push(a + k, b + k1, b + k) } else { if (open) index.push(a + k, a + k1, b + k); if (shut) index.push(a + k1, b + k1, b + k) }
  } })
  if (sepals) for (let k = 0; k < 5; k++) { // the dry flower end
    const g = 1.2566 * k, o = at.length, y = fruitPoint(0, 3.12)[1]; for (const [r, a, h] of [[0.11, g - 0.45, 0.02], [0.11, g + 0.45, 0.02], [0.07, g + 0.2, -0.13]]) { at.push([r * cos(a), y + h, r * sin(a)]); n.push([cos(g) * 0.7, -0.7, sin(g) * 0.7]) } index.push(o, o + 1, o + 2)
  }
  return { at, n, index }
}
const SHAPES = [[16, [0.05, 0.2, 0.36, 0.6, 0.95, 1.3, 1.65, 2.02, 2.4, 2.72, 2.93, 3.1], true], [8, [0.02, 0.4, 0.85, 1.4, 2, 2.6, 3.12]], [6, [0.02, 0.62, 1.4, 2.2, 3.12]], [4, [0.02, 1.5, 3.12]]].map((v) => appleShape(...v))
/** detail 0 to 3. unit: corners in the frame of the fruit with radius 1, for an apple that a solver moves (vertex function nearPlace). */
function addApple(out, a, detail, facts, R, unit = false) {
  const { wind, pull } = facts, i = max(0, a.node), code = 8 * (unit ? a.wish + 1 : pull.group[i]), weight = unit ? 1 : pull.weight[i], hue = clamp(facts.sort + R.vary(0.13)), first = out.count, shape = SHAPES[detail], sun = a.sun ?? 1, sky = a.lit ?? 1, r = unit ? 1 : a.r, [cx, cy, cz] = unit ? [0, 0, 0] : a.centre
  const lean = R.vary(0.3), h = norm([a.at[0] - a.centre[0], a.at[1] - a.centre[1], a.at[2] - a.centre[2]]), up = unit ? [0, 1, 0] : norm([h[0] + lean, h[1], h[2] + lean * 0.6]), g = R.range(0, 6.3), u0 = norm(cross(up, [0, 0, 1])), w0 = cross(u0, up), u = u0.map((v, k) => v * cos(g) + w0[k] * sin(g)), w = cross(u, up)
  const corner = (x, y, z, m, kind, red, green, blue, q0, q1, q2, q3, age) => out.corner(x, y, z, m[0], m[1], m[2], weight, kind + code, red, green, blue, q0, q1, q2, q3, sun, sky, age, wind.bough[i], wind.a[i], wind.shoot[i], wind.b[i])
  const m = [0, 0, 0]
  for (let k = 0; k < shape.at.length; k++) {
    const p = shape.at[k], n = shape.n[k]; for (let j = 0; j < 3; j++) m[j] = u[j] * n[0] + up[j] * n[1] + w[j] * n[2]
    corner(cx + r * (u[0] * p[0] + up[0] * p[1] + w[0] * p[2]), cy + r * (u[1] * p[0] + up[1] * p[1] + w[1] * p[2]), cz + r * (u[2] * p[0] + up[2] * p[1] + w[2] * p[2]), m, APPLE, 0.7, 0.2, 0.12, p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, hue, 0)
  }
  for (let k = 0; k < shape.index.length; k += 3) out.tri(first + shape.index[k], first + shape.index[k + 1], first + shape.index[k + 2])
  if (detail > 1) return
  // The stalk: from the hollow at the top to the wood, with a small bend. In the near part the vertex function sets both ends.
  const n = detail ? 1 : 4, sides = detail ? 3 : 4, from = [cx + up[0] * r * 0.55, cy + up[1] * r * 0.55, cz + up[2] * r * 0.55], base = out.count
  for (let s = 0; s <= n; s++) for (let k = 0; k < sides; k++) {
    const t = s / n, c = cos((2 * PI * k) / sides), d = sin((2 * PI * k) / sides), e = u.map((v, j) => v * c + w[j] * d), bend = 0.0025 * sin(PI * t), thick = 0.0013 + 0.0011 * t ** 3, p = unit ? [c, t, d] : from.map((v, j) => v + (a.at[j] - v) * t + e[j] * thick + u[j] * bend)
    corner(p[0], p[1], p[2], unit ? [c, 0, d] : e, unit ? STALK : BARK, 0.42, 0.33, 0.17, 0, 0, t * 0.01, 0.004, 0.7)
    if (s) { const o = base + s * sides + k, q = base + s * sides + ((k + 1) % sides); out.tri(o - sides, o, q - sides); out.tri(q - sides, o, q) }
  }
}

// ---------- the orchard
/** Distance of the place p from the piece of a line between a and b. */
const fromLine = (p, a, b) => { const d = b.map((v, k) => v - a[k]), e = p.map((v, k) => v - a[k]), t = clamp((d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t) }
/** Free line from the camera to the person, in the direction (0.73, 0.68). */
export const VIEW = [{ a: [0.05, 1.6, 0], b: [1.25, 1.5, 1.15], r: 0.2 }, { a: [1.05, 1.0, 1.0], b: [2.9, 1.15, 2.75], r: 0.7 }]
// Seeds that were looked at: different heights and numbers of limbs, no thin ones. The near trees take the first ones, which have finer wood.
const FORMS = [[36, 1.25], [37, 1.25], [35, 1.25], [30, 1.6], [38, 1.6], [36, 1.6]]
/**
 * All trees. list: [x, z, near, tall]; the first one carries the wished fruit. wishes: [{ at: [x, y, z], r, stalk }]. spaces: capsules without wood and leaves. sun: direction to the sun.
 * wished: 'solver': the wished apples are in the frame of the fruit and nearValues places them; 'tree': they hang still; 'none': only their boughs.
 * forms: [seed, grain] of the different trees behind the first one; each is turned, mirrored and scaled. most, detail, next, away, last: numbers of leaves.
 */
export function orchardTrees(list, { seed = 4, wishes = PLACES, spaces = [PERSON[0], ...VIEW], sun = [0.42, 0.6, 0.68], forms = FORMS, wished = 'solver', ...leaves } = {}) {
  const t0 = performance.now(), still = mesh(420000), near = mesh(48000), trees = [], limbs = [], stats = { leaves: 0, apples: 0, level: [0, 0, 0, 0], wood: [0, 0, 0, 0], fruit: [0, 0, 0, 0] }, R = random(seed + 900), stock = []
  list.forEach(([x, z, close, tall], k) => {
    const level = k ? (close && hypot(x, z) < 7 ? 1 : hypot(x, z) < 15 ? 2 : 3) : 0, before = still.triangles + near.triangles; let tree
    if (!k) tree = growAppleTree({ seed, at: [x, 0, z], wishes, spaces, sun })
    else { // the near ones are the first forms; no form comes twice in a row
      const m = (k - 1) % forms.length, turn = R.range(0, 2 * PI), mirror = R.u() < 0.5, size = (tall ? 1.08 : 1) * R.range(0.9, 1.1), c = cos(turn), s = sin(turn), own = [c * sun[0] - s * sun[2], sun[1], (s * sun[0] + c * sun[2]) * (mirror ? -1 : 1)] // the sun in the frame of the form
      stock[m] ??= growAppleTree({ seed: forms[m][0], grain: forms[m][1] }); tree = relight(stock[m], own); tree.frame = { turn, mirror, size, at: [x, 0, z] }; tree.form = m
    }
    const facts = { wind: windOf(tree, true), pull: pullsOf(tree), near: nearOf(tree), wood: tree.wood, sort: k ? [0.3, 0.72, 0.5][k % 3] : 0.62 }, to = (own) => (own ? near : still), r = random(tree.seed + 5)
    const mark = () => still.triangles + near.triangles
    still.frame(tree.frame); addWood(tree, level, to, facts); stats.wood[level] += mark() - before; stats.leaves += addLeaves(tree, level, to, facts, leaves)
    const leafy = mark()
    for (const a of tree.apples) if (!a.missed && !(a.wish >= 0 && wished === 'none') && (!level || r.u() < [1, 0.42, 0.25, 0.1][level])) { const own = a.wish >= 0 || facts.near[a.node]; addApple(to(own), a, a.wish >= 0 || (!level && hypot(a.centre[0] - 0.5, a.centre[1] - 1.4, a.centre[2]) < 0.45) ? 0 : level ? min(3, level + 1) : own || fromLine(a.centre, [0.6, 1.5, 0], [2.6, 1.5, 2.4]) < 1.1 || 0.73 * (a.centre[0] - x) + 0.68 * (a.centre[2] - z) > 1.5 ? 1 : 2, facts, r, a.wish >= 0 && wished === 'solver'); stats.apples++ }
    if (close) { const { wood } = tree, f = tree.frame; for (let i = 1; i < wood.count; i++) if (wood.radius[i] > 0.014 && wood.kind[i]) { if (!f) limbs.push([wood.x[i], wood.y[i], wood.z[i], wood.radius[i]]); else { const c = cos(f.turn), s = sin(f.turn), q = wood.z[i] * (f.mirror ? -1 : 1); limbs.push([f.at[0] + f.size * (c * wood.x[i] + s * q), f.size * wood.y[i], f.at[2] + f.size * (c * q - s * wood.x[i]), f.size * wood.radius[i]]) } } }
    stats.fruit[level] += mark() - leafy; stats.level[level] += still.triangles + near.triangles - before; trees.push(tree); if (!k) still.first = 3 * still.triangles
  })
  const w = windOf(trees[0], true), fruit = trees[0].apples.filter((a) => a.wish >= 0).sort((a, b) => a.wish - b.wish).map((a) => ({ ...a, wind: a.missed ? [0, 0, 0, 0] : [w.bough[a.node], w.a[a.node], w.shoot[a.node], w.b[a.node]] }))
  return { still, near, limbs, fruit, trees, stats: Object.assign(stats, { still: still.triangles, near: near.triangles, corners: still.count + near.count, bytes: (still.count + near.count) * CORNER.arrayStride + 12 * (still.triangles + near.triangles), ms: performance.now() - t0 }) }
}
/** The same in a worker, so that the page stays free. The result has all but `trees`. Without a worker it is made here. */
export async function orchardTreesAway(list, options = {}) {
  const here = () => { const { trees, ...rest } = orchardTrees(list, options); return rest }; let worker
  try { worker = new Worker(new URL('./orchard-trees-worker.js', import.meta.url), { type: 'module' }) } catch { return here() }
  try { return await new Promise((good, bad) => { worker.onmessage = (e) => good(e.data); worker.onerror = bad; worker.postMessage({ list, options }) }) } catch { return here() } finally { worker.terminate() }
}
/** The corners as twelve numbers: place, normal, colour as on a screen, material, share of open sky, share of the sun. For a scene that has no shader for this module. */
export function plain(m) {
  const v = m.vertices, n = m.count, f = new Float32Array(v.buffer, v.byteOffset, n * 9), i8 = new Int8Array(v.buffer, v.byteOffset, v.byteLength), out = new Float32Array(12 * n)
  for (let i = 0; i < n; i++) { const o = 36 * i, k = 12 * i; for (let c = 0; c < 3; c++) { out[k + c] = f[9 * i + c]; out[k + 3 + c] = i8[o + 12 + c] / 127; out[k + 6 + c] = v[o + 16 + c] / 255 } out[k + 9] = v[o + 19] & 7; out[k + 10] = v[o + 29] / 255; out[k + 11] = v[o + 28] / 255 }
  return { vertices: out, indices: m.indices.slice() }
}

// ---------- the near part: wind, the pull of a hand, and the fruit that a solver moves
export const MOST_FRUIT = 8
/** Values of the uniform `Near` in nearWGSL: wind (time, strength, direction), for each wished apple the pull at the end of its branch, its place and turn, and the end of its stalk. */
export function nearValues({ fruit }) {
  const data = new Float32Array(4 + 16 * MOST_FRUIT)
  const values = {
    data, time: 0, wind: 0.6, way: [0.8, 0.6],
    /** Apples that hide() or place() has taken off the wind. */
    held: fruit.map(() => false),
    /** The way that the wind moves the end of the branch of an apple: the same sum as treeWind in WGSL. */
    sway(k) {
      const [bough, a, shoot, b] = fruit[k].wind, [x, z] = values.way, t = values.time, p = a * 6.2832, q = b * 6.2832, s = (sin(1.7 * t + p) + 0.5 * sin(2.9 * t + 1.7 * p)) * 0.5, g = (sin(5.3 * t + q) + 0.6 * sin(8.1 * t + 2.3 * q)) * 0.5, B = bough * SWAY.bough * values.wind, C = shoot * SWAY.shoot * values.wind
      return [B * x * (0.4 + s) + C * (x * g - z * 0.5 * s), -B * 0.35 * abs(s) + C * 0.3 * g, B * z * (0.4 + s) + C * (z * g + x * 0.5 * s)]
    },
    /** An apple on the tree hangs from the end of its branch; pull: how far a hand has moved that end (m). */
    hang(k, pull = [0, 0, 0]) {
      values.held[k] = false
      const f = fruit[k], w = values.sway(k), o = 4 + 16 * k, h = f.at.map((v, m) => v + w[m] + pull[m])
      data.set([...pull, 0], o); data.set([h[0], h[1] - f.r - f.stalk, h[2], f.r], o + 4); data.set([0, 0, 0, 1], o + 8); data.set([...h, 1], o + 12)
    },
    /** An apple that a solver moves: centre, turn (x, y, z, w), end of the stalk on the wood, or null when it is picked; then the branch springs back by `pull`. */
    place(k, centre, turn, end = null, pull = [0, 0, 0]) { const o = 4 + 16 * k; values.held[k] = true; data.set([...pull, 0], o); data.set([...centre, fruit[k].r], o + 4); data.set(turn, o + 8); data.set(end ? [...end, 1] : [0, 0, 0, 0], o + 12) },
    /** Not in the picture: another apple hangs there, or it is in the basket. */
    hide(k) { const o = 4 + 16 * k, p = fruit[k].at; values.held[k] = true; data.set([0, 0, 0, 0, ...p, 0, 0, 0, 0, 1, ...p, 1], o) },
    at(time) { values.time = time; data.set([time, values.wind, ...values.way], 0); return values },
  }
  values.at(0); fruit.forEach((f, k) => values.hang(k)); return values
}

/** Put it after the WGSL of src/engine/ana/light.js: it uses F, L, PI, sat, skyAt and ggx from there. All results are linear light. */
export const treesWGSL = `
struct Tree { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec3f, @location(3) q:vec4f, @location(4) light:vec4f, @location(5) @interpolate(flat) kind:u32 }
struct TreeCorner { @location(0) at:vec3f, @location(1) n:vec4f, @location(2) c:vec4f, @location(3) q:vec4f, @location(4) light:vec4f, @location(5) wind:vec4f }
fn treeOut(i:TreeCorner,p:vec3f,n:vec3f)->Tree{ return Tree(project(p-F.eye.xyz),p,n,pow(i.c.rgb,vec3f(2.2)),i.q,i.light,u32(round(i.c.a*255.))&7u); }
fn treeHash(p:vec3f)->f32{ let a=fract(p*vec3f(.1031,.103,.0973)); let b=a+dot(a,a.yxz+33.33); return fract((b.x+b.y)*b.z); }
fn treeNoise(q:vec3f)->f32{ let f=fract(q); let t=f*f*(3.-2.*f); let p=floor(q); let x=vec3f(1,0,0); let y=x.zxy; let z=x.yzx;
 return mix(mix(mix(treeHash(p),treeHash(p+x),t.x),mix(treeHash(p+y),treeHash(p+y+x),t.x),t.y),mix(mix(treeHash(p+z),treeHash(p+x+z),t.x),mix(treeHash(p+y+z),treeHash(p+y+x+z),t.x),t.y),t.z); }
/** What the light needs to know: colour, normal to the eye, light that comes through, roughness, strength of the shine, share of open sky. */
struct Surface { albedo:vec3f, n:vec3f, through:vec3f, rough:f32, gloss:f32, open:f32 }
// Old bark: small flat plates that lie at different heights, with soft shade between them. Smooth on young wood. x: height 0 to 1, y: a number for each plate; at in metres.
fn barkHeight(at:vec3f,r:f32)->vec2f{
 var q=at*vec3f(66.,66.,40.); q+=(vec3f(treeNoise(q*.45),treeNoise(q*.45+17.),treeNoise(q*.45+31.))-.5)*2.6; let o=floor(q-.5); var a=9.; var b=9.; var id=0.;
 for(var k=0;k<8;k++){ let c=o+vec3f(f32(k&1),f32((k>>1)&1),f32(k>>2)); let h=treeHash(c+3.); let e=c+.15+.7*vec3f(h,fract(h*57.3),fract(h*131.7))-q; let d=dot(e,e); if(d<a){ b=a; a=d; id=fract(h*311.); } else if(d<b){ b=d; } }
 let gap=sqrt(b)-sqrt(a); let fine=treeNoise(at*vec3f(240.,240.,120.)); let loose=smoothstep(.25,.75,treeNoise(at*vec3f(27.,27.,11.)+5.)); let long=smoothstep(.0,.34,abs(treeNoise(at*vec3f(30.,30.,6.))-.5));
 let plate=(.42+.58*id)*mix(1.,1.-exp(-gap*(1.6+7.*fine)),.35+.5*loose)*(.72+.28*long); return vec2f(mix(.66,plate,smoothstep(.006,.045,r))*.80+.20*fine,id); }
struct Step { px:vec3f, py:vec3f, qx:vec4f, qy:vec4f }
/** Call it at the start of the fragment function, where all points go the same way. */
fn treeStep(i:Tree)->Step{ return Step(dpdx(i.p),dpdy(i.p),dpdx(i.q),dpdy(i.q)); }
fn barkOf(i:Tree,s:Step,v:vec3f)->Surface{
 let size=vec3f(${WIDE},${WIDE},${LONG}); let at=i.q.xyz*size; let r=i.q.w*${WIDE}; let young=i.light.z; var n=normalize(i.n); let foot=max(length(s.px),length(s.py)); let clear=1.-smoothstep(.002,.012,foot);
 let bark=barkHeight(at,r); let h=bark.x;
 if(clear>0.){ // the slope of the bark turns the normal: heights one point to the right and one down
  let deep=clear*(.0005+.0034*smoothstep(.004,.06,r)); let hx=(barkHeight(at+s.qx.xyz*size,r).x-h)*deep; let hy=(barkHeight(at+s.qy.xyz*size,r).x-h)*deep;
  let a=cross(s.py,n); let b=cross(n,s.px); let d=dot(s.px,a); n=normalize(abs(d)*n-sign(d)*(hx*a+hy*b)+n*1e-12);
 }
 let old=smoothstep(.55,.1,young); var c=i.c*mix(1.,mix(.92,(.74+.44*smoothstep(.10,.80,h))*(.88+.24*bark.y),clear),old); c*=.80+.40*treeNoise(i.p*7.); c=mix(c,vec3f(dot(c,vec3f(.3,.6,.1)))*vec3f(1.05,1.,.94),.45*bark.y*old);
 let flat=normalize(i.n); let shade=.5-.5*dot(normalize(flat.xz+1e-4),normalize(L.sunTo.xz)); // lichen likes the side away from the sun and the upper side
 let spots=treeNoise(i.p*16.)*.62+treeNoise(i.p*61.)*.38; let lichen=smoothstep(.61,.72,spots+.12*shade+.10*flat.y+.05*(h-.5))*step(young,.7);
 c=mix(c,mix(vec3f(.21,.25,.155),vec3f(.31,.33,.25),treeNoise(i.p*210.)),lichen*.82); c=mix(c,vec3f(.36,.27,.07),smoothstep(.74,.82,treeNoise(i.p*41.+31.)*.6+treeNoise(i.p*130.)*.4+.05*shade)*.6*step(young,.7));
 var open=i.light.y; if(young>.86){ let ring=treeNoise(vec3f(length(at.xy)*420.,0.,2.)); if(young>.96){ c=vec3f(.010,.007,.005); open*=.3; } else { c=mix(vec3f(.30,.20,.105),vec3f(.20,.15,.10),ring); } }
 return Surface(c,n,vec3f(0.),mix(.85,.5,smoothstep(.2,.7,young)*step(young,.85)),mix(.5,.35,step(.3,young)),open*(.55+.45*h));
}
fn leafWide(t:f32)->f32{ let u=pow(max(t,1e-4),.88); return pow(max(4.*u*(1.-u),0.),.62)*(1.-.35*smoothstep(.75,1.,t)); }
/** Fine teeth and the true oval, for the four samples of a point: only for the near part, because a shader that leaves points out costs the early depth test. */
fn leafMask(i:Tree,s:Step)->u32{
 if(i.kind!=2u||i.q.y<=0.){ return 15u; } let u=abs(i.q.x)*1.25; let t=i.q.y; let foot=max(length(s.qx.xy),length(s.qy.xy))*1.25; let edge=leafWide(t)*(1.-.085*fract(t*27.+.3)*(1.-smoothstep(.01,.05,foot))); let cover=clamp((edge-u)/max(foot,1e-4)+.5,0.,1.);
 let many=u32(floor(cover*4.+.5)); let first=(u32(i.pos.x)+2u*u32(i.pos.y))&3u; let run=(1u<<many)-1u; return ((run<<first)|(run>>(4u-first)))&15u; }
fn leafOf(i:Tree,s:Step,v:vec3f)->Surface{
 var n=normalize(i.n); let top=dot(n,v)>0.; if(!top){ n=-n; } let u=abs(i.q.x)*1.25; let t=i.q.y; let foot=max(length(s.px),length(s.py))/max(i.q.w*.5,.01); // size of a point against the leaf
 let clear=1.-smoothstep(.02,.07,foot); let mid=smoothstep(.045+foot,.012,u)*step(1e-5,t); let w=(t-.30*u*(1.-.3*u))*8.5; let side=smoothstep(.13,.02,abs(fract(w)-.5))*smoothstep(1.,.2,u)*step(.03,t);
 let vein=clear*max(mid,side*.20); let patchy=.88+.24*treeNoise(vec3f(i.q.x*3.,t*5.,i.q.z*90.)); let raised=sin((fract(w)-.5)*6.2832)*clear*.024*(1.-u); n=normalize(n+cross(n,normalize(s.px+1e-6))*raised);
 var c=i.c*patchy; var thin=vec3f(.30,.44,.055)*mix(1.,.55,vein)*patchy; if(i.light.z>.5){ thin=vec3f(.50,.37,.05); }
 if(top){ c=mix(c,c*1.7+vec3f(.02,.025,.008),vein*.75); return Surface(c,n,thin*.62,.40,1.,i.light.y); }
 c=mix(c,vec3f(.185,.225,.135),.68); c=mix(c,c*1.25,vein); return Surface(c,n,thin*.62,.8,.35,i.light.y); // pale, matt and with fine hair below
}
fn appleOf(i:Tree,s:Step,v:vec3f)->Surface{
 let n=normalize(i.n); let o=i.q.xyz*1.25; let hue=i.q.w; let around=atan2(o.z,o.x); let wide=length(o.xz); let foot=max(length(s.qx.xyz),length(s.qy.xyz))*1.25; let clear=1.-smoothstep(.02,.07,foot);
 let ring=vec2f(cos(around),sin(around)); let stripe=treeNoise(vec3f(ring*9.,o.y*1.0+hue*50.))*.45+treeNoise(vec3f(ring*24.,o.y*2.2+9.))*.55; let face=(i.light.x-.5)*.62+dot(n,L.sunTo.xyz)*.42+.08*o.y+(hue-.45)*.95+(treeNoise(o*1.2+hue*70.)-.5)*.5;
 let red=smoothstep(-.22,.62,face+(stripe-.5)*.24); let ground=mix(vec3f(.25,.34,.062),vec3f(.50,.42,.085),smoothstep(-.1,.8,face+.35));
 var c=mix(ground,mix(vec3f(.42,.085,.038),vec3f(.23,.016,.018),smoothstep(.25,.85,face*.6+.25+(stripe-.5)*.45)),red);
 let dots=treeNoise(o*34.+hue*9.); c=mix(c,vec3f(.50,.38,.20),smoothstep(.84,.92,dots)*.30*clear); // small pale spots
 let bloom=smoothstep(.30,.75,treeNoise(o*2.6+hue*20.))*(.45+.55*sat(n.y+.3)); c=mix(c,c*.72+vec3f(.055,.052,.062),bloom*.55); // the wax that a hand would rub off
 let top=smoothstep(.42,.12,wide)*step(0.,o.y); c=mix(c,vec3f(.20,.18,.045),top*.65); let low=smoothstep(.25,.08,wide*(1.+.3*cos(5.*around)))*step(o.y,0.); c=mix(c,vec3f(.060,.038,.018)*(.6+.8*dots),low);
 return Surface(c,n,vec3f(0.),.31+.17*bloom,.9-.4*bloom-.5*low,i.light.y*(1.-.55*top-.4*low));
}
fn treeSurface(i:Tree,s:Step,v:vec3f)->Surface{ if(i.kind==${LEAF}u){ return leafOf(i,s,v); } if(i.kind==${APPLE}u){ return appleOf(i,s,v); } return barkOf(i,s,v); }
struct Both { bright:vec3f, soft:vec3f }
/** Light of the sun (bright) and of the sky (soft) apart, so that a shadow can still take the first one away. sun: colour of the sun times its share. */
fn treeLight(s:Surface,v:vec3f,sun:vec3f)->Both{
 let to=L.sunTo.xyz; let nl=dot(s.n,to); let nv=sat(dot(s.n,v)); let edge=.04+.42*pow(1.-nv,5.);
 let bright=(s.albedo*sat(nl)+s.through*sat(-nl))/PI*sun+s.gloss*ggx(s.n,v,to,s.rough,.04)*sun;
 let soft=((s.albedo*(skyAt(s.n)+L.fillColour.rgb*sat(dot(s.n,L.fillTo.xyz))*.6)+s.through*skyAt(-s.n)*.6)/PI+s.gloss*edge*(1.-s.rough)*.5*skyAt(reflect(-v,s.n)))*(.22+.78*s.open); return Both(bright,soft);
}
/** Share of the sun outside of the light map: what the growth counted for this place. */
fn treeSun(i:Tree)->f32{ return smoothstep(.05,.75,i.light.x); }
@vertex fn treeStill(i:TreeCorner)->Tree{ return treeOut(i,i.at,i.n.xyz); }
`
const moveWGSL = (group, binding) => `
struct Held { pull:vec4f, place:vec4f, turn:vec4f, end:vec4f }
struct Near { wind:vec4f, fruit:array<Held,${MOST_FRUIT}> }
@group(${group}) @binding(${binding}) var<uniform> N:Near;
fn treeWind(w:vec4f)->vec3f{ let t=N.wind.x; let d=N.wind.zw; let p=w.y*6.2832; let q=w.w*6.2832; let s=(sin(1.7*t+p)+.5*sin(2.9*t+1.7*p))*.5; let g=(sin(5.3*t+q)+.6*sin(8.1*t+2.3*q))*.5; let b=w.x*${SWAY.bough}*N.wind.y; let c=w.z*${SWAY.shoot}*N.wind.y;
 return vec3f(b*d.x*(.4+s)+c*(d.x*g-d.y*.5*s),-b*.35*abs(s)+c*.3*g,b*d.y*(.4+s)+c*(d.y*g+d.x*.5*s)); }
fn held(q:vec4f,v:vec3f)->vec3f{ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
struct Moved { p:vec3f, n:vec3f }
fn treeMoved(at:vec3f,n:vec4f,code:u32,q:vec4f,wind:vec4f)->Moved{
 let kind=code&7u; let group=code>>3u; let h=N.fruit[max(group,1u)-1u];
 if(group>0u&&kind==${APPLE}u&&n.w>.99){ return Moved(h.place.xyz+held(h.turn,at*h.place.w),held(h.turn,n.xyz)); }
 if(kind==${STALK}u){ let low=h.place.xyz+held(h.turn,vec3f(0.,.55*h.place.w,0.)); let high=mix(low+held(h.turn,vec3f(.004,.024,.002)),h.end.xyz,h.end.w); let y=at.y; let thick=.0013+.0011*y*y*y; return Moved(mix(low,high,y)+(at*vec3f(1.,0.,1.))*thick+vec3f(.0025*sin(PI*y),0.,0.),n.xyz); }
 var p=at+treeWind(wind); if(group>0u){ p+=h.pull.xyz*n.w; }
 if(kind==${LEAF}u){ let t=N.wind.x; let k=q.z*40.; p+=n.xyz*(q.y*q.w*.5)*N.wind.y*(.10*sin(7.3*t+k*3.)+.07*sin(11.9*t+k*5.)+.05*q.x*sin(9.1*t+k)); }
 return Moved(p,n.xyz);
}
fn treeCode(c:vec4f)->u32{ return u32(round(c.a*255.)); }
`
/** The near part, after treesWGSL: the uniform `Near` (nearValues) and the vertex function treeNear. */
export const nearWGSL = (group = 1, binding = 0) => moveWGSL(group, binding) + `
@vertex fn treeNear(i:TreeCorner)->Tree{ let m=treeMoved(i.at,i.n,treeCode(i.c),i.q,i.wind); return treeOut(i,m.p,m.n); }
`
/** For the light map, after the WGSL of the shadow pass of light.js: the still part, and the near part. */
export const castWGSL = `
@vertex fn treeThrown(@location(0) at:vec3f)->@builtin(position) vec4f{ let p=shadowPoint(at); return vec4f(p.xy,max(p.z,.0002),1.); }`
export const nearCastWGSL = (group = 1, binding = 0) => moveWGSL(group, binding) + `
@vertex fn treeNearThrown(@location(0) at:vec3f,@location(1) n:vec4f,@location(2) c:vec4f,@location(3) q:vec4f,@location(5) wind:vec4f)->@builtin(position) vec4f{ let p=shadowPoint(treeMoved(at,n,treeCode(c),q,wind).p); return vec4f(p.xy,max(p.z,.0002),1.); }`
