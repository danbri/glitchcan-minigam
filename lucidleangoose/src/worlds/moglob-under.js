// Below ground in #moglob and #london: tunnels at their modelled level, basements, indoor
// levels below ground and the slabs of Crossrail Place, from public/moglob/under.json
// (scripts/build-moglob-under.mjs; OpenStreetMap, ODbL 1.0, through londat's Docklands
// model). One merged mesh, unlit vertex colours with a light per face direction.
// The cut: parts whose top is above the cut height are left out (rebuilt on a change).
// The compositor's layers node turns it on (src/compositor-view.js, docs/compositor-20261215.md).
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, ShapeUtils, Vector2 } from 'three'

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
// Colours of Moglob's below-ground layer (londat docklands index.html :root), and rail in orange.
export const UNDER_COLOURS = Object.freeze({
  rail: hex('#ff8a3d'),
  road: hex('#e6e08a'),
  foot: hex('#e6e08a'),
  basement: hex('#b05cff'),
  platform: hex('#ff8a3d'),
  room: hex('#ff5fa2'),
  area: hex('#cc4c82'),
  corridor: hex('#e7d6ff'),
  steps: hex('#d8c49a'),
  lift: hex('#e7d6ff'),
  slab: hex('#9ad0ff'),
})
const WIDTH = { road: 9, foot: 3, rail: 6 }

function builder() {
  const pos = [],
    col = []
  const v = (p, c) => {
    pos.push(p[0], p[1], p[2])
    col.push(c[0], c[1], c[2])
  }
  const tri = (a, b, c, k) => {
    v(a, k)
    v(b, k)
    v(c, k)
  }
  const quad = (a, b, c, d, k) => {
    tri(a, b, c, k)
    tri(a, c, d, k)
  }
  const shade = (k, f) => k.map((x) => x * f)
  return {
    // A box beam from a to b (centre line), width w, height h.
    beam(a, b, w, h, k) {
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        l = Math.hypot(dx, dz) || 1
      const ox = (-dz / l) * (w / 2),
        oz = (dx / l) * (w / 2),
        H = h / 2
      const P = (q, sx, sy) => [q[0] + ox * sx, q[1] + H * sy, q[2] + oz * sx]
      const a00 = P(a, -1, -1), a10 = P(a, 1, -1), a11 = P(a, 1, 1), a01 = P(a, -1, 1)
      const b00 = P(b, -1, -1), b10 = P(b, 1, -1), b11 = P(b, 1, 1), b01 = P(b, -1, 1)
      quad(a01, b01, b11, a11, k)
      quad(a00, a10, b10, b00, shade(k, 0.6))
      quad(a00, b00, b01, a01, shade(k, 0.8))
      quad(a10, a11, b11, b10, shade(k, 0.8))
    },
    // A prism over a ring [x0, z0, x1, z1 ...] from y0 to y1, with top and bottom.
    prism(ring, y0, y1, k) {
      const pts = []
      for (let i = 0; i + 1 < ring.length; i += 2) pts.push(new Vector2(ring[i], ring[i + 1]))
      if (pts.length > 2 && pts[0].equals(pts.at(-1))) pts.pop()
      if (pts.length < 3) return
      const faces = ShapeUtils.triangulateShape(pts, [])
      const cw = ShapeUtils.isClockWise(pts)
      for (const [a, b, c] of faces) {
        const A = [pts[a].x, y1, pts[a].y], B = [pts[b].x, y1, pts[b].y], C = [pts[c].x, y1, pts[c].y]
        if (cw) tri(A, B, C, k)
        else tri(A, C, B, k)
        if (y1 - y0 > 0.5) {
          const A0 = [A[0], y0, A[2]], B0 = [B[0], y0, B[2]], C0 = [C[0], y0, C[2]]
          if (cw) tri(A0, C0, B0, shade(k, 0.6))
          else tri(A0, B0, C0, shade(k, 0.6))
        }
      }
      if (y1 - y0 <= 0.01) return
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i],
          q = pts[(i + 1) % pts.length]
        quad([p.x, y0, p.y], [q.x, y0, q.y], [q.x, y1, q.y], [p.x, y1, p.y], shade(k, 0.82))
      }
    },
    geometry() {
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(pos, 3))
      g.setAttribute('color', new Float32BufferAttribute(col, 3))
      return g
    },
    get triangles() {
      return pos.length / 9
    },
  }
}

/**
 * The geometry of the below-ground data (model metres), leaving out what is above `cut`
 * (metres above ODN; Infinity for nothing). Returns { geometry, triangles, counts }.
 */
export function underGeometry(data, cut = Infinity) {
  const M = builder()
  const storey = data.meta?.storey ?? 4
  const counts = { tunnels: 0, basements: 0, indoor: 0, slabs: 0 }
  for (const t of data.tunnels ?? []) {
    const w = WIDTH[t.k] ?? 6
    const k = UNDER_COLOURS[t.k] ?? UNDER_COLOURS.rail
    let drawn = false
    for (let i = 1; i < t.pts.length; i++) {
      const a = t.pts[i - 1],
        b = t.pts[i]
      if (Math.max(a[2], b[2]) + w / 2 > cut) continue
      M.beam([a[0], a[2], a[1]], [b[0], b[2], b[1]], w, w, k)
      drawn = true
    }
    if (drawn) counts.tunnels++
  }
  for (const b of data.basements ?? []) {
    const top = b.ground - 0.3
    if (top > cut) continue
    M.prism(b.ring, b.ground - b.storeys * storey, top, UNDER_COLOURS.basement)
    counts.basements++
  }
  for (const o of data.indoor ?? []) {
    const k = UNDER_COLOURS[o.kind] ?? UNDER_COLOURS.corridor
    let drawn = false
    for (const lv of o.levels) {
      if (lv >= 0) continue
      const y = o.ground + lv * storey + 0.2
      if (y > cut) continue
      if (o.ring) M.prism(o.ring, y - 0.25, y, k)
      else
        for (let i = 2; i + 1 < o.line.length; i += 2)
          M.beam([o.line[i - 2], y, o.line[i - 1]], [o.line[i], y, o.line[i + 1]], 2, 0.5, k)
      drawn = true
    }
    if (drawn) counts.indoor++
  }
  for (const s of data.slabs ?? []) {
    for (const [, y] of s.slabs) if (y <= cut) M.prism(s.ring, y - 0.35, y, UNDER_COLOURS.slab)
    counts.slabs++
  }
  return { geometry: M.geometry(), triangles: M.triangles, counts }
}

/** The layer: a group at `scale` world units a metre; set(cut) rebuilds when the cut changes. */
export function underLayer(data, { scale = 0.1, cut = Infinity } = {}) {
  const group = new Group()
  group.name = 'Below ground'
  group.scale.setScalar(scale)
  const material = new MeshBasicMaterial({ vertexColors: true })
  const mesh = new Mesh(new BufferGeometry(), material)
  mesh.name = 'Below ground'
  // Below the ground: no shadows, no mirror image.
  mesh.userData.reflect = false
  group.userData.castShadow = false
  group.add(mesh)
  let now = null
  const stats = { cut: null, triangles: 0, counts: null, ms: 0 }
  function set(c = Infinity) {
    const key = Number.isFinite(c) ? Math.round(c * 2) / 2 : Infinity
    if (key === now) return false
    now = key
    const t0 = globalThis.performance?.now?.() ?? 0
    const built = underGeometry(data, key)
    mesh.geometry.dispose()
    mesh.geometry = built.geometry
    Object.assign(stats, { cut: Number.isFinite(key) ? key : null, triangles: built.triangles, counts: built.counts, ms: Math.round((globalThis.performance?.now?.() ?? 0) - t0) })
    return true
  }
  set(cut)
  return {
    group,
    set,
    stats,
    dispose() {
      mesh.geometry.dispose()
      material.dispose()
      group.removeFromParent()
    },
  }
}
