// Contact lives in district metres, before the compositor or the floating
// origin. Query the animated primitives directly, independent of screen LOD.
import { Matrix4, Vector3, Matrix3 } from 'three'
import { regionDistance } from './field-sample.js'

export function fieldCollider(anatomy, scale = 0.1, scene = null) {
  const frame = new Matrix4(),
    inverse = new Matrix4(),
    normalMatrix = new Matrix3()
  const point = new Vector3(),
    grad = new Vector3(),
    offset = new Vector3(),
    axes = new Vector3()
  let unit = 1
  function refresh() {
    anatomy.updateWorldMatrix(true, false)
    frame.copy(anatomy.matrixWorld)
    if (scene) frame.premultiply(inverse.copy(scene.matrixWorld).invert())
    inverse.copy(frame).invert()
    normalMatrix.getNormalMatrix(frame)
    axes.setFromMatrixScale(frame)
    unit = Math.min(axes.x, axes.y, axes.z) / scale
  }
  function nearest(p, maxGap = Infinity, normal = true) {
    if (!(unit > 0)) return null
    point.copy(p).multiplyScalar(scale).applyMatrix4(inverse)
    const band = maxGap / unit
    let best = band,
      group = null
    // Boxes are for rejecting regions outside the probe, not a distance
    // estimator. In particular an ellipsoid estimator can be lower than
    // the distance to its box. Keep every overlapping region.
    for (const g of anatomy.program.visibleGroups) {
      if (g.bounds.distanceToPoint(point) > band) continue
      const d = regionDistance(g, point)
      if (d < best) {
        best = d
        group = g
      }
    }
    if (!group) return null
    if (!normal) return best * unit
    const h = 0.003 / unit
    for (const key of ['x', 'y', 'z']) {
      offset.copy(point)
      offset[key] += h
      const a = regionDistance(group, offset)
      offset[key] -= 2 * h
      grad[key] = a - regionDistance(group, offset)
    }
    grad.applyMatrix3(normalMatrix).normalize()
    return { distance: best * unit, nx: grad.x, ny: grad.y, nz: grad.z, group }
  }
  return {
    refresh,
    nearest,
    sample(p, maxGap) {
      refresh()
      return nearest(p, maxGap)
    },
  }
}

// One compliant layer on the existing contact registry. Owners submit current
// state. Resolve velocities here, then contact.step projects residual overlaps
// and walls. Owners must consume both before publishing their next pose.
const { max, min, hypot, sqrt, sin, cos } = Math
const skin = 0.035
// Implicit normal damper plus compressive spring. Lean Pavement.contact_impulse_bound
// bounds the relative speed change, including the zero-compression case.
export function response(u, depth, dt) {
  const h = 42 * dt,
    k = 320 * dt * max(0, depth)
  return min(3.5, (h * max(0, u) + k) / (1 + h))
}

function parts(b) {
  const c = cos(b.yaw),
    d = sin(b.yaw)
  return b.parts.map(([x, z, r, lo, hi]) => ({
    x: b.x + c * x + d * z,
    z: b.z + c * z - d * x,
    r,
    lo: b.y + lo,
    hi: b.y + hi,
  }))
}

// First approach on a relative line segment. If the discs start in
// contact, use their current penetration. Retain entry normal through
// a complete pass, even if the endpoints alone would show no overlap.
export function sweep(a, b, p = a, q = b) {
  if (a.lo >= b.hi || b.lo >= a.hi) return null
  const x = p.x - q.x,
    z = p.z - q.z,
    dx = a.x - b.x - x,
    dz = a.z - b.z - z
  const r = a.r + b.r + skin,
    c = x * x + z * z - r * r
  let nx = a.x - b.x,
    nz = a.z - b.z
  const depth = r - hypot(nx, nz)
  if (c > 0) {
    const v = dx * dx + dz * dz,
      d = x * dx + z * dz,
      disc = d * d - v * c
    if (d >= 0 || disc < 0) return null
    const t = c / (-d + sqrt(disc))
    if (t > 1) return null
    nx = x + t * dx
    nz = z + t * dz
  } else if (depth <= 0) return null
  const n = hypot(nx, nz)
  return { nx: n ? nx / n : 1, nz: n ? nz / n : 0, depth: max(0, depth), crossed: depth < 0 }
}

export function bodySpace(contact, ground) {
  const fields = new Map(),
    owners = new Map()
  let previous = new Map(),
    current = new Map()
  const stats = { frames: 0, impulses: 0, swept: 0, fieldHits: 0, last: null }
  function impulse(a, b, hit, dt, id) {
    const { nx, nz, depth, crossed } = hit
    const u = ((b?.vx ?? 0) - a.vx) * nx + ((b?.vz ?? 0) - a.vz) * nz
    const speed = response(u, depth, dt)
    if (!(speed > 0)) return
    const wa = 1 / a.mass,
      wb = b && owners.has(b) ? 1 / b.mass : 0
    const j = speed / (wa + wb)
    a.vx += nx * j * wa
    a.vz += nz * j * wa
    if (wb) {
      b.vx -= nx * j * wb
      b.vz -= nz * j * wb
    }
    stats.impulses++
    if (crossed) stats.swept++
    if (!b) stats.fieldHits++
    stats.last = { a: a.id, b: id, impulse: j, depth, nx, nz }
    owners.get(a)?.(stats.last)
    if (wb) owners.get(b)?.(stats.last)
  }
  function solve(dt) {
    stats.frames++
    current = new Map()
    for (const b of contact.bodies) if (b.active) current.set(b, parts(b))
    for (const f of fields.values()) f.refresh()
    const handled = new Set()
    for (const a of owners.keys()) {
      if (!current.has(a)) continue
      handled.add(a)
      const ap = current.get(a)
      for (const [b, bp] of current) {
        if (handled.has(b)) continue
        // No paths, velocities or future keys required for this sweep.
        let best = null
        for (let i = 0; i < ap.length; i++)
          for (let j = 0; j < bp.length; j++) {
            const hit = sweep(ap[i], bp[j], previous.get(a)?.[i], previous.get(b)?.[j])
            if (hit && (!best || best.depth < hit.depth)) best = hit
          }
        if (best) impulse(a, b, best, dt, b.id)
      }
      const floor = ground(a.x, a.z)
      for (const [id, f] of fields) {
        let best = null
        for (const p of ap) {
          const hit = f.nearest({ x: p.x, z: p.z, y: floor + (p.lo + p.hi) / 2 }, p.r + skin)
          if (!hit) continue
          const n = hypot(hit.nx, hit.nz)
          // No horizontal response to an exactly vertical normal.
          if (n < 0.01) continue
          const depth = p.r + skin - hit.distance
          if (!best || depth > best.depth) best = { nx: hit.nx / n, nz: hit.nz / n, depth }
        }
        if (best) impulse(a, null, best, dt, id)
      }
    }
    previous = current
  }
  contact.constraints.push(solve)
  contact.after.push(() => {
    // Keep corrected positions for next tick's sweep. A recycled body can
    // opt out of history by calling forget when teleported or reassigned.
    for (const b of current.keys()) if (b.dx || b.dz) current.set(b, parts(b))
  })
  // Lens visibility only. A blocked view costs the camera a candidate.
  function blocked(a, b, ignore) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z
    const n = max(1, Math.ceil(hypot(dx, dy, dz) / 0.18))
    const floor = ground(b.x, b.z)
    for (let i = 0; i < n; i++) {
      const t = i / n,
        p = { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t }
      for (const f of fields.values()) if (f.nearest(p, 0.13, false) != null) return true
      for (const [body, list] of current) {
        if (body === ignore) continue
        for (const q of list)
          if (
            p.y - floor >= q.lo &&
            p.y - floor <= q.hi &&
            (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (q.r + 0.08) ** 2
          )
            return true
      }
    }
    return false
  }
  return {
    fields,
    stats,
    blocked,
    respond: (b, fn) => owners.set(b, fn),
    reset(b) {
      previous.delete(b)
    },
    forget(b) {
      previous.delete(b)
      owners.delete(b)
    },
  }
}
