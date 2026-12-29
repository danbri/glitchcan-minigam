// Where the skin of her body (suit-body.js) meets the skin of the head mesh and of the hand meshes (skin.js). One surface owns each place: the mesh above the neck line and below the wrist line, the
// body on the other side. The edges are fixed in the rest pose. Near the edge the points of the mesh lie on the surface of the body, and the body goes on for some mm behind the mesh.
// Loads nothing, so that every file can use it. Record: docs/people-body/sdf-body.md, "Joins".

/** mm in the rest pose. Neck: the mesh has the places with y + 0.32 x over NECK + joinLine. Forearm: the mesh has y under WRISTWARD. BEHIND: so far the body goes on behind the mesh. */
export const NECK = 1462, WRISTWARD = 912, BEHIND = 11
/** The line rises from the front to the back, because the slope from the shoulders comes up there: RISE mm, over these cosines of the angle round the neck (front 1, back -1). MIDDLE: x of the middle of the neck. */
const RISE = 30, FROM = 0.55, TO = -0.75, MIDDLE = -15
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const joinLine = (x, z) => RISE * smooth(FROM, TO, (x - MIDDLE) / Math.max(1e-3, Math.hypot(x - MIDDLE, z)))
/** How far a place is over the line of the neck, mm: the mesh owns what is over it, the body what is under it. */
export const overNeck = ([x, y, z]) => y + 0.32 * x - NECK - joinLine(x, z)
export const joinsWGSL = `
fn overNeck(p:vec3f)->f32{ let c=(p.x-(${MIDDLE}.))/max(1e-3,length(vec2f(p.x-(${MIDDLE}.),p.z))); return p.y+.32*p.x-${NECK}.-${RISE}.*(1.-smoothstep(${TO},${FROM},c)); }
`
/** The join of the head from distance functions with the stored body: one field, d = mix(body, head) over these mm above the line. Up to `from` the field is that of the body, so both passes draw the same surface at the line and as far as the body goes on over it (BEHIND).
 * The stored body is good to 40 mm over the line all round. shadow: the shape that casts the shadow is still the mesh of the head, whose neck is up to 18 mm wider; so far to the sun the light of the neck is read, mm. */
export const HEAD_JOIN = Object.freeze({ from: 11, to: 42, shadow: 26 })
/** How much of the head is in the field at a height over the line. */
export const headShare = (over) => smooth(HEAD_JOIN.from, HEAD_JOIN.to, over)
/** The share of the chest in the movement of a place of the head, y in mm from the middle between the eyes; the rest goes with the head. The same numbers for shapes (analytic-head-data.js) and places. */
export const CHEST = Object.freeze([-167, -65])
export const chestShare = (y) => 1 - smooth(...CHEST, y)
/** Share of a mesh point at a place of the rest pose (mm) that the surface of the body has. The clothes hold the skin of the mesh in under the cuffs, from about 890 mm on: there the body has all of it. */
export const wristShare = ([, y]) => smooth(872, 886, y)

/**
 * The points of a mesh that go on to the body. points, normals: 3 numbers each, m. stride, first: where they are in the array. share: of a place in mm. near(p in m) -> { d, n }: distance (m) and way out, or null where nothing is stored.
 * -> { at: numbers of the points, move: 3 numbers each (m), way: the normal of the body, share }
 */
export function onBody(points, count, share, near, { stride = 3, first = 0, keep = () => true } = {}) {
  const at = [], move = [], way = [], part = []
  for (let i = 0; i < count; i++) {
    const o = stride * i + first, p = [points[o], points[o + 1], points[o + 2]], s = share(p.map((v) => 1000 * v)); if (!(s > 0) || !keep(i)) continue
    const q = [...p]; let last = null
    for (let k = 0; k < 3; k++) { const hit = near(q); if (!hit) break; last = hit; for (let c = 0; c < 3; c++) q[c] -= hit.d * hit.n[c]; if (Math.abs(hit.d) < 5e-5) break }
    if (!last || Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > 0.012) continue
    at.push(i); part.push(s); for (let c = 0; c < 3; c++) { move.push(s * (q[c] - p[c])); way.push(last.n[c]) }
  }
  return { at: Uint32Array.from(at), move: Float32Array.from(move), way: Float32Array.from(way), share: Float32Array.from(part) }
}
/**
 * Fit horizontal sections of the neck to the stored skin. The source head
 * is wider and its midline differs from the trunk's. A closest-point snap
 * with the wrist's 12 mm cutoff left islands of unfitted skin on one side.
 * Follow rays about the trunk axis instead, preserving each point's height
 * above the seam so the cut in the mesh still meets the same SDF contour.
 */
export function joinNeck(points, count, near, keep) {
  const at = [], move = [], way = [], share = []
  for (let i = 0; i < count; i++) {
    if (!keep(i)) continue
    const x = points[3*i]*1000, y = points[3*i+1]*1000, z = points[3*i+2]*1000
    const height = overNeck([x, y, z])
    if (height < -2*BEHIND) continue
    const radius = Math.hypot(x-MIDDLE, z)
    if (radius < 1) continue
    // Along a radial line joinLine is constant. Heights are measured
    // along the inclined plane of the base of the neck.
    const dx = (x-MIDDLE)/radius, dz = z/radius
    // Let the wider mesh regain its width along the neck, not all at
    // once just above the seam. Leave the front free below the jaw.
    const end = HEAD_JOIN.to + 54*(1-smooth(.15, .85, dx))
    if (height >= end) continue
    const weight = 1-smooth(BEHIND, end, height)
    // Extend the last shared section upwards. Fade out its vertical
    // slope smoothly over one voxel instead of extrapolating a shoulder
    // flare into the neck or sampling beyond the stored field.
    const excess = Math.max(0, height-BEHIND)
    const slope = Math.exp(-excess/4)
    const sampleY = y - excess + 4*(1-slope)
    const ray = [dx, -.32*dx, dz]
    const hit = d => near([(x+d*dx)/1000, (sampleY+d*ray[1])/1000, (z+d*dz)/1000])
    // Bracket the surface one voxel at a time. The gradient at the
    // edge of the narrow band is unreliable for a Newton step.
    let d = 0, surface = hit(0)
    const step = surface?.d < 0 ? 4 : -4
    let prev = null, lo = 0, hi = 0
    for (let s = 0; s < 10 && radius+d > 4; s++) {
      if (surface && prev && surface.d*prev.d <= 0) {
        lo = Math.min(d, d-step)
        hi = lo + 4
        break
      }
      prev = surface
      d += step
      surface = hit(d)
    }
    if (hi === lo) continue
    for (let s = 0; s < 8; s++) {
      d = (lo+hi)/2
      surface = hit(d)
      if (!surface || Math.abs(surface.d) < .00001) break
      if (surface.d > 0) hi = d
      else lo = d
    }
    if (!surface) continue
    at.push(i)
    share.push(weight)
    move.push(...ray.map(v => v*d*weight/1000))
    const [nx,ny,nz] = surface.n
    const normal = [nx-.32*ny*(1-slope), ny*slope, nz]
    const length = Math.hypot(...normal) || 1
    way.push(...normal.map(v => v/length))
  }
  return { at: Uint32Array.from(at), move: Float32Array.from(move), way: Float32Array.from(way), share: Float32Array.from(share) }
}
/** Adds the moves to places and normals in place. -> a function that takes them back. */
export function putOn({ at, move, way, share }, pos, nor, { stride = 3, first = 0, turn = 0 } = {}) {
  const was = new Float32Array(6 * at.length)
  at.forEach((i, k) => {
    const o = stride * i + first, u = stride * i + turn, n = [0, 0, 0]
    for (let c = 0; c < 3; c++) { was[6 * k + c] = pos[o + c]; was[6 * k + 3 + c] = nor[u + c]; pos[o + c] += move[3 * k + c]; n[c] = nor[u + c] * (1 - share[k]) + way[3 * k + c] * share[k] }
    const l = Math.hypot(...n) || 1; for (let c = 0; c < 3; c++) nor[u + c] = n[c] / l
  })
  return () => at.forEach((i, k) => { for (let c = 0; c < 3; c++) { pos[stride * i + first + c] = was[6 * k + c]; nor[stride * i + turn + c] = was[6 * k + 3 + c] } })
}
