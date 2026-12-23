// The old apple trees of the orchard: corners of wood, leaves and fruit from src/engine/apple-tree.js, and their WGSL. No picture files, no alpha test, no discard.
// Three levels: 0 the tree at the person (each leaf), 1 the next trees (fewer and larger leaves), 2 the trees far away. Record: docs/orchard-trees.md.
//   orchardTrees(list, options) -> { still, near, limbs, fruit, trees, stats }: `still` is for a stored picture; `near` is the bough at the person, for each picture.
//   Corners have 36 bytes (CORNER, for a vertex buffer); plain(mesh) gives the twelve numbers of orchard-ground.js.
import { applePoint } from '../engine/apple.js'
import { KIND, PERSON, PLACES, growAppleTree, leavesOf, random, relight } from '../engine/apple-tree.js'
const { PI, cos, sin, hypot, min, max, abs, floor, round, exp } = Math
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
const SIDES = [(r) => (r > 0.09 ? 18 : r > 0.05 ? 12 : r > 0.028 ? 9 : r > 0.013 ? 6 : r > 0.0055 ? 4 : 3), (r) => (r > 0.09 ? 9 : r > 0.04 ? 7 : r > 0.015 ? 5 : 3), (r) => (r > 0.07 ? 5 : r > 0.03 ? 4 : 3)]
const APART = [(r) => (r > 0.05 ? 0 : r > 0.006 ? 0.08 : 0.16), (r) => (r > 0.05 ? 0.11 : r > 0.015 ? 0.17 : 0.26), (r) => (r > 0.05 ? 0.3 : 0.5)] // m between rings
const LEAST = [0, 0.0034, 0.0095] // axes that are thinner than this at their start are left out
// "Young" of the wood: below 0.8 bark that becomes smooth and red-brown; 0.9 a face cut by the saw; 1 the dark inside of a hollow.
const CUT = 0.9, HOLLOW = 1
/** Tubes along all axes of the tree, the roots, the cuts of the saw and the spurs. to(near): the mesh for the near part or for the rest. */
export function addWood(tree, level, to, facts, focus = [0.45, 1.4, 0.15]) {
  const { wood, spurs, scars } = tree, n = wood.count, { wind, pull, near } = facts, R = random(tree.seed + 31), ground = tree.at[1]
  const at = (i) => [wood.x[i], wood.y[i], wood.z[i]], onward = new Int32Array(n).fill(-1), starts = [], perp = (d) => norm(cross(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
  for (let i = 1; i < n; i++) if (wood.axis[i] === wood.axis[wood.parent[i]]) onward[wood.parent[i]] = i; else starts.push(i)
  const phase = [R.range(0, 6), R.range(0, 6), R.range(0, 6), R.range(0, 6)], oval = R.range(0.07, 0.15), twist = R.range(0.9, 2.2) * (R.u() < 0.5 ? -1 : 1), burrs = Array.from({ length: 5 }, () => [R.range(-PI, PI), R.range(0.25, tree.stem + 0.1), R.range(0.05, 0.11), R.range(0.12, 0.3)]), tone = R.vary(0.05)
  let out = to(false)
  const vertex = (x, y, z, mx, my, mz, cx, cy, along, r, i, young) => { const w = young < 0.85 ? min(1, young * 1.3) : 0; return out.corner(x, y, z, mx, my, mz, pull.weight[i], BARK + 8 * pull.group[i], 0.42 + tone - 0.05 * w, 0.375 + tone - 0.12 * w, 0.32 + tone - 0.13 * w, cx / WIDE, cy / WIDE, along / LONG, r / WIDE, wood.sun[i], wood.lit[i], young, wind.bough[i], wind.a[i], wind.shoot[i], wind.b[i]) }
  const youngOf = (i) => (wood.kind[i] ? 0.8 * clamp(1 - (wood.radius[i] - 0.0015) / 0.007) : 0)
  /** Shape of thick wood against a round tube at the angle a: oval, flutes that turn slowly round, burrs, the graft and the start of the roots. */
  function shape(a, along, y, trunk) {
    const t = a + (trunk ? twist * along : 0.8 * along)
    let q = 1 + (trunk ? oval : 0.05) * sin(2 * t + phase[2]) + 0.05 * sin(3 * t + phase[0]) + 0.035 * sin(5 * t + phase[1]) + 0.03 * sin(a * 2 + along * 9 + phase[3])
    if (trunk) {
      for (const [b, h, size, high] of burrs) { const d = abs(((((a - b) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI) * 0.13; q += high * exp(-(d * d + (y - h) ** 2) / (size * size)) }
      q += 0.13 * exp(-(((y - 0.17) / 0.06) ** 2)) * (1 + 0.5 * sin(a + phase[1])) + exp(-max(0, y) / 0.07) * (0.18 + 0.3 * max(0, sin(5 * a + phase[0])))
    }
    return q
  }
  function ring(p, d, u, r, along, i, sides, lumpy, young = youngOf(i)) {
    const v = cross(d, u), first = out.count, trunk = !wood.kind[i], y = p[1] - ground
    for (let k = 0; k < sides; k++) {
      const a = (2 * PI * k) / sides, c = cos(a), s = sin(a), q = lumpy ? shape(a, along, y, trunk) : 1, tilt = lumpy ? (shape(a + 0.12, along, y, trunk) - shape(a - 0.12, along, y, trunk)) / 0.24 : 0 // the slope round the tube turns the normal
      const e = c + tilt * s, f = s - tilt * c, x = r * q, my = trunk && lumpy ? 0.6 * exp(-max(0, y) / 0.08) : 0, m = norm([u[0] * e + v[0] * f, u[1] * e + v[1] * f + my, u[2] * e + v[2] * f])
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
  function tube(start, parent) {
    const line = [start]; for (let i = onward[start]; i >= 0; i = onward[i]) line.push(i)
    const thick = wood.radius[start], trunk = parent < 0
    if (!trunk && thick < LEAST[level] && !(level === 1 && wood.kind[start] === KIND.water && line.length > 5)) return
    out = to(near[start])
    // The first ring is inside the wood that carries it. The limb is wider there: the crotch.
    const keep = trunk ? [] : [{ i: parent, p: at(parent), r: min(thick * 1.5, wood.radius[parent] * 0.92) }]
    let gone = 1e9, last = trunk ? at(start) : at(parent), far = 0
    line.forEach((i, k) => {
      const p = at(i), l = hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]), end = k === line.length - 1; gone += l; far += l; last = p
      if (!end && !(trunk && level < 2) && (gone < APART[level](wood.radius[i]) || (level === 2 && wood.radius[i] < 0.006))) return
      gone = 0; keep.push({ i, p, r: wood.radius[i] * (trunk ? 1 : end ? 0.55 : 1 + 0.3 * exp(-far / (2.5 * thick + 0.01))) })
    })
    if (trunk) keep[0].p = [keep[0].p[0], keep[0].p[1] - 0.06, keep[0].p[2]]
    if (keep.length < 2) return
    let u = null, along = 0, before = null
    keep.forEach((k, j) => {
      const a = keep[max(0, j - 1)].p, b = keep[min(keep.length - 1, j + 1)].p, d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
      if (!u) u = perp(d); else { const t = dot(u, d); u = norm([u[0] - t * d[0], u[1] - t * d[1], u[2] - t * d[2]]) }
      if (j) along += hypot(k.p[0] - keep[j - 1].p[0], k.p[1] - keep[j - 1].p[1], k.p[2] - keep[j - 1].p[2])
      const here = ring(k.p, d, u, k.r, along + (trunk ? 0 : 0.37 * (start % 7)), k.i, SIDES[level](k.r), k.r > 0.02 && level < 2)
      if (before) join(before, here); before = here
      if (j === keep.length - 1 && (trunk || k.r > 0.004)) cap(here, k.p.map((v, q) => v + d[q] * k.r * (trunk ? 0.7 : 0.5)), d, k.i, along, k.r)
    })
  }
  tube(0, -1)
  for (const i of starts) tube(i, wood.parent[i])
  out = to(false)
  if (level < 2) { // roots: they leave the trunk above the ground and go down into it
    const thick = wood.radius[1], base = at(0), count = 4 + floor(R.u() * 2.5), turn = R.range(0, 7)
    for (let k = 0; k < count; k++) {
      const a = turn + (2 * PI * k) / count + R.vary(0.35), bend = R.vary(0.5), size = thick * R.range(0.34, 0.5), long = thick * R.range(2.2, 3.4); let u = null, before = null, along = 0
      for (let j = 0; j < 5; j++) {
        const t = j / 4, q = a + bend * t, far = thick * 0.45 + long * t, p = [base[0] + cos(q) * far, base[1] + thick * 0.75 * (1 - t) ** 2.2 - 0.012 - 0.05 * t * t, base[2] + sin(q) * far], d = norm([cos(q), -1.1 * (1 - t) ** 1.2 - 0.12, sin(q)])
        u ??= perp(d); const g = dot(u, d); u = norm(u.map((v, m) => v - g * d[m])); const here = ring(p, d, u, size * (1.1 - 0.75 * t), along, 1, level ? 5 : 8, false, 0); if (before) join(before, here); before = here; along += long / 4
      }
    }
  }
  if (level < 2) for (const s of scars) { // a limb that the saw took: a short stub, a rolled edge, a pale face or a dark hollow
    if (s.radius < (level ? 0.03 : 0.01) || wood.age[s.node] < 1) continue
    const i = s.node, r = min(s.radius, wood.radius[i] * 0.75), w = norm([s.way[0], max(-0.3, s.way[1]), s.way[2]]), u = perp(w), l = wood.radius[i] * 0.97 + r * 0.6, p = at(i), go = (q) => p.map((v, k) => v + w[k] * q), sides = level ? 5 : r > 0.02 ? 10 : 6, old = s.cycle < tree.cycles - 3 && r > 0.02
    out = to(near[i])
    const a = ring(p, w, u, r * 1.4, 0, i, sides, false, 0), b = ring(go(l), w, u, r * 1.12, l, i, sides, false, 0), c = ring(go(l + 0.18 * r), w, u, r * 0.86, l, i, sides, false, 0), e = ring(go(l + 0.02 * r), w, u, r * 0.66, l, i, sides, false, old ? HOLLOW : CUT)
    join(a, b); join(b, c); join(c, e); cap(e, go(l - (old ? 0.5 : 0.05) * r), w, i, l, r, old ? HOLLOW : CUT)
  }
  if (level === 0) for (const s of spurs) { // two bent pieces near the person, a cone elsewhere
    const i = s.node, tip = s.at.map((v, k) => v + s.way[k] * s.length), close = near[i] || hypot(s.at[0] - focus[0], s.at[1] - focus[1], s.at[2] - focus[2]) < 0.9, d = s.way, u = perp(d), root = s.at.map((v, k) => v - d[k] * 0.003)
    if (!close && i % 5 > 1) continue // the leaves hide them
    out = to(near[i]); const a = ring(root, d, u, 0.0036, 0, i, 3, false)
    if (close && s.length > 0.012) { const b = ring(root.map((v, k) => v + d[k] * s.length * 0.55 + u[k] * 0.003), d, u, 0.0031, 0.02, i, 4, false), c = ring(tip, d, u, 0.0044, 0.04, i, 4, false); join(a, b); join(b, c); cap(c, tip.map((v, k) => v + d[k] * 0.005), d, i, 0.05, 0.004) } else cap(a, tip, d, i, 0.03, 0.003)
  }
}

// ---------- leaves
/** Shape of the blade: half width at places along it. The point is long, the widest place is under the middle. */
const BLADE = (t) => 1.02 * sin(PI * t ** 0.82) ** 0.8 * (1 - 0.28 * t)
const PLACES_ALONG = [[0.22, 0.48, 0.76], [0.3, 0.68], [0.42]].map((v) => v.map((t) => [t, BLADE(t)]))
/** One leaf. detail 0: 14 triangles with a stalk and a midrib that is lower than the blade; 1: 4 triangles; 2: 2 triangles. The two halves are folded along the midrib, the point bends down. */
function addLeaf(out, l, detail, i, facts) {
  const { wind, pull } = facts, { at: p, way: a, normal: n, size, hue } = l, part = (v) => v - floor(v), h = hue * 97.31, fold = 0.18 + 0.42 * part(h), curl = 0.05 + 0.3 * part(h * 7.7) ** 2, wide = size * (0.27 + 0.06 * part(h * 3.3)), x = cross(a, n)
  const old = hue > 0.965, r = old ? 0.62 : 0.245 + 0.085 * part(h * 5.1), g = old ? 0.57 : 0.365 + 0.075 * part(h * 5.1), b = old ? 0.2 : 0.14 + 0.03 * part(h * 2.3), weight = pull.weight[i], kind = LEAF + 8 * pull.group[i], cf = cos(fold), sf = sin(fold)
  const corner = (across, t, side) => {
    const u = abs(across) * wide, down = -curl * size * t * t, e = side * across === 0 ? 0 : u * cf * side, y = u * sf + down
    const m = [0, 1, 2].map((k) => n[k] * cf - side * x[k] * sf + a[k] * 2 * curl * t)
    const q = norm(m); return out.corner(p[0] + a[0] * size * t + x[0] * e + n[0] * y, p[1] + a[1] * size * t + x[1] * e + n[1] * y, p[2] + a[2] * size * t + x[2] * e + n[2] * y, q[0], q[1], q[2], weight, kind, r, g, b, side * across, t, hue, size / 0.5, l.sun, l.lit, old ? 1 : 0, wind.bough[i], wind.a[i], wind.shoot[i], wind.b[i])
  }
  for (const side of [-1, 1]) {
    const tri = (c, d, e) => (side > 0 ? out.tri(c, d, e) : out.tri(c, e, d)), base = corner(0, 0, side), edge = PLACES_ALONG[detail].map(([t, w]) => corner(w, t, side)), tip = corner(0, 1, side)
    if (detail) { let c = edge[0]; for (let k = 1; k < edge.length; k++) { tri(base, c, edge[k]); c = edge[k] } tri(base, c, tip) } else { let before = base; PLACES_ALONG[0].forEach(([t], k) => { const mid = corner(0, t, side); if (k) tri(before, edge[k - 1], edge[k]); tri(before, edge[k], mid); before = mid }); tri(before, edge[2], tip) }
  }
  if (!detail) { const s = 0.0009, c = [[0.02, 1], [0.02, -1], [-0.36, -0.8], [-0.36, 0.8]].map(([t, e]) => out.corner(p[0] + a[0] * size * t + x[0] * e * s, p[1] + a[1] * size * t + x[1] * e * s, p[2] + a[2] * size * t + x[2] * e * s, n[0], n[1], n[2], weight, kind, 0.5, 0.42, 0.24, 0, 0, hue, size / 0.5, l.sun, l.lit, 0, wind.bough[i], wind.a[i], wind.shoot[i], wind.b[i])); out.tri(c[0], c[1], c[2]); out.tri(c[0], c[2], c[3]) }
}
export function addLeaves(tree, level, to, facts, options = {}) {
  const { near } = facts, R = random(tree.seed + 77), total = countLeaves(tree); let count = 0
  if (level) {
    const most = level === 1 ? options.next ?? 4500 : options.away ?? 1150, share = min(1, most / total), larger = level === 1 ? min(1.7, share ** -0.5) : min(2.4, 0.85 * share ** -0.5), out = to(false)
    for (const l of leavesOf(tree, share)) { l.size *= larger * R.range(0.85, 1.15); addLeaf(out, l, 2, l.node, facts); count++ }
    return count
  }
  const focus = options.focus ?? [0.5, 1.4, 0.15], most = options.most ?? 13000, detail = options.detail ?? 900, all = leavesOf(tree), far = Float32Array.from(all, (l) => hypot(l.at[0] - focus[0], (l.at[1] - focus[1]) * 0.8, l.at[2] - focus[2]))
  const edge = min(1.1, far.filter((_, k) => !near[all[k].node]).sort()[min(detail, all.length - 1)] ?? 1.1), fixed = all.reduce((s, l, k) => s + (near[l.node] || far[k] <= edge ? 1 : 0), 0), share = clamp((most - fixed) / (all.length - fixed || 1), 0.2, 1), larger = min(1.25, share ** -0.5)
  all.forEach((l, k) => {
    const own = near[l.node], close = far[k] <= edge; if (!own && !close) { if (R.u() >= share) return; l.size *= larger }
    addLeaf(to(own), l, close || (own && far[k] < 1.1) ? 0 : far[k] < 2.6 && l.lit > 0.3 ? 1 : 2, l.node, facts); count++
  })
  return count
}
const countLeaves = (tree) => tree.spurs.length * 6.8 + tree.wood.age.reduce((s, a, i) => s + (!a && tree.wood.kind[i] ? 2.9 * (tree.grain ?? 1) : 0), 0)

// ---------- fruit
/** An apple with radius 1: place, normal and triangles. */
const appleShape = (cols, rows) => {
  const at = [], n = [], index = [], point = (g, t) => applePoint(g, cos(t), sin(t))
  for (let j = 0; j <= rows; j++) for (let k = 0; k < cols; k++) {
    const t = clamp((PI * j) / rows, 0.03, PI - 0.03), g = (2 * PI * k) / cols, e = 1e-3, p = point(g, t), q = point(g + e, t).map((v, m) => v - p[m]), s = point(g, t + e).map((v, m) => v - p[m]); at.push(p); n.push(norm(cross(q, s)))
    if (j) { const A = (j - 1) * cols + k, B = (j - 1) * cols + ((k + 1) % cols); if (j > 1 || rows > 9) index.push(A, B, A + cols); if (j < rows || rows > 9) index.push(B, B + cols, A + cols) }
  }
  return { at, n, index }
}
const SHAPES = [[16, 11], [7, 5], [6, 4], [4, 2]].map((v) => appleShape(...v))
/** detail 0 to 3. unit: corners in the frame of the fruit with radius 1, for an apple that a solver moves (vertex function nearPlace). */
function addApple(out, a, detail, facts, R, unit = false) {
  const { wind, pull } = facts, i = max(0, a.node), code = 8 * (unit ? a.wish + 1 : pull.group[i]), weight = unit ? 1 : pull.weight[i], hue = R.u(), first = out.count, shape = SHAPES[detail], sun = a.sun ?? 1, sky = a.lit ?? 1, r = unit ? 1 : a.r, [cx, cy, cz] = unit ? [0, 0, 0] : a.centre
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
/** Free line from the camera to the person, in the direction (0.73, 0.68). */
export const VIEW = [{ a: [0.05, 1.6, 0], b: [1.25, 1.5, 1.15], r: 0.2 }, { a: [1.05, 1.0, 1.0], b: [2.9, 1.15, 2.75], r: 0.7 }]
/**
 * All trees. list: [x, z, near, tall]; the first one carries the wished fruit. wishes: [{ at: [x, y, z], r, stalk }]. spaces: capsules without wood and leaves. sun: direction to the sun.
 * forms: number of different trees behind the first one; each is turned, mirrored and scaled. most, detail, next, away: numbers of leaves.
 */
export function orchardTrees(list, { seed = 4, wishes = PLACES, spaces = [PERSON[0], ...VIEW], sun = [0.42, 0.6, 0.68], forms = 5, ...leaves } = {}) {
  const t0 = performance.now(), still = mesh(180000), near = mesh(24000), trees = [], limbs = [], stats = { leaves: 0, apples: 0, level: [0, 0, 0] }, R = random(seed + 900), stock = []
  list.forEach(([x, z, close, tall], k) => {
    const level = k ? (close ? 1 : 2) : 0, before = still.triangles + near.triangles; let tree
    if (!k) tree = growAppleTree({ seed, at: [x, 0, z], wishes, spaces, sun })
    else { // the near ones are the first forms; no form comes twice in a row
      const m = (k - 1) % forms, turn = R.range(0, 2 * PI), mirror = R.u() < 0.5, size = (tall ? 1.08 : 1) * R.range(0.9, 1.1), c = cos(turn), s = sin(turn), own = [c * sun[0] - s * sun[2], sun[1], (s * sun[0] + c * sun[2]) * (mirror ? -1 : 1)] // the sun in the frame of the form
      stock[m] ??= growAppleTree({ seed: seed + 20 + m, grain: m < 3 ? 1.25 : 1.6 }); tree = relight(stock[m], own); tree.frame = { turn, mirror, size, at: [x, 0, z] }; tree.form = m
    }
    const facts = { wind: windOf(tree, true), pull: pullsOf(tree), near: nearOf(tree) }, to = (own) => (own ? near : still), r = random(tree.seed + 5)
    still.frame(tree.frame); addWood(tree, level, to, facts); stats.leaves += addLeaves(tree, level, to, facts, leaves)
    for (const a of tree.apples) if (!a.missed && (level < 2 || r.u() < 0.4)) { const own = a.wish >= 0 || facts.near[a.node]; addApple(to(own), a, own || (!level && hypot(a.centre[0] - 0.5, a.centre[1] - 1.4, a.centre[2]) < 1) ? 0 : level + 1, facts, r, a.wish >= 0); stats.apples++ }
    if (close) { const { wood } = tree, f = tree.frame; for (let i = 1; i < wood.count; i++) if (wood.radius[i] > 0.014 && wood.kind[i]) { if (!f) limbs.push([wood.x[i], wood.y[i], wood.z[i], wood.radius[i]]); else { const c = cos(f.turn), s = sin(f.turn), q = wood.z[i] * (f.mirror ? -1 : 1); limbs.push([f.at[0] + f.size * (c * wood.x[i] + s * q), f.size * wood.y[i], f.at[2] + f.size * (c * q - s * wood.x[i]), f.size * wood.radius[i]]) } } }
    stats.level[level] += still.triangles + near.triangles - before; trees.push(tree)
  })
  const fruit = trees[0].apples.filter((a) => a.wish >= 0).sort((a, b) => a.wish - b.wish)
  return { still, near, limbs, fruit, trees, stats: Object.assign(stats, { still: still.triangles, near: near.triangles, corners: still.count + near.count, bytes: (still.count + near.count) * CORNER.arrayStride + 12 * (still.triangles + near.triangles), ms: performance.now() - t0 }) }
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
export function nearValues(orchard) {
  const data = new Float32Array(4 + 16 * MOST_FRUIT), tree = orchard.trees[0], { bough, shoot, a, b } = windOf(tree, true), fruit = orchard.fruit
  const values = {
    data, time: 0, wind: 0.6, way: [0.8, 0.6],
    /** The way that the wind moves a node: the same sum as treeWind in WGSL. */
    sway(i) {
      const [x, z] = values.way, t = values.time, p = a[i] * 6.2832, q = b[i] * 6.2832, s = (sin(1.7 * t + p) + 0.5 * sin(2.9 * t + 1.7 * p)) * 0.5, g = (sin(5.3 * t + q) + 0.6 * sin(8.1 * t + 2.3 * q)) * 0.5, B = bough[i] * SWAY.bough * values.wind, C = shoot[i] * SWAY.shoot * values.wind
      return [B * x * (0.4 + s) + C * (x * g - z * 0.5 * s), -B * 0.35 * abs(s) + C * 0.3 * g, B * z * (0.4 + s) + C * (z * g + x * 0.5 * s)]
    },
    /** An apple on the tree hangs from the end of its branch; pull: how far a hand has moved that end (m). */
    hang(k, pull = [0, 0, 0]) {
      const f = fruit[k], w = values.sway(max(0, f.node)), o = 4 + 16 * k, h = f.at.map((v, m) => v + w[m] + pull[m])
      data.set([...pull, 0], o); data.set([h[0], h[1] - f.r - f.stalk, h[2], f.r], o + 4); data.set([0, 0, 0, 1], o + 8); data.set([...h, 1], o + 12)
    },
    /** An apple that a solver moves: centre, turn (x, y, z, w), end of the stalk on the wood, or null when it is picked; then the branch springs back by `pull`. */
    place(k, centre, turn, end = null, pull = [0, 0, 0]) { const o = 4 + 16 * k; data.set([...pull, 0], o); data.set([...centre, fruit[k].r], o + 4); data.set(turn, o + 8); data.set(end ? [...end, 1] : [0, 0, 0, 0], o + 12) },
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
// Old bark: plates with cracks between them, longer along the wood. Smooth on young wood. Height 0 to 1; at in metres.
fn barkHeight(at:vec3f,r:f32)->f32{
 let q=at*vec3f(1.,1.,.42); let warp=treeNoise(q*38.)*.55; let a=treeNoise(q*62.+warp); let b=treeNoise(q*150.+7.);
 let crack=smoothstep(.02,.34,abs(a-.5)*2.); return (crack*.72+.28*b)*smoothstep(.004,.03,r)+.22*b;
}
struct Step { px:vec3f, py:vec3f, qx:vec4f, qy:vec4f }
/** Call it at the start of the fragment function, where all points go the same way. */
fn treeStep(i:Tree)->Step{ return Step(dpdx(i.p),dpdy(i.p),dpdx(i.q),dpdy(i.q)); }
fn barkOf(i:Tree,s:Step,v:vec3f)->Surface{
 let size=vec3f(${WIDE},${WIDE},${LONG}); let at=i.q.xyz*size; let r=i.q.w*${WIDE}; let young=i.light.z; var n=normalize(i.n); let foot=max(length(s.px),length(s.py)); let clear=1.-smoothstep(.002,.012,foot);
 let h=barkHeight(at,r);
 if(clear>0.){ // the slope of the bark turns the normal: heights one point to the right and one down
  let deep=clear*(.0006+.0042*smoothstep(.004,.06,r)); let hx=(barkHeight(at+s.qx.xyz*size,r)-h)*deep; let hy=(barkHeight(at+s.qy.xyz*size,r)-h)*deep;
  let a=cross(s.py,n); let b=cross(n,s.px); let d=dot(s.px,a); n=normalize(abs(d)*n-sign(d)*(hx*a+hy*b)+n*1e-12);
 }
 let old=smoothstep(.55,.1,young); var c=i.c*mix(1.,.38+.85*mix(.62,h,clear),old); c*=.86+.28*treeNoise(i.p*5.);
 let flat=normalize(i.n); let shade=.5-.5*dot(normalize(flat.xz+1e-4),normalize(L.sunTo.xz)); // lichen likes the side away from the sun and the upper side
 let patch=treeNoise(i.p*16.)*.62+treeNoise(i.p*61.)*.38; let lichen=smoothstep(.60,.70,patch+.13*shade+.10*flat.y)*step(young,.7);
 c=mix(c,mix(vec3f(.21,.25,.155),vec3f(.31,.33,.25),treeNoise(i.p*210.)),lichen*.82); c=mix(c,vec3f(.42,.27,.035),smoothstep(.70,.76,treeNoise(i.p*37.+31.)*.6+treeNoise(i.p*120.)*.4)*.75*step(young,.7));
 var open=i.light.y; if(young>.86){ let ring=treeNoise(vec3f(length(at.xy)*420.,0.,2.)); if(young>.96){ c=vec3f(.010,.007,.005); open*=.3; } else { c=mix(vec3f(.30,.20,.105),vec3f(.20,.15,.10),ring); } }
 return Surface(c,n,vec3f(0.),mix(.85,.5,smoothstep(.2,.7,young)*step(young,.85)),mix(.5,1.,step(.3,young)),open*(.55+.45*h));
}
fn leafOf(i:Tree,s:Step,v:vec3f)->Surface{
 var n=normalize(i.n); let top=dot(n,v)>0.; if(!top){ n=-n; } let u=abs(i.q.x); let t=i.q.y; let foot=max(length(s.px),length(s.py))/max(i.q.w*.5,.01); // size of a point against the leaf
 let clear=1.-smoothstep(.02,.07,foot); let mid=smoothstep(.045+foot,.012,u)*step(1e-5,t); let w=(t-.30*u*(1.-.3*u))*8.5; let side=smoothstep(.13,.02,abs(fract(w)-.5))*smoothstep(1.,.2,u)*step(.03,t);
 let vein=clear*max(mid,side*.45); let patchy=.88+.24*treeNoise(vec3f(i.q.x*3.,t*5.,i.q.z*90.)); let raised=sin((fract(w)-.5)*6.2832)*clear*.10*(1.-u); n=normalize(n+cross(n,normalize(s.px+1e-6))*raised);
 var c=i.c*patchy; var thin=vec3f(.33,.47,.055)*mix(1.,.55,vein)*patchy; if(i.light.z>.5){ thin=vec3f(.62,.42,.05); }
 if(top){ c=mix(c,c*1.7+vec3f(.02,.025,.008),vein*.75); return Surface(c,n,thin*.62,.40,1.,i.light.y); }
 c=mix(c,vec3f(.185,.225,.135),.68); c=mix(c,c*1.25,vein); return Surface(c,n,thin*.62,.8,.35,i.light.y); // pale, matt and with fine hair below
}
fn appleOf(i:Tree,s:Step,v:vec3f)->Surface{
 let n=normalize(i.n); let o=i.q.xyz*1.25; let hue=i.q.w; let around=atan2(o.z,o.x); let wide=length(o.xz); let foot=max(length(s.qx.xyz),length(s.qy.xyz))*1.25; let clear=1.-smoothstep(.02,.07,foot);
 let stripe=treeNoise(vec3f(cos(around)*7.,sin(around)*7.,o.y*1.1+hue*50.))*.6+treeNoise(vec3f(cos(around)*19.,sin(around)*19.,o.y*2.+9.))*.4; let cheek=dot(n,L.sunTo.xyz)*.30+.13*o.y+(hue-.38)*.75+(treeNoise(o*1.3+hue*70.)-.5)*.7;
 let red=smoothstep(-.22,.42,cheek+(stripe-.5)*.95); let ground=mix(vec3f(.47,.47,.075),vec3f(.62,.44,.065),smoothstep(.2,.8,treeNoise(o*2.+hue*30.)));
 var c=mix(ground,mix(vec3f(.50,.085,.030),vec3f(.27,.014,.014),smoothstep(.35,.8,stripe)),red);
 let dots=treeNoise(o*27.); c=mix(c,vec3f(.62,.50,.24),smoothstep(.80,.88,dots)*.55*clear); // small pale spots
 let top=smoothstep(.42,.12,wide)*step(0.,o.y); c=mix(c,vec3f(.21,.17,.045),top*.75); let low=smoothstep(.20,.07,wide)*step(o.y,0.); c=mix(c,vec3f(.035,.022,.012),low);
 return Surface(c,n,vec3f(0.),.27+.06*dots,1.,i.light.y*(1.-.55*top-.4*low));
}
fn treeSurface(i:Tree,s:Step,v:vec3f)->Surface{ if(i.kind==${LEAF}u){ return leafOf(i,s,v); } if(i.kind==${APPLE}u){ return appleOf(i,s,v); } return barkOf(i,s,v); }
struct Both { bright:vec3f, soft:vec3f }
/** Light of the sun (bright) and of the sky (soft) apart, so that a shadow can still take the first one away. sun: colour of the sun times its share. */
fn treeLight(s:Surface,v:vec3f,sun:vec3f)->Both{
 let to=L.sunTo.xyz; let nl=dot(s.n,to); let nv=sat(dot(s.n,v)); let edge=.04+.96*pow(1.-nv,5.);
 let bright=(s.albedo*sat(nl)+s.through*sat(-nl))/PI*sun+s.gloss*ggx(s.n,v,to,s.rough,.04)*sun;
 let soft=((s.albedo*(skyAt(s.n)+L.fillColour.rgb*sat(dot(s.n,L.fillTo.xyz))*.6)+s.through*skyAt(-s.n)*.6)/PI+s.gloss*edge*(1.-s.rough)*.5*skyAt(reflect(-v,s.n)))*(.12+.88*s.open); return Both(bright,soft);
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
