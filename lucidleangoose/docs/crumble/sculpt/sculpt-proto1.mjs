// Dense SDF sculpt of Crumble's torso and head, baked to a mesh.
// Many small strokes (spheres, ellipsoids, capsules) with blend radii are
// splatted into a voxel grid (each stroke only touches its own bounds),
// then naive surface nets extract the mesh. Per-vertex colour, glow and
// ambient occlusion are baked from the same field and from tag fields.
//   node sculpt.mjs <out-dir> [voxel=0.1]
import { writeFileSync, mkdirSync } from 'node:fs'
const OUT = process.argv[2] ?? 'out'
const VOX = Number(process.argv[3] ?? 0.1)
mkdirSync(OUT, { recursive: true })

// Seeded random numbers, so the sculpt is reproducible.
let seed = 1234567
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
const lo = [-10, 6.5, -7.5], hi = [10, 27, 9.5]
const N = lo.map((l, i) => Math.ceil((hi[i] - l) / VOX) + 1)
const [NX, NY, NZ] = N
const size = NX * NY * NZ
const BIG = 1e9
const field = new Float32Array(size).fill(BIG)
const tags = { crust: new Float32Array(size).fill(BIG), glow: new Float32Array(size).fill(BIG), horn: new Float32Array(size).fill(BIG), drip: new Float32Array(size).fill(BIG), char: new Float32Array(size).fill(BIG) }
const idx = (i, j, k) => (k * NY + j) * NX + i

// Shapes: d(p) for p relative; each returns signed distance (approximate).
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const len = (v) => Math.hypot(v[0], v[1], v[2])
function rotFromNormal(n) {
  // Orthonormal frame whose local Y is n.
  const y = n, t = Math.abs(y[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1]
  let x = [t[1] * y[2] - t[2] * y[1], t[2] * y[0] - t[0] * y[2], t[0] * y[1] - t[1] * y[0]]
  const l = len(x); x = x.map((c) => c / l)
  const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  return [x, y, z]
}
const ellipsoid = (c, r, frame) => ({
  bound: Math.max(...r),
  c,
  d(p) {
    let q = sub(p, c)
    if (frame) q = frame.map((a) => a[0] * q[0] + a[1] * q[1] + a[2] * q[2])
    const k0 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2])
    const k1 = Math.hypot(q[0] / (r[0] * r[0]), q[1] / (r[1] * r[1]), q[2] / (r[2] * r[2]))
    return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(...r)
  },
})
const sphere = (c, r) => ({ bound: r, c, d: (p) => len(sub(p, c)) - r })
const capsule = (a, b, ra, rb) => {
  const ba = sub(b, a), L2 = ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2
  return {
    c: a.map((x, i) => (x + b[i]) / 2), bound: Math.sqrt(L2) / 2 + Math.max(ra, rb),
    d(p) {
      const pa = sub(p, a)
      const h = Math.max(0, Math.min(1, (pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / L2))
      return len([pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h]) - (ra + (rb - ra) * h)
    },
  }
}
// Splat a stroke into the grid. op: 'add' (smooth union), 'cut' (smooth subtract).
let strokes = 0
function splat(shape, k, op = 'add', tag = null) {
  strokes++
  const pad = shape.bound + k + 0.3
  const i0 = Math.max(0, Math.floor((shape.c[0] - pad - lo[0]) / VOX)), i1 = Math.min(NX - 1, Math.ceil((shape.c[0] + pad - lo[0]) / VOX))
  const j0 = Math.max(0, Math.floor((shape.c[1] - pad - lo[1]) / VOX)), j1 = Math.min(NY - 1, Math.ceil((shape.c[1] + pad - lo[1]) / VOX))
  const k0 = Math.max(0, Math.floor((shape.c[2] - pad - lo[2]) / VOX)), k1 = Math.min(NZ - 1, Math.ceil((shape.c[2] + pad - lo[2]) / VOX))
  const p = [0, 0, 0], T = tag && tags[tag]
  for (let kk = k0; kk <= k1; kk++) {
    p[2] = lo[2] + kk * VOX
    for (let j = j0; j <= j1; j++) {
      p[1] = lo[1] + j * VOX
      for (let i = i0; i <= i1; i++) {
        p[0] = lo[0] + i * VOX
        const n = idx(i, j, kk), d = shape.d(p), a = field[n]
        if (op === 'add') {
          const h = Math.max(k - Math.abs(a - d), 0)
          field[n] = Math.min(a, d) - (k > 0 ? (h * h) / (4 * k) : 0)
        } else {
          const h = Math.max(k - Math.abs(a + d), 0)
          field[n] = Math.max(a, -d) + (k > 0 ? (h * h) / (4 * k) : 0)
        }
        if (T && d < T[n]) T[n] = d
        if (op === 'cut' && tag === null) for (const t of Object.values(tags)) if (-d > t[n] && t !== tags.glow) t[n] = Math.max(t[n], -d)
      }
    }
  }
}

// ---- The coarse mass: a heavy pear, widest at the shoulders, hump behind.
const mass = [
  ellipsoid([0, 15.0, 0], [6.0, 7.2, 4.5]),
  ellipsoid([0, 19.0, -0.5], [7.3, 3.5, 4.3]),
  ellipsoid([0, 21.0, -2.5], [4.9, 2.4, 3.2]),
  ellipsoid([0, 10.6, 0.7], [5.1, 3.6, 4.0]),
  ellipsoid([0, 8.4, 0], [5.3, 2.3, 3.7]),
  sphere([6.6, 19.3, -0.4], 2.7),
  sphere([-6.6, 19.3, -0.4], 2.7),
]
const coarse = (p) => {
  let a = BIG
  for (const s of mass) { const d = s.d(p), h = Math.max(1.6 - Math.abs(a - d), 0); a = Math.min(a, d) - (h * h) / 6.4 }
  return a
}
const grad = (f, p, e = 0.05) => {
  const g = [0, 1, 2].map((i) => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return f(a) - f(b) })
  const l = len(g) || 1
  return g.map((x) => x / l)
}
// Random points on the coarse surface (rejection by y range, projected).
function onSurface(n, accept) {
  const out = []
  let tries = 0
  while (out.length < n && tries++ < n * 200) {
    let p = [lo[0] + rnd() * (hi[0] - lo[0]), 7.5 + rnd() * 16, lo[2] + rnd() * (hi[2] - lo[2])]
    for (let s = 0; s < 12; s++) { const d = coarse(p), g = grad(coarse, p); p = p.map((x, i) => x - d * g[i]) }
    if (Math.abs(coarse(p)) > 0.05) continue
    const g = grad(coarse, p)
    if (accept(p, g)) out.push([p, g])
  }
  return out
}
for (const s of mass) splat(s, 1.6)
// Soft swellings: the slumped, pillowy marshmallow volume (big, gentle).
for (const [p, g] of onSurface(110, () => true)) {
  const r = 1.2 + 1.3 * rnd()
  splat(sphere(p.map((x, i) => x - g[i] * 0.72 * r), r), 1.0)
}
// Fine puffs: small, nearly flush, so the skin is soft rather than smooth plastic.
for (const [p, g] of onSurface(300, () => true)) {
  const r = 0.4 + 0.5 * rnd()
  splat(sphere(p.map((x, i) => x - g[i] * 0.86 * r), r), 0.35)
}
// ---- The head: small, low and forward, sunk into the shoulder mass.
const H = [0, 19.9, 4.3]
const at = (d) => H.map((x, i) => x + d[i])
splat(ellipsoid(at([0, 0.2, 0]), [2.05, 1.75, 1.95]), 0.9)
splat(ellipsoid(at([0, -1.15, 0.75]), [1.95, 0.85, 1.55]), 0.6) // the jaw, wide and low
for (const s of [1, -1]) splat(sphere(at([s * 1.3, -0.55, 1.15]), 0.9), 0.5) // cheeks
// ---- Crust: toasted plates over the tops, with cracks between them.
function plates(n, accept, rmin, rmax, k = 0.25) {
  const pts = onSurface(n * 6, accept)
  const chosen = []
  for (const [p, g] of pts) {
    if (chosen.length >= n) break
    const r = rmin + (rmax - rmin) * rnd()
    if (chosen.some(([q, , s]) => len(sub(p, q)) < 0.78 * (r + s))) continue
    chosen.push([p, g, r])
  }
  for (const [p, g, r] of chosen) {
    const frame = rotFromNormal(g)
    splat(ellipsoid(p.map((x, i) => x + g[i] * 0.06), [r, 0.32, r * (0.7 + 0.3 * rnd())], frame), k, 'add', 'crust')
  }
  return chosen
}
const topWeight = (p, g) => g[1] > 0.42 - 0.25 * Math.max(0, (p[1] - 17) / 6) && p[1] > 13.5
const crust = onSurface(40, (p, g) => topWeight(p, g) && Math.abs(p[0]) > 2).map(([p, g]) => [p, g, 1.2])
// The brow ledge and crown cap of the head, toasted.
splat(ellipsoid(at([0, 0.8, 1.5]), [2.1, 0.55, 0.8]), 0.45)
for (const [dx, dz] of [[0, 0], [1.1, -0.4], [-1.1, -0.4], [0.5, 0.9], [-0.6, 0.85]])
  splat(ellipsoid(at([dx, 1.85 - 0.25 * Math.abs(dx), dz - 0.3]), [0.95, 0.3, 0.85], rotFromNormal([dx * 0.35, 1, dz * 0.3].map((x, i, a) => x / Math.hypot(...a)))), 0.2, 'add', 'crust')
// ---- Carving: eye sockets, mouth, and the furnace split in the chest.
for (const s of [1, -1]) splat(ellipsoid(at([s * 0.82, 0.1, 2.0]), [0.55, 0.42, 0.7]), 0.2, 'cut')
splat(ellipsoid(at([0, -0.95, 2.05]), [1.25, 0.24, 0.7]), 0.15, 'cut')
const furnace = []
for (let t = 0; t <= 1.0001; t += 0.025) {
  const y = 11.6 + 6.6 * t, w = 1.85 * Math.sin(Math.PI * t) ** 0.8 + 0.15
  const zFront = 4.6 - 0.25 * Math.abs(y - 15) // roughly on the chest
  furnace.push([y, w, zFront])
  splat(ellipsoid([0, y, zFront], [w, 1.1, 2.4]), 0.35, 'cut')
}
// The molten inside: a glowing caramel core set in the split.
splat(ellipsoid([0, 14.9, 2.5], [1.35, 3.0, 0.95]), 0.3, 'add', 'glow')
// The split's charred, melted rim: lumps along both edges.
// One continuous rolled lip down each edge (capsules between rim points),
// thick at the middle, so it reads as melted and charred, not as beads.
for (const s of [1, -1]) {
  for (let i = 0; i + 2 < furnace.length; i += 2) {
    const [y0, w0, z0] = furnace[i], [y1, w1, z1] = furnace[i + 2]
    splat(capsule([s * (w0 + 0.12), y0, z0 - 0.1], [s * (w1 + 0.12), y1, z1 - 0.1], 0.2 + 0.18 * w0, 0.2 + 0.18 * w1), 0.35, 'add', 'char')
  }
}
// Eyes: embers deep in the sockets.
for (const s of [1, -1]) splat(sphere(at([s * 0.82, 0.08, 1.55]), 0.26), 0.05, 'add', 'glow')
// The mouth's ember.
splat(ellipsoid(at([0, -0.95, 1.6]), [1.05, 0.16, 0.4]), 0.05, 'add', 'glow')
// ---- Horns of burnt sugar: tapering chains, curving out and up.
for (const s of [1, -1]) {
  let prev = at([s * 1.25, 1.45, 0.2])
  for (let t = 0.1; t <= 1.0001; t += 0.1) {
    const q = at([s * (1.25 + 1.6 * Math.sin(t * 1.6)), 1.45 + 3.6 * t, 0.2 - 0.9 * t * t])
    splat(capsule(prev, q, 0.72 * (1 - 0.85 * (t - 0.1)), 0.72 * (1 - 0.85 * t)), 0.12, 'add', 'horn')
    prev = q
  }
}
// ---- Drips: caramel running off plate edges, the brow and the furnace lip.
function drip(top, length, r) {
  const bottom = [top[0], top[1] - length, top[2] + 0.1]
  splat(capsule(top, bottom, r, r * 0.55), 0.2, 'add', 'drip')
  splat(sphere([bottom[0], bottom[1] - r * 0.2, bottom[2]], r * 0.95), 0.15, 'add', 'drip')
}
drip([0.1, 11.4, 4.2], 2.2, 0.32)
drip([-0.7, 11.6, 4.15], 1.3, 0.26)
drip([0.8, 11.7, 4.1], 1.6, 0.24)
for (const [p, g, r] of crust.filter(([p, g]) => g[1] < 0.8 && Math.abs(p[0]) > 2).slice(0, 9)) {
  const edge = [p[0] + g[0] * 0.2, p[1] - r * 0.55, p[2] + g[2] * 0.2 + 0.05]
  drip(edge, 0.9 + 1.4 * rnd(), 0.22 + 0.1 * rnd())
}
for (const s of [1, -1]) drip(at([s * 1.75, -1.2, 1.7]), 0.8, 0.2) // from the jaw corners

// ---- The toasted crust: one continuous cap over the exposed tops, with a
// ragged lower edge, slightly raised, cracked into plates (3D Voronoi cells
// about 1.7 m across) whose cracks are carved grooves showing the white.
const hash = (i, j, k, s) => { let h = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const CELL = 2.9
function voronoi(p) {
  const c = p.map((x) => Math.floor(x / CELL))
  let f1 = 1e9, f2 = 1e9
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) {
    const i = c[0] + a, j = c[1] + b, k = c[2] + d
    const q = [(i + hash(i, j, k, 1)) * CELL, (j + hash(i, j, k, 2)) * CELL, (k + hash(i, j, k, 3)) * CELL]
    const e = len(sub(p, q))
    if (e < f1) { f2 = f1; f1 = e } else if (e < f2) f2 = e
  }
  return 0.5 * (f2 - f1) // distance to the cell wall
}
const noise3 = (p) => 0.5 + 0.3 * Math.sin(p[0] * 1.3 + Math.sin(p[2] * 1.1) * 1.7) * Math.sin(p[1] * 1.6 + p[2] * 0.9) + 0.2 * Math.sin(p[0] * 3.7 - p[1] * 2.9 + p[2] * 3.1)
// How toasted a surface point is: up-facing and high, with a ragged edge.
const crustMask = (p, n) => {
  if (Math.hypot(p[0], p[1] - (H[1] + 0.2), p[2] - H[2]) < 2.2 && p[2] > H[2] + 0.9 && n[1] < 0.5) return 0 // keep the face clear
  return sm(0.28, 0.62, n[1] + 0.35 * sm(14, 21, p[1]) - 0.2 + 0.32 * (noise3(p) - 0.5))
}
{
  const f2 = new Float32Array(field)
  for (let k = 1; k < NZ - 1; k++) for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) {
    const n0 = idx(i, j, k), d = field[n0]
    if (Math.abs(d) > 0.8) continue
    const g = [field[idx(i + 1, j, k)] - field[idx(i - 1, j, k)], field[idx(i, j + 1, k)] - field[idx(i, j - 1, k)], field[idx(i, j, k + 1)] - field[idx(i, j, k - 1)]]
    const l = len(g)
    if (!(l > 0)) continue
    const n = g.map((x) => x / l), p = [lo[0] + i * VOX, lo[1] + j * VOX, lo[2] + k * VOX]
    if (tags.glow[n0] < 0.6 || tags.horn[n0] < 0.4 || tags.drip[n0] < 0.3) continue
    const m = crustMask(p, n)
    if (m <= 0) continue
    const wall = voronoi(p) / (0.35 + 1.3 * noise3([p[2] * 0.7, p[0] * 0.7, p[1] * 0.7]))
    const groove = sm(0.12, 0.02, wall)
    f2[n0] = d - 0.16 * m + 0.24 * m * groove
    tags.crust[n0] = Math.min(tags.crust[n0], 0.3 - 0.3 * m)
  }
  field.set(f2)
}

// ---- Extract the surface (naive surface nets).
const V = (i, j, k) => field[idx(i, j, k)]
const pos = [], vmap = new Int32Array(size).fill(-1)
const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
for (let k = 0; k < NZ - 1; k++) for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
  const v = corners.map(([a, b, c]) => V(i + a, j + b, k + c))
  let inside = 0
  for (const x of v) if (x < 0) inside++
  if (inside === 0 || inside === 8) continue
  let sx = 0, sy = 0, sz = 0, n = 0
  for (const [a, b] of edges) {
    if ((v[a] < 0) === (v[b] < 0)) continue
    const t = v[a] / (v[a] - v[b]), A = corners[a], B = corners[b]
    sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; n++
  }
  vmap[idx(i, j, k)] = pos.length / 3
  pos.push(lo[0] + (i + sx / n) * VOX, lo[1] + (j + sy / n) * VOX, lo[2] + (k + sz / n) * VOX)
}
const index = []
const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d) }
for (let k = 1; k < NZ - 1; k++) for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) {
  const s0 = V(i, j, k) < 0
  if (s0 !== V(i + 1, j, k) < 0) quad(vmap[idx(i, j - 1, k - 1)], vmap[idx(i, j, k - 1)], vmap[idx(i, j, k)], vmap[idx(i, j - 1, k)], !s0)
  if (s0 !== V(i, j + 1, k) < 0) quad(vmap[idx(i - 1, j, k - 1)], vmap[idx(i - 1, j, k)], vmap[idx(i, j, k)], vmap[idx(i, j, k - 1)], !s0)
  if (s0 !== V(i, j, k + 1) < 0) quad(vmap[idx(i - 1, j - 1, k)], vmap[idx(i, j - 1, k)], vmap[idx(i, j, k)], vmap[idx(i - 1, j, k)], !s0)
}
// ---- Bake: normals from the field, AO, colour and glow.
function sample(g, p) {
  const f = [0, 1, 2].map((a) => Math.max(0, Math.min(N[a] - 1.001, (p[a] - lo[a]) / VOX)))
  const [i, j, k] = f.map(Math.floor), [u, v, w] = f.map((x) => x - Math.floor(x))
  let s = 0
  for (const [a, b, c] of corners) s += g[idx(i + a, j + b, k + c)] * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w)
  return s
}
const nv = pos.length / 3
const normal = new Float32Array(nv * 3), color = new Float32Array(nv * 3), glow = new Float32Array(nv)
const mix3 = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
const C = { vanilla: [0.93, 0.87, 0.76], under: [0.86, 0.8, 0.72], golden: [0.83, 0.52, 0.22], caramel: [0.47, 0.21, 0.06], burnt: [0.2, 0.08, 0.03], horn: [0.13, 0.05, 0.03], drip: [0.72, 0.36, 0.08], glowA: [0.85, 0.22, 0.02], glowB: [0.98, 0.55, 0.12] }
const noise = (p) => 0.5 + 0.25 * Math.sin(p[0] * 1.7 + Math.sin(p[2] * 1.3)) * Math.sin(p[1] * 1.9 + p[2] * 0.7) + 0.25 * Math.sin(p[0] * 4.1 - p[1] * 3.3 + p[2] * 2.9)
for (let v = 0; v < nv; v++) {
  const p = [pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]]
  const g = [0, 1, 2].map((a) => { const q = p.slice(), r = p.slice(); q[a] += VOX; r[a] -= VOX; return sample(field, q) - sample(field, r) })
  const l = len(g) || 1
  const n = g.map((x) => x / l)
  normal.set(n, 3 * v)
  let ao = 0
  for (const h of [0.35, 0.9, 2.0]) ao += Math.max(0, Math.min(1, sample(field, p.map((x, i) => x + n[i] * h)) / h))
  ao /= 3
  const dch = sample(tags.char, p), dc = sample(tags.crust, p), dg = sample(tags.glow, p), dh = sample(tags.horn, p), dd = sample(tags.drip, p)
  const nz = noise(p)
  let c = mix3(C.under, C.vanilla, sm(-0.6, 0.4, n[1]))
  // Toasted crust plates: caramel, darker on the most exposed tops, with a
  // golden rim where the plate thins out at a crack.
  const m = Math.max(crustMask(p, n), sm(0.12, 0.0, dc) * 0.9)
  // Fissures, not a grid: thin, and they fade out where the noise is low.
  const wall = voronoi(p) / (0.35 + 1.3 * noise3([p[2] * 0.7, p[0] * 0.7, p[1] * 0.7]))
  const crack = sm(0.1, 0.03, wall)
  const rimDark = sm(0.3, 0.1, wall) * (1 - crack)
  let toast = mix3(C.golden, C.caramel, sm(0.2, 0.75, m) * (0.6 + 0.6 * nz))
  toast = mix3(toast, C.burnt, Math.min(1, 0.55 * rimDark + 0.4 * sm(0.8, 1.0, m * nz * 1.2)))
  // Golden at the ragged edge of the cap, caramel to burnt over the tops; the
  // cracks show the white inside.
  const crustCol = mix3(toast, mix3(C.vanilla, C.golden, 0.25), crack)
  c = mix3(c, crustCol, sm(0.05, 0.35, m))
  c = mix3(c, mix3(C.burnt, C.caramel, 0.35 * nz), sm(0.2, 0.0, dch))
  c = mix3(c, C.drip, sm(0.12, 0.0, dd))
  c = mix3(c, C.horn, sm(0.12, 0.0, dh))
  const hot = sm(0.08, 0.0, dg)
  c = mix3(c, mix3(C.glowA, C.glowB, nz), hot)
  const occ = 0.45 + 0.55 * ao
  color.set(c.map((x) => x * (hot > 0.5 ? 1 : occ)), 3 * v)
  glow[v] = hot * (0.3 + 0.3 * nz)
}
const ids = new Uint32Array(index)
writeFileSync(OUT + '/mesh.bin', Buffer.concat([Buffer.from(new Float32Array(pos).buffer), Buffer.from(normal.buffer), Buffer.from(color.buffer), Buffer.from(glow.buffer), Buffer.from(ids.buffer)]))
writeFileSync(OUT + '/mesh.json', JSON.stringify({ vertices: nv, indices: ids.length, voxel: VOX, strokes, grid: N }))
console.log({ strokes, vertices: nv, triangles: ids.length / 3, grid: N })
