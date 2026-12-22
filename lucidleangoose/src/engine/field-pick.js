// Picking the fields the GPU draws (characters, cars, Parkie units, the jellyfish): the long press and the tap
// (navigation.js pickAt) see them at their posed shape. The objects are the ones the field renderer draws
// (field-actors.js): an Object3D with a compiled program, visible up its parent chain, on the camera's layers;
// a fleet (field-fleet.js) gives one world matrix per instance. The CPU program follows the posed channels (each
// owner calls program.update or setChannels every frame).
// Broad test: the ray against the box of each visible region, in the field's own frame; fields nearest first, and
// a field whose box starts past the best hit is not marched. Narrow test: a sphere trace of the same regions
// (field-sample.js regionDistance) made for a pick, not for a picture: a region is sampled only while its box is
// nearer than the nearest distance so far (a lower bound, so no surface is stepped over), the surface tolerance
// grows with the distance (a fraction of a pixel, `pixel`), and there is no normal. A jellyfish's tentacles cost
// 1.3 ms an evaluation on a desktop CPU: the full march (intersectField) took 120 ms a ray, this one takes a few.
// Design and costs: docs/navigation-20261215.md, "Long press on a character".
import { Matrix4, Ray, Vector3 } from 'three'
import { airExit, ellipsoidHit, regionDistance } from './field-sample.js'

const inverse = new Matrix4(),
  local = new Ray(),
  tip = new Vector3(),
  mid = new Vector3(),
  point = new Vector3()

/** The field objects of a scene that the renderer would draw now: [{ object, program, matrix, instance, water }]. */
export function fieldTargets(scene, camera = null) {
  const out = []
  scene.traverse((object) => {
    const program = object.program
    if (!program?.groups || object.userData?.noPick) return
    // water: a field in water (userData.fieldWater up the chain, worlds/placed.js) is seen through the surface
    let water = false
    for (let p = object; p; p = p.parent) {
      if (!p.visible) return
      if (p.userData?.fieldWater) water = true
    }
    if (camera && !camera.layers.test(object.layers)) return
    if (!(program.visibleGroups ?? program.groups).length) return
    const fleet = object.fieldFleet
    if (fleet) {
      for (let i = 0; i < Math.min(fleet.count, fleet.capacity); i++) out.push({ object, program, matrix: fleet.matrices[i], instance: i, water })
      return
    }
    object.updateWorldMatrix(true, false)
    out.push({ object, program, matrix: object.matrixWorld, instance: -1, water })
  })
  return out
}

/** The ray's span [near, far] (near >= 0) in a region's box grown by pad, or null. */
export function slab(g, o, d, pad = 0) {
  let a = 0,
    b = Infinity
  for (const axis of ['x', 'y', 'z']) {
    const lo = g.min[axis] - pad - o[axis],
      hi = g.max[axis] + pad - o[axis],
      v = d[axis]
    if (v === 0) {
      if (lo > 0 || hi < 0) return null
      continue
    }
    const p = lo / v,
      q = hi / v
    a = Math.max(a, Math.min(p, q))
    b = Math.min(b, Math.max(p, q))
    if (a > b) return null
  }
  return [a, b]
}

// A region's cost order: its shapes, a swept curve counting ten.
const cost = (g) => g.shapes.reduce((n, sh) => n + (sh.type === 'sweep' ? 10 : 1), 0)

/** The distance from p to a region's box (0 inside): a lower bound of the distance to its surface. */
function boxDistance(g, p) {
  const dx = Math.max(g.min.x - p.x, 0, p.x - g.max.x),
    dy = Math.max(g.min.y - p.y, 0, p.y - g.max.y),
    dz = Math.max(g.min.z - p.z, 0, p.z - g.max.z)
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

/**
 * The first surface of a program on a ray in its own frame (unit direction), in [t0, t1]: the ray parameter, or
 * null. regions: [{ g, near, far }] crossed by the ray. eps(t): the tolerance at t. Steps of 0.9 of the distance
 * (an ellipsoid's estimate can be a little long, as intersectField's 0.85). Gives up (null) past deadline (ms).
 */
export function marchRegions(regions, origin, dir, t0, t1, eps, steps = 64, deadline = Infinity) {
  if (regions.length === 1 && steps > 0 && t0 <= t1) {
    const { shapes } = regions[0].g
    if (shapes.length === 1 && shapes[0].type === 'ellipsoid') {
      if (performance.now() > deadline) return null
      const hit = ellipsoidHit(shapes[0], origin, dir, t0, t1)
      if (hit != null) return hit
      // A finger also selects a near miss within its pixel tolerance.
    }
  }
  // one cut region (a cave's rock): start where the ray leaves the air of its cutters (lean/AirExit.lean)
  let t = regions.length === 1 ? airExit(regions[0].g, origin, dir, t0, t1) : t0
  for (const r of regions) r.lo = -Infinity
  for (let i = 0; i < steps && t <= t1; i++) {
    point.copy(origin).addScaledVector(dir, t)
    let best = Infinity
    for (const r of regions) {
      if (t > r.far) continue
      // a lower bound first: the box, and the region's last distance less the way since (a distance changes no
      // faster than the point moves; 0.9 for an estimate that runs long)
      if (Math.max(boxDistance(r.g, point), 0.9 * r.lo - (t - r.at)) >= best) continue
      const d = regionDistance(r.g, point)
      r.lo = d
      r.at = t
      if (d < best) best = d
    }
    const e = eps(t)
    if (best <= e) return t
    // past every region still ahead: nothing more on this ray
    if (best === Infinity) return null
    t += Math.max(best * 0.9, e * 0.5)
    if ((i & 3) === 3 && performance.now() > deadline) return null
  }
  return null
}

/**
 * The nearest field surface on a world ray in [near, far] (world units):
 * { distance, point, object, instance, water, ms, marched } or null. targets: fieldTargets() (or a subset).
 * pixel: the tolerance a unit of distance (radians; a ray that passes this close to a surface hits it: two
 * pixels for a tap, the finger's slop for a long press). steps: the march budget a field; budgetMs: the time
 * budget of the call (a field still marching then is a miss). stats, if given, gets broadMs, marchMs, marched.
 */
export function pickFields(targets, ray, { near = 0, far = Infinity, pixel = 0, steps = 64, budgetMs = 4, stats = null } = {}) {
  const t0 = performance.now()
  const deadline = t0 + budgetMs
  const dir = ray.direction
  const candidates = []
  for (const t of targets) {
    if (!t.matrix || t.matrix.determinant() === 0) continue
    inverse.copy(t.matrix).invert()
    local.origin.copy(ray.origin).applyMatrix4(inverse)
    tip.copy(ray.origin).add(dir).applyMatrix4(inverse)
    local.direction.subVectors(tip, local.origin)
    // local units per world unit along the ray
    const k = local.direction.length()
    if (!(k > 0)) continue
    local.direction.divideScalar(k)
    const regions = []
    let tn = Infinity,
      tf = -Infinity,
      size = 0
    for (const g of t.program.visibleGroups ?? t.program.groups) {
      if (!g.min || !g.max) continue
      const extent = g.min.distanceTo(g.max)
      size = Math.max(size, extent)
      // the box grown by the tolerance there (a ray that passes a surface within it hits)
      const pad = extent * 1e-3 + pixel * (mid.addVectors(g.min, g.max).multiplyScalar(0.5).distanceTo(local.origin) + extent)
      const span = slab(g, local.origin, local.direction, pad)
      if (!span) continue
      regions.push({ g, near: span[0], far: span[1] })
      tn = Math.min(tn, span[0])
      tf = Math.max(tf, span[1])
    }
    if (!regions.length || tn / k > far || tf / k < near) continue
    // cheap regions first: their distance then lets the box test skip the costly ones (swept curves, a jellyfish's
    // tentacles: 0.15 ms each on a desktop)
    regions.sort((a, b) => cost(a.g) - cost(b.g))
    candidates.push({ t, k, tn, tf, regions, origin: local.origin.clone(), direction: local.direction.clone(), size })
  }
  candidates.sort((a, b) => a.tn / a.k - b.tn / b.k)
  const t1 = performance.now()
  let best = null,
    marched = 0
  for (const c of candidates) {
    if (best && c.tn / c.k >= best.distance) break
    if (performance.now() > deadline) break
    marched++
    const limit = Math.min(c.tf, Math.min(far, best ? best.distance : far) * c.k)
    const start = Math.max(near * c.k, c.tn)
    if (!(limit >= start)) continue
    const floor = c.size * 1e-3
    const hit = marchRegions(c.regions, c.origin, c.direction, start, limit, (s) => Math.max(floor, pixel * s), steps, deadline)
    if (hit == null) continue
    const distance = hit / c.k
    if (!best || distance < best.distance) best = { distance, object: c.t.object, instance: c.t.instance, water: c.t.water }
  }
  if (stats) {
    stats.broadMs = t1 - t0
    stats.marchMs = performance.now() - t1
    stats.marched = marched
  }
  if (!best) return null
  best.point = ray.origin.clone().addScaledVector(dir, best.distance)
  best.ms = performance.now() - t0
  best.marched = marched
  return best
}

/**
 * The owner of a picked object: the first object up its parent chain that names one (userData.pickOwner, an
 * Object3D: a fleet's unit frame, the crowd's anatomy frame), else the object itself.
 */
export function pickOwner(object) {
  for (let x = object; x; x = x.parent) if (x.userData?.pickOwner) return x.userData.pickOwner
  return object
}
