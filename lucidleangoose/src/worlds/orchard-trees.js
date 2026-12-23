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
const APART = [(r) => (r > 0.05 ? 0 : r > 0.006 ? 0.07 : 0.13), (r) => (r > 0.05 ? 0.11 : r > 0.015 ? 0.17 : 0.26), (r) => (r > 0.05 ? 0.3 : 0.5)] // m between rings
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
const SHAPES = [[20, 14], [9, 7], [5, 4]]
/** An apple with its stalk. unit: corners in the frame of the fruit with radius 1, for an apple that a solver moves (vertex function nearPlace). */
function addApple(out, a, level, facts, R, unit = false) {
  const [cols, rows] = SHAPES[level], { wind, pull } = facts, i = max(0, a.node), group = unit ? a.wish + 1 : pull.group[i], weight = unit ? 1 : pull.weight[i], hue = R.u(), first = out.count
  const hang = norm([a.at[0] - a.centre[0], a.at[1] - a.centre[1], a.at[2] - a.centre[2]]), tilt = R.vary(0.3), up = unit ? [0, 1, 0] : norm([hang[0] + tilt, hang[1], hang[2] + tilt * 0.6]), u = norm(cross(up, abs(up[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0])), w = cross(u, up), spin = R.range(0, 6.3), r = unit ? 1 : a.r, c = unit ? [0, 0, 0] : a.centre
  const put = (q) => [0, 1, 2].map((k) => u[k] * q[0] + up[k] * q[1] + w[k] * q[2]), corner = (p, n, kind, col, q, age) => out.corner(p[0], p[1], p[2], n[0], n[1], n[2], weight, kind + 8 * group, ...col, ...q, a.sun ?? 1, a.lit ?? 1, age, wind.bough[i], wind.a[i], wind.shoot[i], wind.b[i])
  const point = (g, t) => applePoint(g + spin, cos(t), sin(t))
  for (let j = 0; j <= rows; j++) for (let k = 0; k < cols; k++) {
    const t = clamp((PI * j) / rows, 0.03, PI - 0.03), g = (2 * PI * k) / cols, e = 1e-3, p = point(g, t), q = point(g + e, t).map((v, m) => v - p[m]), s = point(g, t + e).map((v, m) => v - p[m]), m = norm(cross(q, s))
    corner(put(p).map((v, x) => c[x] + v * r), put(m), APPLE, [0.7, 0.2, 0.12], [p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, hue], 0)
    if (!j) continue
    const A = first + (j - 1) * cols + k, B = first + (j - 1) * cols + ((k + 1) % cols); if (j > 1 || level < 2) out.tri(A, B, A + cols); if (j < rows || level < 2) out.tri(B, B + cols, A + cols)
  }
  if (level > 1) return
  // The stalk: from the hollow at the top to the wood, with a small bend. In the near part the vertex function sets both ends.
  const n = level ? 1 : 4, from = c.map((v, k) => v + up[k] * r * 0.55), v0 = u, v1 = w
  for (let s = 0; s <= n; s++) for (let k = 0; k < 4; k++) {
    const t = s / n, g = (PI * k) / 2, e = v0.map((v, m) => v * cos(g) + v1[m] * sin(g)), bend = 0.0025 * sin(PI * t), thick = 0.0013 + 0.0011 * t ** 3
    corner(unit ? [cos(g), t, sin(g)] : from.map((v, m) => v + (a.at[m] - v) * t + e[m] * thick + v0[m] * bend), unit ? [cos(g), 0, sin(g)] : e, unit ? STALK : BARK, [0.42, 0.33, 0.17], [0, 0, t * 0.01, 0.004], 0.7)
    if (s) { const o = out.count - 1, A = o - 4, B = k < 3 ? o - 3 : o - 7, C = k < 3 ? o + 1 : o - 3; if (k < 3) { out.tri(A, o, B); out.tri(B, o, C) } else { out.tri(A, o, B); out.tri(B, o, C) } }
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
    for (const a of tree.apples) if (!a.missed && (level < 2 || r.u() < 0.6)) { const own = a.wish >= 0 || facts.near[a.node]; addApple(to(own), a, own || (!level && hypot(a.centre[0] - 0.5, a.centre[1] - 1.4, a.centre[2]) < 1.2) ? 0 : max(1, level), facts, r, a.wish >= 0); stats.apples++ }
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
