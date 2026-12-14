// Bake a signed distance field to an indexed triangle mesh (surface nets).
// The display form of an SDF that does not change: sample once on a grid,
// one vertex per cell that the surface crosses (the mean of its edge
// crossings, edges from the Lean-generated table in bake-plan.js, the same
// table as the splat bake), one quad per crossed grid edge. Normals from the
// field's gradient; an optional colour callback gets the point, the normal
// and an occlusion estimate from the field. Use: src/worlds/nature-forms.js;
// why: docs/sdf-nature-20261214.md (Dreams: author as SDF, display a bake).
import { bakeEdges } from './bake-plan.js'

const CORNERS = Array.from({ length: 8 }, (_, i) => [i & 1, (i >> 1) & 1, i >> 2])

/**
 * sdf(x, y, z) -> distance (negative inside); box [x0, y0, z0, x1, y1, z1];
 * cells along the longest side. Returns positions, normals, colors
 * (Float32Array, 3 per vertex) and indices (Uint32Array).
 *   color(p, n, occlusion) -> [r, g, b] (linear); default white.
 */
export function meshSDF(sdf, box, cells, { color = null, occlusion = 0 } = {}) {
  if (!Number.isInteger(cells) || cells < 2 || cells > 256) throw new RangeError('meshSDF: 2 to 256 cells')
  const [x0, y0, z0, x1, y1, z1] = box
  const h = Math.max(x1 - x0, y1 - y0, z1 - z0) / cells
  const nx = Math.ceil((x1 - x0) / h) + 1,
    ny = Math.ceil((y1 - y0) / h) + 1,
    nz = Math.ceil((z1 - z0) / h) + 1
  const values = new Float64Array(nx * ny * nz)
  const at = (i, j, k) => i + nx * (j + ny * k)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) values[at(i, j, k)] = sdf(x0 + i * h, y0 + j * h, z0 + k * h)
  // One vertex per crossed cell.
  const cellVertex = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1)
  const cellAt = (i, j, k) => i + (nx - 1) * (j + (ny - 1) * k)
  const pos = []
  const d = new Float64Array(8)
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0
        for (let c = 0; c < 8; c++) {
          const [a, b, e] = CORNERS[c]
          d[c] = values[at(i + a, j + b, k + e)]
          if (d[c] < 0) mask |= 1 << c
        }
        if (mask === 0 || mask === 255) continue
        const edges = bakeEdges[mask]
        let px = 0,
          py = 0,
          pz = 0
        for (const edge of edges) {
          const a = edge >>> 3,
            b = edge & 7
          const t = d[a] / (d[a] - d[b])
          px += CORNERS[a][0] + t * (CORNERS[b][0] - CORNERS[a][0])
          py += CORNERS[a][1] + t * (CORNERS[b][1] - CORNERS[a][1])
          pz += CORNERS[a][2] + t * (CORNERS[b][2] - CORNERS[a][2])
        }
        const n = edges.length
        cellVertex[cellAt(i, j, k)] = pos.length / 3
        pos.push(x0 + (i + px / n) * h, y0 + (j + py / n) * h, z0 + (k + pz / n) * h)
      }
  // One quad per grid edge with a sign change, between the four cells round it.
  const index = []
  const quad = (a, b, c, e, flip) => {
    if (a < 0 || b < 0 || c < 0 || e < 0) return
    if (flip) index.push(a, c, b, a, e, c)
    else index.push(a, b, c, a, c, e)
  }
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const v = values[at(i, j, k)] < 0
        if (i < nx - 1 && j > 0 && k > 0 && j < ny - 1 && k < nz - 1 && v !== values[at(i + 1, j, k)] < 0)
          quad(
            cellVertex[cellAt(i, j - 1, k - 1)],
            cellVertex[cellAt(i, j, k - 1)],
            cellVertex[cellAt(i, j, k)],
            cellVertex[cellAt(i, j - 1, k)],
            !v,
          )
        if (j < ny - 1 && i > 0 && k > 0 && i < nx - 1 && k < nz - 1 && v !== values[at(i, j + 1, k)] < 0)
          quad(
            cellVertex[cellAt(i - 1, j, k - 1)],
            cellVertex[cellAt(i - 1, j, k)],
            cellVertex[cellAt(i, j, k)],
            cellVertex[cellAt(i, j, k - 1)],
            !v,
          )
        if (k < nz - 1 && i > 0 && j > 0 && i < nx - 1 && j < ny - 1 && v !== values[at(i, j, k + 1)] < 0)
          quad(
            cellVertex[cellAt(i - 1, j - 1, k)],
            cellVertex[cellAt(i, j - 1, k)],
            cellVertex[cellAt(i, j, k)],
            cellVertex[cellAt(i - 1, j, k)],
            !v,
          )
      }
  const count = pos.length / 3
  const positions = new Float32Array(pos)
  const normals = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3).fill(1)
  const e = h * 0.5
  for (let v = 0; v < count; v++) {
    const x = pos[3 * v],
      y = pos[3 * v + 1],
      z = pos[3 * v + 2]
    let gx = sdf(x + e, y, z) - sdf(x - e, y, z),
      gy = sdf(x, y + e, z) - sdf(x, y - e, z),
      gz = sdf(x, y, z + e) - sdf(x, y, z - e)
    const l = Math.hypot(gx, gy, gz) || 1
    gx /= l
    gy /= l
    gz /= l
    normals.set([gx, gy, gz], 3 * v)
    if (!color) continue
    // Occlusion: how far the field falls short of the free distance along n.
    let shade = 1
    if (occlusion > 0) {
      let lack = 0
      for (let s = 1; s <= 4; s++) {
        const t = occlusion * s
        lack += Math.max(0, t - sdf(x + gx * t, y + gy * t, z + gz * t)) / (t * s)
      }
      shade = Math.max(0, 1 - 0.55 * lack)
    }
    colors.set(color([x, y, z], [gx, gy, gz], shade), 3 * v)
  }
  return { positions, normals, colors, indices: new Uint32Array(index), cell: h }
}
