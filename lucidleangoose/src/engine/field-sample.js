// CPU queries consume exactly the same live groups and poses as the renderer.
// All coordinates, normals and distances here are in the program's frame.
import { outsideBand } from './field-plan.js'
import { chordHit } from './field-geometry-plan.js'
import { packPrimitive } from './field-portable.js'
import { Quaternion, Triangle, Vector3 } from 'three'

const local = new Vector3(),
  inverse = new Quaternion()
const patch = new Triangle(),
  ab = new Vector3(),
  ac = new Vector3()
const axes = ['x', 'y', 'z']

// A ruffled membrane in its packed frame (field-portable.js packPrimitive; field-shader.js ruffleOf, the same
// displacement and the same step bound).
const record = new Float32Array(24),
  shifted = new Vector3()
function ruffled(shape, p) {
  packPrimitive(shape, record, 0)
  const r = record,
    A = r[19],
    n = shape.folds
  if (!A) return membraneAt(shape, p, shape.thickness)
  const vx = p.x - r[0],
    vy = p.y - r[1],
    vz = p.z - r[2]
  const qx = vx * r[16] + vy * r[17] + vz * r[18],
    qy = vx * r[4] + vy * r[5] + vz * r[6],
    qz = vx * r[20] + vy * r[21] + vz * r[22]
  const t = shape.thickness,
    reach = t + Math.abs(A)
  const plain = membraneAt(shape, p, reach)
  const L = r[8], cy = r[10]
  const u = Math.min(1, Math.max(0, qy / cy))
  const w = A > 0 ? u : 1 - u
  const k = (Math.PI * n) / L
  const sn = Math.sin(k * Math.min(L, Math.max(0, qx)))
  const a = Math.abs(A)
  const D = a * w * sn
  const slope = a * Math.max(k, 1 / cy)
  const scale = 2 / (Math.hypot(2, slope) + slope)
  // move p by -D along the panel's normal: the plain slab's distance there
  shifted.set(p.x - D * r[20], p.y - D * r[21], p.z - D * r[22])
  return Math.max(plain, membraneAt(shape, shifted, t) * scale)
}
function membrane(shape, p) {
  return shape.ruffle ? ruffled(shape, p) : membraneAt(shape, p, shape.thickness ?? shape.size.x)
}
function membraneAt({ a, b, c }, p, thickness) {
  ab.subVectors(b, a)
  ac.subVectors(c, a)
  // At a fold a panel can collapse to a segment (or a single point).
  if (local.crossVectors(ab, ac).lengthSq() < 1e-24) {
    const xy = ab.lengthSq(),
      xz = ac.lengthSq(),
      yz = b.distanceToSquared(c)
    const start = yz > xy && yz > xz ? b : a
    const end = start === b || xz > xy ? c : b
    const edge = ab.subVectors(end, start)
    const t = edge.lengthSq() ? local.subVectors(p, start).dot(edge) / edge.lengthSq() : 0
    local.copy(start).addScaledVector(edge, Math.min(1, Math.max(0, t)))
  } else patch.set(a, b, c).closestPointToPoint(p, local)
  return local.distanceTo(p) - thickness
}

// Minimise |B(t)-p| - R(t) along a gently bending quadratic span.
// Newton steps use the derivative multiplied by |B-p| to avoid an unstable
// reciprocal on the spine. Also check both end caps and any stalled steps.
function sweep({ a, b, c, size: r }, p, station) {
  const ax = a.x - p.x,
    ay = a.y - p.y,
    az = a.z - p.z
  const bx = 2 * (b.x - a.x),
    by = 2 * (b.y - a.y),
    bz = 2 * (b.z - a.z),
    br = 2 * (r.y - r.x)
  const cx = c.x - a.x - bx,
    cy = c.y - a.y - by,
    cz = c.z - a.z - bz,
    cr = r.z - r.x - br
  const dx = c.x - a.x,
    dy = c.y - a.y,
    dz = c.z - a.z
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const chord = dx * dx + dy * dy + dz * dz
  let t = chord > 1e-12 ? clamp(-(ax * dx + ay * dy + az * dz) / chord) : 0.5
  // A zero chord can be an out-and-back stroke. If the entire spine also
  // collapses to a point, test the extremum of the radius exactly.
  if (chord <= 1e-12 && bx * bx + by * by + bz * bz <= 1e-12 && cr < 0) t = clamp((-0.5 * br) / cr)
  const start = a.distanceTo(p) - r.x, end = c.distanceTo(p) - r.z
  let best = Math.min(start, end), along = end < start ? 1 : 0
  for (let i = 0; i < 4; i++) {
    const x = ax + t * (bx + t * cx),
      y = ay + t * (by + t * cy),
      z = az + t * (bz + t * cz),
      rad = r.x + t * (br + t * cr)
    const vx = bx + 2 * t * cx,
      vy = by + 2 * t * cy,
      vz = bz + 2 * t * cz,
      vr = br + 2 * t * cr
    const length = Math.sqrt(x * x + y * y + z * z),
      dot = x * vx + y * vy + z * vz
    if (length - rad < best) {
      best = length - rad
      along = t
    }
    const curvature =
      vx * vx +
      vy * vy +
      vz * vz +
      2 * (x * cx + y * cy + z * cz - length * cr) -
      (vr * dot) / Math.max(length, 1e-7)
    t = clamp(t - (dot - vr * length) / Math.max(curvature, 1e-9))
  }
  if (station) station.along = along
  return best
}
// Exact signed distance to a capped cone (flat caps) in its axial half-plane: q = (radial, along), half
// length h, radius ra at -h and rb at +h. The nearest of the three profile edges; inside left of the side.
export function cone(x, y, h, ra, rb) {
  const near = (px, py, ax, ay, bx, by) => {
    const sx = bx - ax,
      sy = by - ay
    const t = Math.max(0, Math.min(1, ((px - ax) * sx + (py - ay) * sy) / (sx * sx + sy * sy || 1)))
    return Math.hypot(px - ax - t * sx, py - ay - t * sy)
  }
  const d = Math.min(near(x, y, 0, -h, ra, -h), near(x, y, ra, -h, rb, h), near(x, y, rb, h, 0, h))
  const inside = Math.abs(y) < h && (rb - ra) * (y + h) - 2 * h * (x - ra) > 0
  return inside ? -d : d
}
// A bell (field-program.js): the quadratic profile in the axial half-plane (radial, along the axis from the
// apex), as the shader's bellDistance. Exact for a surface of revolution up to the sweep's Newton steps.
const profile = { a: new Vector3(), b: new Vector3(), c: new Vector3(), size: null },
  half = new Vector3()
export function bellAt(shape, p) {
  const { x, y, z } = local.subVectors(p, shape.center).applyQuaternion(inverse.copy(shape.quat).conjugate())
  const { x: rm, y: hm, z: bulge } = shape.size
  profile.a.set(0, 0, 0)
  profile.b.set(bulge * rm, 0, 0)
  profile.c.set(rm, -hm, 0)
  profile.size = shape.profile
  return sweep(profile, half.set(Math.hypot(x, z), y, 0))
}
function primitive(shape, p, station) {
  if (shape.type === 'sweep') return sweep(shape, p, station)
  if (shape.type === 'bell') return bellAt(shape, p)
  if (shape.type === 'membrane') return membrane(shape, p)
  const { x, y, z } = local
    .subVectors(p, shape.center)
    .applyQuaternion(inverse.copy(shape.quat).conjugate())
  const { x: a, y: b, z: c } = shape.size
  switch (shape.type) {
    case 'ellipsoid': {
      const rx = x / a,
        ry = y / b,
        rz = z / c
      const k = Math.hypot(rx, ry, rz)
      return k === 0 ? -Math.min(a, b, c) : (k * (k - 1)) / Math.hypot(rx / a, ry / b, rz / c)
    }
    case 'torus':
      return Math.hypot(Math.hypot(x, z) - a, y) - b
    case 'box': {
      // shape.round: the edge radius of a rounded box (field-program.js)
      const r = shape.round ?? 0
      const u = Math.abs(x) - a + r,
        v = Math.abs(y) - b + r,
        w = Math.abs(z) - c + r
      return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(0, Math.max(u, v, w)) - r
    }
    case 'taper': {
      // Signed distance to the convex hull of the two endpoint spheres.
      const h = 2 * b,
        r = Math.hypot(x, z)
      if (h <= Math.abs(a - c)) return Math.min(Math.hypot(r, y + b) - a, Math.hypot(r, y - b) - c)
      const s = (a - c) / h,
        co = Math.sqrt(1 - s * s)
      const along = co * (y + b) - s * r
      if (along <= 0) return Math.hypot(r, y + b) - a
      if (along >= h * co) return Math.hypot(r, y - b) - c
      return co * r + s * (y + b) - a
    }
    case 'cone':
      return cone(Math.hypot(x, z), y, b, a, c)
    default:
      throw Error('Unsupported distance primitive ' + shape.type)
  }
}

function smoothMin(a, b, k) {
  const h = Math.max(0, k - Math.abs(a - b))
  return Math.min(a, b) - (k > 0 ? (h * h) / (4 * k) : 0)
}
function distance({ shapes, op, k }, p) {
  let d = primitive(shapes[0], p)
  for (let i = 1; i < shapes.length; i++) {
    const stroke = shapes[i]
    if (stroke.a && stroke.bounds) {
      // A smooth minimum is unchanged beyond its blend width. Keep
      // intersections exact and never discard the first operand.
      const limit =
        op === 'smoothUnion' || op === 'union'
          ? d
          : op === 'subtract' || op === 'smoothSubtract'
            ? -d
            : Infinity
      if (outsideBand(stroke.bounds, p, limit + k + 1e-7)) continue
    }
    const b = primitive(stroke, p)
    switch (op) {
      case 'union':
        d = Math.min(d, b)
        break
      case 'smoothUnion':
        d = smoothMin(d, b, k)
        break
      case 'subtract':
        d = Math.max(d, -b)
        break
      case 'smoothSubtract':
        d = -smoothMin(-d, b, k)
        break
      case 'intersect':
        d = Math.max(d, b)
        break
      case 'smoothIntersect':
        d = -smoothMin(-d, -b, k)
        break
      default:
        throw Error('Unsupported distance operation ' + op)
    }
  }
  return d
}

/** The distance of one primitive, and of one region (a group), at a point (field-material-gl.js bakes). */
export { primitive as primitiveDistance, distance as regionDistance }

/** A negative value means solid. The ellipsoid is a distance estimator. */
export function sampleField(program, point) {
  let d = Infinity
  for (const group of program.visibleGroups ?? program.groups) {
    if (group.strokeSlack != null && outsideBand(group, point, d + group.strokeSlack)) continue
    d = Math.min(d, distance(group, point))
  }
  return d
}

/**
 * sampleField with a per-region offset: pad(group) is subtracted from that region's distance (thin membranes
 * thickened to a bake's cell size, gl-stage.js). Returns [distance, region]: the region nearest the point.
 */
export function sampleFieldPadded(program, point, pad) {
  let d = Infinity,
    nearest = null
  for (const group of program.visibleGroups ?? program.groups) {
    const extra = pad(group)
    if (group.strokeSlack != null && outsideBand(group, point, d + extra + group.strokeSlack)) continue
    const v = distance(group, point) - extra
    if (v < d) {
      d = v
      nearest = group
    }
  }
  return [d, nearest]
}

// Clip against the live bounds. Parallel rays on a slab must not produce 0/0.
function clip(group, origin, dir, near, far, eps) {
  for (const axis of axes) {
    const lo = group.min[axis] - eps - origin[axis],
      hi = group.max[axis] + eps - origin[axis]
    const v = dir[axis]
    if (v === 0) {
      if (lo > 0 || hi < 0) return null
    } else {
      near = Math.max(near, (v > 0 ? lo : hi) / v)
      far = Math.min(far, (v > 0 ? hi : lo) / v)
      if (near > far) return null
    }
  }
  return { group, near, far }
}

// Same clipped chord as the WebGPU field pass. Only use this for a single
// shape in an isolated interval. A neighbour can hide either boundary.
export function ellipsoidHit(shape, origin, dir, near, far, normal) {
  const { center, quat, size } = shape
  inverse.copy(quat).conjugate()
  const p = local.subVectors(origin, center).addScaledVector(dir, near).applyQuaternion(inverse).divide(size)
  const d = dir.clone().applyQuaternion(inverse).divide(size)
  const a = d.lengthSq()
  const t = -p.dot(d) / a
  const h2 = 1 - p.addScaledVector(d, t).lengthSq()
  if (h2 < 0) return null
  const h = Math.sqrt(h2 / a)
  const hit = chordHit(t, h)
  if (hit < 0 || hit > far - near) return null
  if (normal) normal.copy(p).addScaledVector(d, hit - t).divide(size).applyQuaternion(quat).normalize()
  return near + hit
}

function normalAt(group, point, h) {
  const p = new Vector3(),
    n = new Vector3()
  for (const axis of axes) {
    p.copy(point)
    p[axis] += h
    const a = distance(group, p)
    p[axis] -= 2 * h
    n[axis] = a - distance(group, p)
  }
  return n.normalize()
}

// airExit (field-shader.js, the WGSL of the same name; docs/squibb-chamber-20261215.md section 2; the Lean statement:
// lean/AirExit.lean). In a cut region (subtract or smoothSubtract) every point inside a cutter is air: the region's
// distance is at least minus that cutter's. So a ray that starts inside a convex cutter (an ellipsoid, or a box with
// sharp edges) can start its march where it leaves it, times 0.9995, and again from there, up to 4 hops. The same
// tests and constants as the WGSL, line for line (tests/air-exit.test.js; scripts/air-exit-parity-browser.mjs runs
// the WGSL itself). Other kinds and rounded boxes are left to the march.
const hopPoint = new Vector3(),
  hopO = new Vector3(),
  hopD = new Vector3(),
  hopTurn = new Quaternion()
export function airExit(group, origin, dir, start, limit) {
  if (group.op !== 'subtract' && group.op !== 'smoothSubtract') return start
  let t = start
  for (let hop = 0; hop < 4; hop++) {
    hopPoint.copy(origin).addScaledVector(dir, t)
    let next = t
    for (let j = 1; j < group.shapes.length; j++) {
      const f = group.shapes[j]
      const ellipsoid = f.type === 'ellipsoid'
      if (!ellipsoid && !(f.type === 'box' && (f.round ?? 0) === 0)) continue
      hopTurn.copy(f.quat).conjugate()
      const o = hopO.subVectors(hopPoint, f.center).applyQuaternion(hopTurn)
      const d = hopD.copy(dir).applyQuaternion(hopTurn)
      const { x: sx, y: sy, z: sz } = f.size
      let leave = -1
      if (ellipsoid) {
        const ox = o.x / sx,
          oy = o.y / sy,
          oz = o.z / sz
        const dx = d.x / sx,
          dy = d.y / sy,
          dz = d.z / sz
        const a = dx * dx + dy * dy + dz * dz
        const b = ox * dx + oy * dy + oz * dz
        const c = ox * ox + oy * oy + oz * oz - 1
        if (c < 0 && a > 0) leave = (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a
      } else if (Math.abs(o.x) < sx && Math.abs(o.y) < sy && Math.abs(o.z) < sz) {
        const inv = (v) => 1 / (Math.abs(v) < 1e-10 ? 1e-10 : v)
        const far = (v, h, q) => Math.max((-h - q) * inv(v), (h - q) * inv(v))
        leave = Math.min(far(d.x, sx, o.x), far(d.y, sy, o.y), far(d.z, sz, o.z))
      }
      next = Math.max(next, t + 0.9995 * leave)
    }
    if (next <= t + 0.0001 * (1 + t)) break
    t = next
    if (t > limit) break
  }
  return t
}

/** Closest surface in [near,far], or null. The returned group is live.
 * Each connected run of bounds gets its own step budget. Sampling the
 * union along overlapping runs suppresses hidden seams on inside-out rays.
 */
export function intersectField(
  program,
  ray,
  { near = 0, far = Infinity, epsilon = 1e-4, steps = 128 } = {},
) {
  if (
    !Number.isFinite(near) ||
    near < 0 ||
    !(far >= near) ||
    !Number.isInteger(steps) ||
    steps < 1 ||
    steps > 4096 ||
    !Number.isFinite(epsilon) ||
    epsilon <= 0
  )
    throw new RangeError('Invalid field ray options')
  const origin = ray.origin,
    dir = ray.direction.clone().normalize()
  if (!(dir.lengthSq() > 0)) throw new RangeError('Expected nonzero field ray direction')
  const runs = []
  for (const g of program.visibleGroups ?? program.groups) {
    const entry = clip(g, origin, dir, near, far, epsilon * 2)
    if (entry) runs.push(entry)
  }
  runs.sort((a, b) => a.near - b.near)
  const point = new Vector3()
  let winner
  for (let i = 0; i < runs.length;) {
    const start = i
    let t = runs[i].near,
      end = runs[i++].far
    while (i < runs.length && runs[i].near <= end) end = Math.max(end, runs[i++].far)
    // A run of one cut region: start where the ray leaves the air of its cutters (airExit). Not over a run of
    // several regions: another region's surface may lie in that air.
    if (i - start === 1) {
      const { group } = runs[start]
      if (group.shapes.length === 1 && group.shapes[0].type === 'ellipsoid') {
        const normal = new Vector3()
        const hit = ellipsoidHit(group.shapes[0], origin, dir, t, end, normal)
        if (hit != null) return { point: point.copy(origin).addScaledVector(dir, hit), normal, distance: hit, group }
        continue
      }
      t = airExit(runs[start].group, origin, dir, t, end)
      if (t > end) continue
    }
    function sample(s) {
      point.copy(origin).addScaledVector(dir, s)
      let best = Infinity
      for (let j = start; j < i; j++) {
        const g = runs[j].group
        if (g.strokeSlack != null && outsideBand(g, point, best + g.strokeSlack)) continue
        const d = distance(g, point)
        if (d < best) {
          best = d
          winner = g
        }
      }
      return best
    }
    let prev, prevT
    for (let j = 0; j < steps; j++) {
      const d = sample(t)
      if (Math.abs(d) <= epsilon || prev * d < 0) {
        // Highly eccentric ellipsoids can overstep near an interior axis.
        if (Math.abs(d) > epsilon) {
          for (let pass = 0; pass < 32 && t - prevT > epsilon; pass++) {
            const mid = (prevT + t) * 0.5
            if (sample(mid) * prev > 0) prevT = mid
            else t = mid
          }
          t = (prevT + t) * 0.5
          sample(t)
        }
        return { point, normal: normalAt(winner, point, epsilon), distance: t, group: winner }
      }
      if (t === end) break
      prev = d
      prevT = t
      t = Math.min(end, t + Math.abs(d) * 0.85)
    }
  }
  return null
}
