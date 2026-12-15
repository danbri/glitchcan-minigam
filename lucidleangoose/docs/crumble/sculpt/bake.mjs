// Bake a stroke list (Dreams-style sculpt) to a mesh with per-vertex colour,
// glow and ambient occlusion. A stroke: { t: 'sphere'|'ellipsoid'|'capsule'|'rbox' (c, h[3], rr, frame?),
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
const { bounds, strokes, toast } = JSON.parse(readFileSync(src, 'utf8'))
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
  if (s.t === 'rbox') {
    // Rounded box: c, half extents h[3], corner radius rr, optional frame.
    const [cx, cy, cz] = s.c, [hx, hy, hz] = s.h, rr = s.rr ?? 0.3, F = s.frame
    return { c: s.c, bound: Math.hypot(hx, hy, hz), d(x, y, z) {
      let qx = x - cx, qy = y - cy, qz = z - cz
      if (F) { const a = F[0][0] * qx + F[0][1] * qy + F[0][2] * qz, b = F[1][0] * qx + F[1][1] * qy + F[1][2] * qz, c = F[2][0] * qx + F[2][1] * qy + F[2][2] * qz; qx = a; qy = b; qz = c }
      qx = Math.abs(qx) - hx + rr; qy = Math.abs(qy) - hy + rr; qz = Math.abs(qz) - hz + rr
      return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - rr
    } }
  }
  if (s.t === 'ecyl') {
    // Elliptical cylinder (stage 4c), upright: c, r [rx, rz], half height h,
    // edge radius rr. Square from the front and side, round in plan.
    const [cx, cy, cz] = s.c, [rx, rz] = s.r, hh = s.h, rr = s.rr ?? 0.3
    return { c: s.c, bound: Math.hypot(Math.max(rx, rz), hh), d(x, y, z) {
      const qx = x - cx, qz = z - cz, k0 = Math.hypot(qx / rx, qz / rz), k1 = Math.hypot(qx / (rx * rx), qz / (rz * rz))
      const d2 = (k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, rz)) + rr, dy = Math.abs(y - cy) - hh + rr
      return Math.hypot(Math.max(d2, 0), Math.max(dy, 0)) + Math.min(Math.max(d2, dy), 0) - rr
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
// Shell (op 'shell'): one offset shell of the surface built so far, inside a
// mask (a union of shapes, minus 'except' shapes): the field is dilated by
// thickness t, ramped to zero over 'ramp' metres at the mask edge (a crisp,
// draped plate edge). Plates are Voronoi cells of size 'cell'; along cell
// borders the shell is cut back and dug 'dig' metres into the body (cracks
// 'crack' metres wide; 'crackCol' in most, the pale body showing in a
// 'crackPale' share, default a quarter). 'inset' first erodes the body under the mask, so the plates stand
// t - inset above the old surface and the silhouette grows less. One flat colour per
// plate, from col to col2 by a per-plate hash and the 'dark' height ramp
// [y0, y1]; a 'halo' band just outside the mask is toasted toward 'golden'.
function hash3(i, j, k) { let h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
function voronoi(x, y, z, c) {
  const fx = Math.floor(x / c), fy = Math.floor(y / c), fz = Math.floor(z / c)
  let d1 = 1e9, d2 = 1e9, id = 0, id2 = 0
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) {
    const i = fx + a, j = fy + b, k = fz + e
    const px = (i + 0.15 + 0.7 * hash3(i, j, k)) * c, py = (j + 0.15 + 0.7 * hash3(j, k, i)) * c, pz = (k + 0.15 + 0.7 * hash3(k, i, j)) * c
    const d = len(x - px, y - py, z - pz), h = hash3(i * 7 + 1, j * 13 + 2, k * 17 + 3)
    if (d < d1) { d2 = d1; id2 = id; d1 = d; id = h } else if (d < d2) { d2 = d; id2 = h }
  }
  return { edge: (d2 - d1) / 2, id, id2 }
}
const CUBE8 = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
// Smooth value noise in [-1, 1] (wavelength w metres), for the ragged hem.
function vnoise(x, y, z, w) {
  x /= w; y /= w; z /= w
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t)
  const u = f(x - i), v = f(y - j), q = f(z - k)
  let r = 0
  for (const [a, b, c] of CUBE8) r += hash3(i + a + 101, j + b + 37, k + c + 11) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? q : 1 - q)
  return 2 * r - 1
}
// Stage 4c shell options: 'hem' [amplitude, wavelength] moves the mask edge
// in and out (a ragged, scalloped hem, not a straight line); 'edgeCell' and
// 'edgeBand' use smaller plates within edgeBand metres of the edge (large
// plates on the hump, small broken ones at the hem); 'fuse' is the share of
// plate borders that are fused (no crack); 'crackCol' only darkens the crack
// floor ('crackMix', default 1), so cracks read as shadowed seams, not grout.
function applyShell(s) {
  const mask = s.mask.map(shapeOf), except = (s.except ?? []).map(shapeOf)
  const t = s.t ?? 0.5, ramp = s.ramp ?? 0.3, cell = s.cell ?? 2, crack = s.crack ?? 0.25, dig = s.dig ?? 0.12, halo = s.halo ?? 0, inset = s.inset ?? 0, crackCol = s.crackCol, crackPale = s.crackPale ?? 0.25
  const col = s.col, col2 = s.col2 ?? s.col, gold = s.golden ?? col, [y0, y1] = s.dark ?? [1e9, 1e9]
  const blo = [0, 1, 2].map((a) => Math.min(...mask.map((m) => m.c[a] - m.bound - halo)))
  const bhi = [0, 1, 2].map((a) => Math.max(...mask.map((m) => m.c[a] + m.bound + halo)))
  const r0 = blo.map((v, a) => Math.max(0, Math.floor((v - lo[a]) / VOX))), r1 = bhi.map((v, a) => Math.min(N[a] - 1, Math.ceil((v - lo[a]) / VOX)))
  for (let kk = r0[2]; kk <= r1[2]; kk++) for (let j = r0[1]; j <= r1[1]; j++) for (let i = r0[0]; i <= r1[0]; i++) {
    const n = idx(i, j, kk), f0 = field[n]
    if (f0 > t + 0.6 || f0 < -1.2) continue
    const x = lo[0] + i * VOX, y = lo[1] + j * VOX, z = lo[2] + kk * VOX
    let dm = 1e9, ex = 1e9
    for (const m of mask) dm = Math.min(dm, m.d(x, y, z))
    if (s.hem) dm += s.hem[0] * (0.65 * vnoise(x, y, z, s.hem[1]) + 0.35 * vnoise(x, y, z, s.hem[1] * 0.4))
    for (const m of except) ex = Math.min(ex, m.d(x, y, z))
    if (ex < 0) continue
    dm = Math.max(dm, -ex)
    if (dm > 0) {
      if (halo > 0 && dm < halo && f0 > -0.3) { const w = 0.6 * (1 - dm / halo); for (let c = 0; c < 3; c++) colour[3 * n + c] += (gold[c] - colour[3 * n + c]) * w }
      continue
    }
    const w = Math.min(1, -dm / ramp)
    const v = voronoi(x, y, z, s.edgeCell && -dm < s.edgeBand ? s.edgeCell : cell)
    const fused = s.fuse && hash3(Math.floor(Math.min(v.id, v.id2) * 1e6), Math.floor(Math.max(v.id, v.id2) * 1e6), 7) < s.fuse
    const e = fused ? 1 : Math.max(0, Math.min(1, (v.edge - crack * 0.3) / (crack * 0.7))), solid = e * e * (3 - 2 * e)
    field[n] = f0 + inset * w - (t * w * solid - dig * w * (1 - solid))
    if (f0 > -0.6 && solid <= 0.5 && crackCol && v.id > crackPale) { const cm = s.crackMix ?? 1; for (let c = 0; c < 3; c++) colour[3 * n + c] += (crackCol[c] - colour[3 * n + c]) * cm; glow[n] = 0 }
    if (f0 > -0.6 && solid > 0.5) {
      const dark = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)))
      const q = Math.min(1, 0.65 * v.id + 0.55 * dark)
      for (let c = 0; c < 3; c++) colour[3 * n + c] = (col[c] + (col2[c] - col[c]) * q) * (0.92 + 0.16 * hash3(i >> 4, j >> 4, kk >> 4))
      glow[n] = 0
    }
  }
}
for (const s of strokes) {
  if (s.op === 'shell') { applyShell(s); continue }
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
  const base = [0, 1, 2].map((c) => Math.max(0, sample(colour, ix, iy, iz, 3, c)))
  if (toast && gl < 0.1 && 0.3 * base[0] + 0.6 * base[1] + 0.1 * base[2] > 0.7) {
    // Toasting on the pale body (stage 4c): golden in the creases (low AO),
    // round the furnace (heat from inside), on up-facing slopes under the
    // cap and in broad patches (noise); deeper caramel where it is strongest.
    let w = toast.crease * Math.max(0, 0.85 - ao) / 0.85
    for (const [c, r, a] of toast.heat ?? []) w += a * Math.max(0, 1 - len(x - c[0], y - c[1], z - c[2]) / r) ** 1.5
    w += toast.up * Math.max(0, n[1]) * Math.max(0, Math.min(1, (y - toast.upY[0]) / (toast.upY[1] - toast.upY[0])))
    w += toast.patch * Math.max(0, vnoise(x, y, z, toast.patchW) + 0.15) * (toast.patchUp ? Math.max(0, n[1]) : 1) // patchUp: patches on up-facing surfaces only
    w = Math.max(0, Math.min(toast.max ?? 0.85, w))
    for (let c = 0; c < 3; c++) {
      const g = base[c] + (toast.golden[c] - base[c]) * Math.min(1, w / 0.6)
      base[c] = w > 0.6 ? g + (toast.deep[c] - g) * ((w - 0.6) / 0.4) : g
    }
  }
  for (let c = 0; c < 3; c++) vcol[3 * v + c] = base[c] * occ
  vglow[v] = gl
}
const ids = new Uint32Array(index)
// Part labels (strokes with a 'part' name): each vertex takes the part of the
// add stroke whose own surface is nearest (cuts, paints and shells skipped;
// strokes without a part are 'body'). Written to part.bin (one byte a vertex)
// with the names in mesh.json; sil.mjs scores the head part on its own and
// the stage-5 skinning reads the same groups.
const named = strokes.filter((s) => s.op !== 'cut' && s.op !== 'paint' && s.op !== 'shell')
const partNames = [...new Set(['body', ...named.map((s) => s.part ?? 'body')])]
let partOut = null
if (strokes.some((s) => s.part)) {
  const sh = named.map((s) => ({ ...shapeOf(s), p: partNames.indexOf(s.part ?? 'body') }))
  const vpart = new Uint8Array(nv)
  for (let v = 0; v < nv; v++) {
    const x = pos[3 * v], y = pos[3 * v + 1], z = pos[3 * v + 2]
    let best = 1e9, bp = 0
    for (const q of sh) {
      if (len(x - q.c[0], y - q.c[1], z - q.c[2]) - q.bound > best) continue
      const d = q.d(x, y, z)
      if (d < best) { best = d; bp = q.p }
    }
    vpart[v] = bp
  }
  writeFileSync(OUT + '/part.bin', vpart)
  partOut = partNames
}
writeFileSync(OUT + '/mesh.bin', Buffer.concat([Buffer.from(new Float32Array(pos).buffer), Buffer.from(normal.buffer), Buffer.from(vcol.buffer), Buffer.from(vglow.buffer), Buffer.from(ids.buffer)]))
const t1 = performance.now()
const meta = { src, strokes: strokes.length, vertices: nv, triangles: ids.length / 3, indices: ids.length, voxel: VOX, grid: N, splatMs: Math.round(tSplat - t0), parts: partOut, totalMs: Math.round(t1 - t0) }
writeFileSync(OUT + '/mesh.json', JSON.stringify(meta))
console.log(meta)
