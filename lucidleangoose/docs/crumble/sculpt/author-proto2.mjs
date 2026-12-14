// Crumble's torso and head as a Dreams-style stroke list, built to the
// reference sheet (docs/crumble/crumble-reference-v1.jpg): coarse to fine.
// 1 big soft forms; 2 deliberate sags; 3 a fine puff layer; 4 the head;
// 5 the toasted crust cap of slabs with a draped, rolled edge, cracks and
// drips; 6 the furnace split. Writes a stroke list for bake.mjs.
//   node author-proto2.mjs <strokes.json>
import { writeFileSync } from 'node:fs'
const out = process.argv[2] ?? 'strokes.json'
let seed = 20261214
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
const S = []
const add = (s) => (S.push(s), s)
const len = (v) => Math.hypot(...v)
const sub = (a, b) => a.map((x, i) => x - b[i])
const nrm = (v) => { const l = len(v) || 1; return v.map((x) => x / l) }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const jit = (c, amount) => c.map((x) => Math.max(0, x * (1 + amount * (rnd() * 2 - 1))))
// A frame (rows) whose local Y is n, turned by `spin` about n.
function frame(n, spin = 0) {
  const t = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1]
  let x = nrm(cross(t, n)), z = cross(x, n)
  const c = Math.cos(spin), s = Math.sin(spin)
  ;[x, z] = [x.map((q, i) => c * q + s * z[i]), z.map((q, i) => -s * x[i] + c * q)]
  return [x, n, z]
}
const ell = (c, r, col, k, extra = {}) => add({ t: 'ellipsoid', c, r, col, k, ...extra })
const sph = (c, r, col, k, extra = {}) => add({ t: 'sphere', c, r, col, k, ...extra })
const cap = (a, b, ra, rb, col, k, extra = {}) => add({ t: 'capsule', a, b, ra, rb, col, k, ...extra })

const P = {
  vanilla: [0.93, 0.87, 0.76], cream: [0.96, 0.91, 0.82], golden: [0.78, 0.47, 0.17], caramel: [0.42, 0.19, 0.055],
  dark: [0.22, 0.085, 0.025], charred: [0.11, 0.045, 0.018], amber: [0.6, 0.27, 0.045], horn: [0.13, 0.05, 0.03],
  molten: [0.95, 0.34, 0.03], core: [1.0, 0.68, 0.2], ember: [0.5, 0.1, 0.02], socket: [0.09, 0.035, 0.015],
}
// ---- 1. Big soft forms: a heavy pear, widest at the shoulders, with a
// hump behind and above the head as the tallest point.
const big = [
  [[0, 14.4, 0], [5.7, 7.0, 4.3]],
  [[0, 18.5, 0.1], [6.9, 3.1, 4.1]],
  [[0, 21.3, -2.1], [4.4, 2.8, 3.1]], // the hump
  [[0, 10.7, 0.7], [4.8, 3.4, 3.9]],
  [[0, 8.5, 0], [4.9, 2.2, 3.5]],
  [[6.5, 18.9, -0.3], [2.6, 2.5, 2.6]],
  [[-6.5, 18.9, -0.3], [2.6, 2.5, 2.6]],
]
for (const [c, r] of big) ell(c, r, P.vanilla, 2.0)
// The analytic coarse field, to place detail strokes on the surface.
const ellD = (p, c, r) => { const q = sub(p, c), k0 = len(q.map((x, i) => x / r[i])), k1 = len(q.map((x, i) => x / (r[i] * r[i]))); return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(...r) }
const sags = [
  [[0, 10.0, 3.3], [3.5, 2.0, 1.5]],
  [[5.0, 12.2, 0.4], [1.5, 3.0, 2.4]],
  [[-5.0, 12.2, 0.4], [1.5, 3.0, 2.4]],
  [[0, 15.0, -3.5], [4.0, 4.4, 1.3]],
]
const coarse = (p) => {
  let a = 1e9
  for (const [c, r, k] of [...big.map(([c, r]) => [c, r, 2.0]), ...sags.map(([c, r]) => [c, r, 1.5])]) {
    const d = ellD(p, c, r), h = Math.max(k - Math.abs(a - d), 0)
    a = Math.min(a, d) - (h * h) / (4 * k)
  }
  return a
}
// ---- 2. A few deliberate sags: the slumped belly, flanks and back.
for (const [c, r] of sags) ell(c, r, P.vanilla, 1.5)
const grad = (p, e = 0.05) => nrm([0, 1, 2].map((i) => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return coarse(a) - coarse(b) }))
function project(p) { for (let s = 0; s < 14; s++) { const d = coarse(p), g = grad(p); p = p.map((x, i) => x - d * g[i]) } return p }
function onSurface(n, accept, minGap = 0) {
  const pts = []
  let tries = 0
  while (pts.length < n && tries++ < n * 80) {
    const p = project([-9 + 18 * rnd(), 7.5 + 17 * rnd(), -7 + 14 * rnd()])
    if (Math.abs(coarse(p)) > 0.04) continue
    const g = grad(p)
    if (!accept(p, g)) continue
    if (minGap && pts.some(([q]) => len(sub(p, q)) < minGap)) continue
    pts.push([p, g])
  }
  return pts
}
// ---- 3. The fine puff layer: low, soft swellings 0.3-0.8 m, nearly flush.
for (const [p, g] of onSurface(420, (p) => p[1] > 7.2)) {
  const r = 0.45 + 0.6 * rnd()
  sph(p.map((x, i) => x - g[i] * 0.86 * r), r, jit(P.vanilla, 0.02), 0.45)
}
// ---- 4. The head: low and forward of the chest, a solid skull and jaw.
const H = [0, 19.6, 5.0]
const at = (d) => H.map((x, i) => x + d[i])
ell(at([0, 0.1, -0.3]), [2.4, 2.05, 2.3], P.vanilla, 1.1)
ell(at([0, -1.25, 0.75]), [2.3, 1.0, 1.85], P.vanilla, 0.7) // the jaw
ell(at([0, -1.95, 1.4]), [1.35, 0.6, 0.85], P.vanilla, 0.5) // chin, with volume underneath
for (const s of [1, -1]) ell(at([s * 1.55, -0.55, 0.9]), [1.1, 1.0, 1.0], P.vanilla, 0.9) // cheeks into the shoulders
for (const s of [1, -1]) ell(at([s * 1.5, -0.05, 1.35]), [0.7, 0.35, 0.6], P.golden, 0.35) // toasted cheek tops
// A continuous brow shelf of dark crust, overhanging the eyes.
ell(at([0, 0.95, 1.55]), [2.5, 0.6, 1.1], P.dark, 0.35)
ell(at([0, 0.55, 2.2]), [0.55, 0.5, 0.5], P.caramel, 0.4) // the nose bridge between the sockets
for (const s of [1, -1]) ell(at([s * 1.6, 0.8, 1.2]), [0.9, 0.5, 0.8], P.caramel, 0.3)
// The crown: a few small slabs on top of the skull.
for (const [dx, dz] of [[0, -0.4], [1.0, -0.8], [-1.0, -0.8], [0.55, 0.4], [-0.6, 0.35]]) {
  const p = at([dx, 2.0 - 0.3 * Math.abs(dx), dz])
  ell(p, [0.85, 0.28, 0.7], jit(P.caramel, 0.2), 0.12, { frame: frame(nrm([dx * 0.4, 1, dz * 0.4]), rnd() * 3) })
}
// Deep sockets and embers set back in the shadow of the brow.
for (const s of [1, -1]) {
  add({ t: 'ellipsoid', c: at([s * 0.9, 0.2, 2.15]), r: [0.62, 0.48, 0.9], k: 0.2, op: 'cut', col: P.socket })
  sph(at([s * 0.9, 0.18, 1.55]), 0.3, P.molten, 0.05, { glow: 0.9 })
}
// A wide, low mouth slit, recessed, with a dim ember inside.
add({ t: 'ellipsoid', c: at([0, -1.05, 2.35]), r: [1.45, 0.2, 0.9], k: 0.15, op: 'cut', col: P.socket })
ell(at([0, -1.05, 1.65]), [1.25, 0.13, 0.35], P.ember, 0.05, { glow: 0.35 })
// Horns of burnt sugar, thick at the root, curving out, up and back.
for (const s of [1, -1]) {
  let prev = at([s * 1.5, 1.55, 0.2])
  sph(prev, 0.85, P.charred, 0.3)
  for (let t = 0.1; t <= 1.0001; t += 0.1) {
    const q = at([s * (1.5 + 1.5 * Math.sin(t * 1.7)), 1.55 + 3.4 * t, 0.2 - 1.0 * t * t])
    cap(prev, q, 0.78 * (1 - 0.82 * (t - 0.1)), 0.78 * (1 - 0.82 * t), P.horn, 0.12)
    prev = q
  }
}
// ---- 5. The crust cap. Its draped lower edge: higher at the front, dipping
// over each shoulder, scalloped.
const theta = (p) => Math.atan2(p[0], p[2])
const edgeY = (t) => 17.9 + 1.1 * Math.cos(t) * 0 - 1.3 * Math.sin(t) ** 2 + 0.45 * Math.sin(5 * t + 1) + 0.25 * Math.sin(11 * t)
const faceZone = (p) => len(sub(p, H)) < 3.3 && p[2] > 2.5
const inCap = (p, g) => p[1] > edgeY(theta(p)) && !faceZone(p) && g[1] > -0.35
// Slabs: Poisson-placed, large on the hump and shoulders, small near the
// edge; caramel, charred on the up-facing tops, each with its own value.
for (const [p, g] of onSurface(900, inCap, 0.55)) ell(p.map((x, i) => x - g[i] * 0.2), [0.75, 0.3, 0.75], jit(P.dark, 0.15), 0.3, { frame: frame(g) })
const slabs = []
for (const [p, g] of onSurface(5000, inCap)) {
  const high = sm(19.0, 23.0, p[1]) * 0.6 + sm(4, 7, Math.abs(p[0])) * 0.4
  const above = p[1] - edgeY(theta(p))
  const r = (0.5 + 0.55 * high) * (0.6 + 0.4 * sm(0, 1.6, above))
  if (slabs.some(([q, , s]) => len(sub(p, q)) < 0.92 * (r + s))) continue
  slabs.push([p, g, r])
}
for (const [p, g, r] of slabs) {
  const top = sm(0.45, 0.95, g[1]) * (0.6 + 0.4 * sm(20, 23, p[1]))
  let col = P.caramel.map((x, i) => x + (P.charred[i] - x) * top)
  col = jit(col, 0.2)
  // Pressed nearly flush, blended into each other: one crust with seams.
  ell(p.map((x, i) => x - g[i] * 0.1), [r * (1.05 + 0.3 * rnd()), 0.3 + 0.12 * rnd(), r * (0.85 + 0.3 * rnd())], col, 0.14, { frame: frame(g, rnd() * Math.PI) })
}
// A golden toasted band just below the slabs, then the rolled lip of the edge.
const edge = []
for (let i = 0; i <= 160; i++) {
  const t = -Math.PI + (2 * Math.PI * i) / 160
  const y = edgeY(t)
  const p = project([7 * Math.sin(t), y, 7 * Math.cos(t)])
  if (Math.abs(p[1] - y) > 0.6 || faceZone(p)) { edge.push(null); continue }
  edge.push(p)
}
for (let i = 0; i + 1 < edge.length; i++) {
  const a = edge[i], b = edge[i + 1]
  if (!a || !b) continue
  const ga = grad(a), gb = grad(b)
  sph(a.map((x, j) => x - ga[j] * 0.2 - (j === 1 ? 0.35 : 0)), 0.55, jit(P.golden, 0.15), 0.4)
  cap(a.map((x, j) => x + ga[j] * 0.05), b.map((x, j) => x + gb[j] * 0.05), 0.3 + 0.08 * rnd(), 0.3, jit([0.55, 0.28, 0.08], 0.15), 0.25)
}
// Cracks: a few carved fissures of varying width across the cap; only these
// show the white marshmallow inside.
for (let c = 0; c < 14; c++) {
  let [p, g] = onSurface(1, (p, g) => inCap(p, g) && p[1] > edgeY(theta(p)) + 0.8)[0] ?? []
  if (!p) continue
  let dir = nrm(cross(g, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]))
  const width = 0.13 + 0.2 * rnd() ** 2
  for (let s = 0; s < 4 + Math.floor(rnd() * 5); s++) {
    const q = project(p.map((x, i) => x + dir[i] * (0.5 + 0.6 * rnd())))
    if (!inCap(q, grad(q))) break
    add({ t: 'capsule', a: p, b: q, ra: width, rb: width * (0.6 + 0.5 * rnd()), k: 0.06, op: 'cut', col: rnd() < 0.6 ? P.cream : P.golden })
    dir = nrm(dir.map((x) => x + 0.6 * (rnd() - 0.5)))
    p = q
  }
}
// Drips from the lip: glossy amber, 1-3 m, with a bulb at the tip.
function drip(top, length, r) {
  const b = [top[0], top[1] - length, top[2] + 0.1]
  cap(top, b, r, r * 0.6, P.amber, 0.22)
  sph([b[0], b[1] - r * 0.25, b[2]], r * 1.0, P.amber, 0.16)
}
const lip = edge.filter(Boolean)
for (let i = 3; i < lip.length; i += 4 + Math.floor(rnd() * 14)) {
  if (rnd() < 0.25) continue
  const p = lip[i], g = grad(p)
  drip(p.map((x, j) => x + g[j] * 0.25), 0.5 + 2.8 * rnd() ** 1.5, 0.16 + 0.16 * rnd())
}
// ---- 6. The furnace: a vertical split in the chest, molten inside, with a
// cracked, charred caramel rim and drips from its lower lip.
const split = []
for (let t = 0; t <= 1.0001; t += 0.025) {
  const y = 11.0 + 5.7 * t, w = 1.75 * Math.max(0, Math.sin(Math.PI * t)) ** 0.8 + 0.12
  split.push([y, w, project([0, y, 6])[2]])
  add({ t: 'ellipsoid', c: [0, y, split.at(-1)[2]], r: [w, 1.0, 2.9], k: 0.3, op: 'cut', col: P.ember })
}
ell([0, 13.9, split[20][2] - 2.2], [1.45, 2.8, 1.0], P.molten, 0.4, { glow: 0.55 })
ell([0, 13.7, split[20][2] - 1.75], [0.6, 1.6, 0.45], P.core, 0.4, { glow: 0.85 })
for (const s of [1, -1]) {
  for (let i = 0; i + 2 < split.length; i += 2) {
    const [y0, w0, z0] = split[i], [y1, w1, z1] = split[i + 2]
    cap([s * (w0 + 0.1), y0, z0 - 0.12], [s * (w1 + 0.1), y1, z1 - 0.12], 0.22 + 0.2 * w0, 0.22 + 0.2 * w1, jit(P.dark, 0.2), 0.12)
    // Broken chips along the rim.
    if (rnd() < 0.5) add({ t: 'sphere', c: [s * (w0 + 0.38), y0, z0 + 0.05], r: 0.16 + 0.12 * rnd(), k: 0.05, op: 'cut', col: P.golden })
  }
}
for (const [dx, l] of [[-0.45, 1.4], [0.25, 2.2], [0.75, 1.0]]) drip([dx, 11.15, split[0][2] - 0.05], l, 0.24)
writeFileSync(out, JSON.stringify({ bounds: [[-10, 6.5, -7.5], [10, 26.5, 10]], strokes: S }))
console.log(S.length, 'strokes', slabs.length, 'slabs')
