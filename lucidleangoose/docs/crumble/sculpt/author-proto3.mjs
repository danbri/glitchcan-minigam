// Crumble's torso and head as a Dreams-style stroke list, built to the
// reference sheet (docs/crumble/crumble-reference-v1.jpg): coarse to fine.
// 1 big soft forms; 2 deliberate sags; 3 a fine puff layer; 4 the head;
// 5 the toasted crust cap of slabs with a draped, rolled edge, cracks and
// drips; 6 the furnace split. Writes a stroke list for bake.mjs.
//   node author-proto3.mjs <strokes.json>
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
  dark: [0.22, 0.085, 0.025], charred: [0.1, 0.027, 0.005], amber: [0.6, 0.27, 0.045], horn: [0.13, 0.05, 0.03],
  crust: [0.33, 0.1, 0.018], molten: [0.95, 0.34, 0.03], core: [1.0, 0.68, 0.2], ember: [0.5, 0.1, 0.02], socket: [0.09, 0.035, 0.015],
}
// ---- 1. Big soft forms: a heavy pear, widest at the shoulders, with a
// hump behind and above the head as the tallest point.
const big = [
  [[0, 14.4, 0], [5.7, 7.0, 4.3]],
  [[0, 18.4, 0.2], [7.3, 2.6, 4.0]], // the pale shoulder mass: the widest form
  [[0, 21.0, -2.1], [4.2, 2.7, 3.0]], // the hump
  [[0, 10.7, 0.7], [4.8, 3.4, 3.9]],
  [[0, 8.5, 0], [4.9, 2.2, 3.5]],
  [[5.9, 18.3, 0.5], [3.0, 1.9, 2.7]], // shoulder shelves, wide and sloping
  [[-5.9, 18.3, 0.5], [3.0, 1.9, 2.7]],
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
// Three sizes, slumped downward; the stretched upper chest stays smooth.
const stretched = (p) => p[2] > 2 && p[1] > 14.5 && p[1] < 18.5 && Math.abs(p[0]) < 4
for (const [n, r0, r1, depth, k] of [[50, 1.0, 1.6, 0.9, 0.9], [220, 0.5, 0.8, 0.87, 0.5], [380, 0.22, 0.38, 0.8, 0.22]]) {
  for (const [p, g] of onSurface(n, (p) => p[1] > 7.2 && !(r0 < 0.4 && stretched(p)))) {
    const r = r0 + (r1 - r0) * rnd()
    sph(p.map((x, i) => x - g[i] * depth * r - (i === 1 ? 0.25 * r : 0)), r, jit(P.vanilla, 0.015), k)
  }
}
// Horizontal fold creases across the belly and flanks.
for (const [y, w] of [[9.6, 4.2], [11.8, 4.6], [12.9, 3.0]]) {
  for (const s of [1, -1]) {
    const a = project([s * 0.6, y, 6]), b = project([s * w, y - 0.5, 4])
    add({ t: 'capsule', a, b, ra: 0.16, rb: 0.08, k: 0.25, op: 'cut', col: P.cream })
  }
}
// ---- 4. The head: low and forward of the chest, a solid skull and jaw.
const H = [0, 19.6, 5.0]
const at = (d) => H.map((x, i) => x + d[i])
ell(at([0, 0.1, -0.3]), [2.4, 2.05, 2.3], P.vanilla, 1.1)
ell(at([0, -1.25, 0.75]), [2.3, 1.0, 1.85], P.vanilla, 0.7) // the jaw
ell(at([0, -1.95, 1.4]), [1.35, 0.6, 0.85], P.vanilla, 0.5) // chin, with volume underneath
for (const s of [1, -1]) ell(at([s * 1.55, -0.55, 0.9]), [1.1, 1.0, 1.0], P.vanilla, 0.9) // cheeks
ell(at([0, -0.9, -1.6]), [2.6, 1.8, 1.8], P.vanilla, 1.8) // the back of the skull and jaw grow into the shoulders
for (const s of [1, -1]) ell(at([s * 2.3, -1.4, -0.4]), [1.4, 1.2, 1.4], P.vanilla, 1.6)
// A continuous brow shelf of dark crust, overhanging the eyes.
// The brow: a cracked crust ledge grown out of the crown plates, rounded below.
ell(at([0, 1.05, 1.35]), [2.45, 0.7, 1.25], P.crust, 0.6)
ell(at([0, 0.55, 2.1]), [0.6, 0.55, 0.55], P.crust, 0.45) // the nose bridge between the sockets
add({ t: 'ellipsoid', c: at([0, 1.25, 1.2]), r: [2.6, 0.9, 1.6], k: 0.3, op: 'paint', col: P.charred })
for (const s of [1, -1]) add({ t: 'capsule', a: at([s * 0.5, 1.75, 1.6]), b: at([s * 1.4, 1.2, 2.45]), ra: 0.14, rb: 0.08, k: 0.05, op: 'cut', col: P.golden })
// Toasting on the cheeks and jaw tops, the body's puffs on the jaw.
for (const s of [1, -1]) add({ t: 'ellipsoid', c: at([s * 1.6, 0.0, 1.2]), r: [1.0, 0.6, 1.0], k: 0.4, op: 'paint', col: P.golden })
for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI - Math.PI / 2; sph(at([2.1 * Math.sin(a), -1.0 - 0.9 * rnd(), 0.75 + 1.4 * Math.cos(a)]), 0.22 + 0.15 * rnd(), P.vanilla, 0.18) }
for (const s of [1, -1]) ell(at([s * 1.6, 0.8, 1.2]), [0.9, 0.5, 0.8], P.caramel, 0.3)
// The crown: a few small slabs on top of the skull.
for (const [dx, dz] of [[0, -0.4], [1.0, -0.8], [-1.0, -0.8], [0.55, 0.4], [-0.6, 0.35]]) {
  const p = at([dx, 2.0 - 0.3 * Math.abs(dx), dz])
  ell(p, [0.85, 0.28, 0.7], jit(P.caramel, 0.2), 0.12, { frame: frame(nrm([dx * 0.4, 1, dz * 0.4]), rnd() * 3) })
}
// Deep sockets and embers set back in the shadow of the brow.
for (const s of [1, -1]) {
  add({ t: 'ellipsoid', c: at([s * 0.9, 0.2, 2.15]), r: [0.62, 0.48, 0.9], k: 0.2, op: 'cut', col: P.socket })
  sph(at([s * 0.9, 0.18, 1.35]), 0.3, P.molten, 0.05, { glow: 0.9 })
  sph(at([s * 0.9, 0.18, 1.5]), 0.17, P.core, 0.05, { glow: 1 })
}
// A wide, low mouth slit, recessed, with a dim ember inside.
ell(at([0, -1.75, 1.75]), [1.9, 0.6, 1.2], P.vanilla, 0.6) // the undershot lower jaw
add({ t: 'ellipsoid', c: at([0, -1.1, 2.4]), r: [1.6, 0.26, 1.1], k: 0.15, op: 'cut', col: P.socket })
ell(at([0, -1.05, 1.3]), [1.3, 0.12, 0.3], P.ember, 0.05, { glow: 0.2 })
// Horns of burnt sugar, thick at the root, curving out, up and back.
for (const s of [1, -1]) {
  let prev = at([s * 1.5, 1.55, 0.2])
  sph(prev, 0.85, P.charred, 0.3)
  for (let t = 0.1; t <= 1.0001; t += 0.1) {
    const q = at([s * (1.5 + 1.5 * Math.sin(t * 1.9) - 1.1 * t * t), 1.55 + 2.5 * t - 0.4 * t * t, 0.2 - 0.9 * t * t])
    cap(prev, q, 0.8 * (1 - 0.8 * (t - 0.1)), 0.8 * (1 - 0.8 * t), P.horn, 0.12)
    if (t < 0.45) add({ t: 'sphere', c: q, r: 0.86 * (1 - 0.8 * t), k: 0.05, op: 'paint', col: rnd() < 0.5 ? P.charred : P.dark }) // bubbled rings
    prev = q
  }
}
// ---- 5. The crust cap: a thin shell on the up-facing tops of the hump,
// shoulders and crown, about 15% of the front silhouette. Painted flush first
// (no added volume), then raised plates with crisp blends, then cracks.
const theta = (p) => Math.atan2(p[0], p[2])
const edgeY = (t) => 18.9 - 0.9 * Math.sin(t) ** 2 + 0.55 * Math.sin(3 * t + 1) + 0.35 * Math.sin(7 * t + 2)
const faceZone = (p) => len(sub(p, H)) < 3.0 && p[2] > 3
const tongue = (p) => 1.0 + 0.9 * Math.sin(5 * theta(p) + 0.7) // plate tongues hang 0-2 m lower
const inCap = (p, g) => p[1] > edgeY(theta(p)) - Math.max(0, tongue(p)) && g[1] > 0.12 && !faceZone(p)
for (const [p, g] of onSurface(1400, inCap, 0.45)) add({ t: 'sphere', c: p, r: 0.55, k: 0.25, op: 'paint', col: P.crust })
const slabs = []
for (const [p, g] of onSurface(5000, inCap)) {
  const high = sm(19.0, 23.0, p[1]) * 0.6 + sm(4, 7, Math.abs(p[0])) * 0.4
  const r = 0.55 + 0.7 * high + 0.25 * rnd()
  if (slabs.some(([q, , s]) => len(sub(p, q)) < 0.9 * (r + s))) continue
  slabs.push([p, g, r])
}
for (const [p, g, r] of slabs) {
  // One flat value per plate: charred on up-facing tops and the hump, golden
  // only near the lower edge.
  const top = sm(0.55, 0.9, g[1]) * (0.5 + 0.5 * sm(19.5, 22.5, p[1]))
  const low = 1 - sm(0, 1.2, p[1] - (edgeY(theta(p)) - Math.max(0, tongue(p))))
  let col = P.crust.map((x, i) => x + (P.charred[i] - x) * top)
  col = col.map((x, i) => x + (P.golden[i] - x) * low * 0.7)
  col = col.map((x) => x * (0.9 + 0.2 * rnd()))
  ell(p.map((x, i) => x + g[i] * (0.0 + 0.06 * rnd())), [r * (1.2 + 0.4 * rnd()), 0.2 + 0.08 * rnd(), r * (0.55 + 0.25 * rnd())], col, 0.08, { frame: frame(g, rnd() * Math.PI) })
}
// Cracks: branching V-cuts 0.2-0.5 m wide (at least two voxels), pale inside
// in some of them.
for (let c = 0; c < 16; c++) {
  let [p, g] = onSurface(1, (p, g) => inCap(p, g) && g[1] > 0.4)[0] ?? []
  if (!p) continue
  let dir = nrm(cross(g, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]))
  const width = 0.2 + 0.15 * rnd(), pale = rnd() < 0.25
  for (let s = 0; s < 3 + Math.floor(rnd() * 4); s++) {
    const q = project(p.map((x, i) => x + dir[i] * (0.7 + 0.6 * rnd())))
    if (!inCap(q, grad(q))) break
    add({ t: 'capsule', a: p, b: q, ra: width, rb: width * 0.8, k: 0.08, op: 'cut', col: pale ? P.cream : P.dark })
    if (rnd() < 0.3) { const d2 = nrm(cross(g, dir)); add({ t: 'capsule', a: q, b: project(q.map((x, i) => x + d2[i] * 0.9)), ra: width * 0.7, rb: 0.08, k: 0.06, op: 'cut', col: P.dark }) }
    dir = nrm(dir.map((x) => x + 0.7 * (rnd() - 0.5)))
    p = q
  }
}
// Drips, grouped: under the shoulder fronts and the plate tongues, glossy
// amber, 0.12-0.45 m thick and 0.5-3 m long, some bent.
function drip(top, length, r, bend = 0) {
  const mid = [top[0] + bend * 0.3, top[1] - length * 0.55, top[2] + 0.12]
  const b = [top[0] + bend, top[1] - length, top[2] + 0.15]
  cap(top, mid, r, r * 0.8, P.amber, 0.22)
  cap(mid, b, r * 0.8, r * 0.6, P.amber, 0.15)
  sph([b[0], b[1] - r * 0.2, b[2]], r * 0.95, P.amber, 0.12)
}
const lowEdge = onSurface(600, (p, g) => {
  const e = edgeY(theta(p)) - Math.max(0, tongue(p))
  return !faceZone(p) && p[1] > e - 0.15 && p[1] < e + 0.35 && g[1] > -0.2
})
let dripped = []
for (const [p, g] of lowEdge) {
  const front = p[2] > 0 ? 1 : 0.45
  if (rnd() > 0.35 * front || dripped.some((q) => len(sub(p, q)) < 1.0)) continue
  dripped.push(p)
  drip(p.map((x, j) => x + g[j] * 0.15), 0.5 + 2.5 * rnd() ** 1.6, 0.12 + 0.33 * rnd() ** 2, (rnd() - 0.5) * 0.6)
  add({ t: 'ellipsoid', c: p, r: [0.7, 0.35, 0.7], k: 0.2, op: 'paint', col: P.golden })
}
// Brow drips.
for (const s of [1, -1]) drip(at([s * 1.9, 0.6, 1.6]), 0.8 + 0.6 * rnd(), 0.16)
// ---- 6. The furnace: a vertical almond split, 6.5 m tall and 2 m wide,
// its top near the collar, molten inside, a rim of broken, curled crust
// slabs and one strong drip from the lower lip.
const split = []
for (let t = 0; t <= 1.0001; t += 0.025) {
  const y = 12.0 + 6.4 * t, w = 1.0 * Math.max(0, Math.sin(Math.PI * t)) ** 0.75 + 0.1
  split.push([y, w, project([0, y, 6])[2]])
  add({ t: 'ellipsoid', c: [0, y, split.at(-1)[2]], r: [w, 1.0, 2.7], k: 0.25, op: 'cut', col: P.ember })
}
const mid = split[20]
ell([0, 15.2, mid[2] - 2.0], [1.1, 3.0, 0.9], P.molten, 0.4, { glow: 0.6 })
ell([0, 15.0, mid[2] - 1.6], [0.35, 2.0, 0.35], P.core, 0.35, { glow: 0.95 })
for (const s of [1, -1]) {
  for (let i = 1; i + 1 < split.length; i += 1 + Math.floor(rnd() * 2)) {
    const [y, w, z] = split[i]
    const r = 0.3 + 0.25 * rnd()
    // Curled outward: tilted away from the split.
    ell([s * (w + 0.25 + 0.1 * rnd()), y, z - 0.05], [r * 1.2, r, 0.18 + 0.08 * rnd()], P.charred.map((x) => x * (0.8 + 0.6 * rnd())), 0.08, { frame: frame(nrm([s * 0.6, 0, 1]), rnd()) })
  }
  add({ t: 'ellipsoid', c: [s * 1.4, 15.2, mid[2]], r: [1.2, 3.6, 1.0], k: 0.5, op: 'paint', col: P.golden })
}
drip([0.75, 12.6, split[2][2] + 0.1], 1.6, 0.3, 0.15)
drip([-0.6, 12.5, split[1][2] + 0.1], 0.9, 0.18)
writeFileSync(out, JSON.stringify({ bounds: [[-10, 6.5, -7.5], [10, 26.5, 10]], strokes: S }))
console.log(S.length, 'strokes', slabs.length, 'slabs')
