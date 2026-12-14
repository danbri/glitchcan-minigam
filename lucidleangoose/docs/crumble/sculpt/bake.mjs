// Bake a stroke list (Dreams-style sculpt) to a mesh with per-vertex colour,
// glow and ambient occlusion. A stroke: { t: 'sphere'|'ellipsoid'|'capsule',
// c, r | c, r[3], frame? | a, b, ra, rb, k (blend radius), op: 'add'|'cut',
// col: [r,g,b], glow }; op 'paint' changes only colour and glow. Strokes are splatted in order into a voxel grid, each
// only inside its own bounds; colour and glow blend with the same weight as
// the smooth union, and a cut paints its own colour on the carved surface.
// Surface nets extract the mesh. No per-pixel raymarch of the list at runtime.
//   node bake.mjs <strokes.json> <out-dir> [voxel=0.1]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const [src, OUT = 'out', vox = '0.1'] = process.argv.slice(2)
const VOX = Number(vox)
const t0 = performance.now()
const { bounds, strokes } = JSON.parse(readFileSync(src, 'utf8'))
mkdirSync(OUT, { recursive: true })
const [lo, hi] = bounds
const N = lo.map((l, i) => Math.ceil((hi[i] - l) / VOX) + 1)
const [NX, NY, NZ] = N
const size = NX * NY * NZ
const field = new Float32Array(size).fill(1e9)
const colour = new Float32Array(size * 3)
const glow = new Float32Array(size)
const idx = (i, j, k) => (k * NY + j) * NX + i
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z)
function shapeOf(s) {
  if (s.t === 'sphere') { const [cx, cy, cz] = s.c, r = s.r; return { c: s.c, bound: r, d: (x, y, z) => len(x - cx, y - cy, z - cz) - r } }
  if (s.t === 'ellipsoid') {
    const [cx, cy, cz] = s.c, [rx, ry, rz] = s.r, F = s.frame
    return { c: s.c, bound: Math.max(rx, ry, rz), d(x, y, z) {
      let qx = x - cx, qy = y - cy, qz = z - cz
      if (F) { const a = F[0][0] * qx + F[0][1] * qy + F[0][2] * qz, b = F[1][0] * qx + F[1][1] * qy + F[1][2] * qz, c = F[2][0] * qx + F[2][1] * qy + F[2][2] * qz; qx = a; qy = b; qz = c }
      const k0 = len(qx / rx, qy / ry, qz / rz), k1 = len(qx / (rx * rx), qy / (ry * ry), qz / (rz * rz))
      return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz)
    } }
  }
  const [ax, ay, az] = s.a, [bx, by, bz] = s.b, ra = s.ra, rb = s.rb ?? s.ra
  const ux = bx - ax, uy = by - ay, uz = bz - az, L2 = Math.max(1e-9, ux * ux + uy * uy + uz * uz)
  return { c: [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2], bound: Math.sqrt(L2) / 2 + Math.max(ra, rb), d(x, y, z) {
    const px = x - ax, py = y - ay, pz = z - az
    const h = Math.max(0, Math.min(1, (px * ux + py * uy + pz * uz) / L2))
    return len(px - ux * h, py - uy * h, pz - uz * h) - (ra + (rb - ra) * h)
  } }
}
for (const s of strokes) {
  const sh = shapeOf(s), k = s.k ?? 0.2, cut = s.op === 'cut', paint = s.op === 'paint'
  const col = s.col ?? [0.9, 0.85, 0.75], g = s.glow ?? 0
  const pad = sh.bound + k + 0.25
  const r0 = sh.c.map((c, a) => Math.max(0, Math.floor((c - pad - lo[a]) / VOX)))
  const r1 = sh.c.map((c, a) => Math.min(N[a] - 1, Math.ceil((c + pad - lo[a]) / VOX)))
  for (let kk = r0[2]; kk <= r1[2]; kk++) {
    const z = lo[2] + kk * VOX
    for (let j = r0[1]; j <= r1[1]; j++) {
      const y = lo[1] + j * VOX
      for (let i = r0[0]; i <= r1[0]; i++) {
        const x = lo[0] + i * VOX, n = idx(i, j, kk), d = sh.d(x, y, z), a = field[n]
        let w, out
        if (paint) {
          // Paint: colour and glow only, inside the shape, soft over k.
          if (a >= 1e8) continue
          w = Math.max(0, Math.min(1, 0.5 - (0.5 * d) / Math.max(k, 1e-3)))
          if (w > 0) { for (let c = 0; c < 3; c++) colour[3 * n + c] += (col[c] - colour[3 * n + c]) * w; glow[n] += (g - glow[n]) * w }
          continue
        }
        if (!cut) {
          const h = Math.max(k - Math.abs(a - d), 0)
          out = Math.min(a, d) - (k > 0 ? (h * h) / (4 * k) : 0)
          w = k > 0 ? Math.max(0, Math.min(1, 0.5 + (0.5 * (a - d)) / k)) : d < a ? 1 : 0
        } else {
          const h = Math.max(k - Math.abs(a + d), 0)
          out = Math.max(a, -d) + (k > 0 ? (h * h) / (4 * k) : 0)
          w = k > 0 ? Math.max(0, Math.min(1, 0.5 + (0.5 * (-d - a)) / k)) : -d > a ? 1 : 0
          if (!s.col) w = 0
        }
        field[n] = out
        if (w > 0 && a < 1e8) {
          for (let c = 0; c < 3; c++) colour[3 * n + c] += (col[c] - colour[3 * n + c]) * w
          glow[n] += (g - glow[n]) * w
        } else if (a >= 1e8) { colour.set(col, 3 * n); glow[n] = g }
      }
    }
  }
}
const tSplat = performance.now()
// Surface nets.
const V = (i, j, k) => field[idx(i, j, k)]
const pos = [], vmap = new Int32Array(size).fill(-1)
const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
const v8 = new Float64Array(8)
for (let k = 0; k < NZ - 1; k++) for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
  let inside = 0
  for (let c = 0; c < 8; c++) { const [a, b, d] = corners[c]; v8[c] = V(i + a, j + b, k + d); if (v8[c] < 0) inside++ }
  if (inside === 0 || inside === 8) continue
  let sx = 0, sy = 0, sz = 0, n = 0
  for (const [a, b] of edges) {
    if ((v8[a] < 0) === (v8[b] < 0)) continue
    const t = v8[a] / (v8[a] - v8[b]), A = corners[a], B = corners[b]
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
// Bake normals, colour, glow and AO at the vertices.
function sample(g, x, y, z, stride = 1, off = 0) {
  const f = [x, y, z].map((p, a) => Math.max(0, Math.min(N[a] - 1.001, (p - lo[a]) / VOX)))
  const i = Math.floor(f[0]), j = Math.floor(f[1]), k = Math.floor(f[2]), u = f[0] - i, v = f[1] - j, w = f[2] - k
  let s = 0
  for (const [a, b, c] of corners) s += g[idx(i + a, j + b, k + c) * stride + off] * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w)
  return s
}
const nv = pos.length / 3
const normal = new Float32Array(nv * 3), vcol = new Float32Array(nv * 3), vglow = new Float32Array(nv)
for (let v = 0; v < nv; v++) {
  const x = pos[3 * v], y = pos[3 * v + 1], z = pos[3 * v + 2]
  const g = [sample(field, x + VOX, y, z) - sample(field, x - VOX, y, z), sample(field, x, y + VOX, z) - sample(field, x, y - VOX, z), sample(field, x, y, z + VOX) - sample(field, x, y, z - VOX)]
  const l = len(...g) || 1
  const n = g.map((q) => q / l)
  normal.set(n, 3 * v)
  let ao = 0
  for (const h of [0.3, 0.8, 1.8]) ao += Math.max(0, Math.min(1, sample(field, x + n[0] * h, y + n[1] * h, z + n[2] * h) / h))
  ao /= 3
  // Sample colour just inside the surface, where the winning stroke painted.
  const ix = x - n[0] * 0.04, iy = y - n[1] * 0.04, iz = z - n[2] * 0.04
  const gl = Math.max(0, sample(glow, ix, iy, iz))
  const occ = gl > 0.3 ? 1 : 0.42 + 0.58 * ao
  for (let c = 0; c < 3; c++) vcol[3 * v + c] = Math.max(0, sample(colour, ix, iy, iz, 3, c)) * occ
  vglow[v] = gl
}
const ids = new Uint32Array(index)
writeFileSync(OUT + '/mesh.bin', Buffer.concat([Buffer.from(new Float32Array(pos).buffer), Buffer.from(normal.buffer), Buffer.from(vcol.buffer), Buffer.from(vglow.buffer), Buffer.from(ids.buffer)]))
const t1 = performance.now()
const meta = { strokes: strokes.length, vertices: nv, triangles: ids.length / 3, indices: ids.length, voxel: VOX, grid: N, splatMs: Math.round(tSplat - t0), totalMs: Math.round(t1 - t0) }
writeFileSync(OUT + '/mesh.json', JSON.stringify(meta))
console.log(meta)
