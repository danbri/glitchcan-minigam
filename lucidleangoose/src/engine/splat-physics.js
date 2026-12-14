// Lucid LCD-047, integrated with the same fixed-step collision world as
// the rest of Goose. A cloud uses a rigid proxy or eight XPBD cage nodes.
// Never spawn a body per Gaussian or write through the source document.
import { Box3, Matrix4, Object3D, Quaternion, Vector3 } from 'three'
import { Vec3 } from 'cannon-es'
import { Physics } from './physics.js'

function boundsOf(data, start, end) {
  const box = new Box3()
  const p = new Vector3()
  for (let i = start; i < end; i += 14) {
    p.fromArray(data, i)
    const r = Math.max(data[i + 7], data[i + 8], data[i + 9])
    box.expandByPoint(p.addScalar(-r))
    box.expandByPoint(p.addScalar(2 * r))
  }
  const center = box.getCenter(new Vector3())
  const half = box.getSize(new Vector3()).multiplyScalar(0.5)
  half.max(new Vector3(0.01, 0.01, 0.01))
  return { center, half }
}

function add(world, position, spec) {
  const proxy = new Object3D()
  proxy.position.copy(position)
  return world.add(proxy, spec)
}

function rigid(world, range, mass) {
  const { center, half, start, end } = range
  const body = add(world, center, { shape: 'box', halfExtents: half.toArray(), mass })
  const p = new Vector3(),
    q = new Quaternion(),
    rot = new Quaternion()
  function pose(src, out) {
    if (!mass) return
    rot.copy(body.quaternion)
    for (let i = start; i < end; i += 14) {
      p.fromArray(src, i).sub(center).applyQuaternion(rot).add(body.position).toArray(out, i)
      q.fromArray(src, i + 3)
        .premultiply(rot)
        .toArray(out, i + 3)
    }
  }
  function kick(impulse, point) {
    if (mass) body.applyImpulse(impulse, point?.vsub(body.position))
  }
  return { pose, kick }
}

function soft(world, range, mass, compliance) {
  const { center, half, start, end } = range
  const radius = 0.26 * Math.min(half.x, half.y, half.z)
  const extents = half.clone().addScalar(-radius)
  const nodes = [],
    links = [],
    previous = []
  for (let i = 0; i < 8; i++) {
    const p = new Vector3(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1).multiply(extents).add(center)
    const b = add(world, p, {
      shape: 'sphere',
      radius,
      mass: mass / 8,
      linearDamping: 0.2,
      fixedRotation: true,
    })
    // Cube edges, face diagonals and all four volume diagonals.
    for (const other of nodes)
      links.push({ a: other, b, rest: other.position.distanceTo(b.position), lambda: 0 })
    nodes.push(b)
    previous.push(new Vec3())
  }
  const delta = new Vec3()
  const alpha = compliance / (world.dt * world.dt)
  function solve() {
    for (let i = 0; i < 8; i++) previous[i].copy(nodes[i].position)
    for (const link of links) link.lambda = 0
    for (let k = 0; k < 4; k++)
      for (const link of links) {
        const { a, b, rest } = link
        b.position.vsub(a.position, delta)
        const length = delta.normalize()
        if (!(length > 0)) continue
        const step = (rest - length - alpha * link.lambda) / (a.invMass + b.invMass + alpha)
        link.lambda += step
        a.position.addScaledVector(-a.invMass * step, delta, a.position)
        b.position.addScaledVector(b.invMass * step, delta, b.position)
      }
    for (let i = 0; i < 8; i++) {
      const node = nodes[i]
      node.position.vsub(previous[i], delta)
      node.velocity.addScaledVector(1 / world.dt, delta, node.velocity)
      node.aabbNeedsUpdate = true
    }
  }
  world.world.addEventListener('postStep', solve)

  const rot = new Quaternion(),
    q = new Quaternion(),
    axes = new Matrix4()
  const u = new Vector3(),
    v = new Vector3(),
    w = new Vector3(),
    p = new Vector3()
  function pose(src, out) {
    // The centre Jacobian gives a common rotation for the principal axes.
    // Positions get the full trilinear deformation including local shear.
    u.set(0, 0, 0)
    v.set(0, 0, 0)
    for (let i = 0; i < 8; i++) {
      u.addScaledVector(nodes[i].position, i & 1 ? 1 : -1)
      v.addScaledVector(nodes[i].position, i & 2 ? 1 : -1)
    }
    u.normalize()
    w.crossVectors(u, v).normalize()
    v.crossVectors(w, u)
    if (w.lengthSq() > 0) rot.setFromRotationMatrix(axes.makeBasis(u, v, w)).normalize()
    for (let i = start; i < end; i += 14) {
      const x = 0.5 + (0.5 * (src[i] - center.x)) / extents.x
      const y = 0.5 + (0.5 * (src[i + 1] - center.y)) / extents.y
      const z = 0.5 + (0.5 * (src[i + 2] - center.z)) / extents.z
      p.set(0, 0, 0)
      for (let j = 0; j < 8; j++)
        p.addScaledVector(
          nodes[j].position,
          (j & 1 ? x : 1 - x) * (j & 2 ? y : 1 - y) * (j & 4 ? z : 1 - z),
        )
      p.toArray(out, i)
      q.fromArray(src, i + 3)
        .premultiply(rot)
        .toArray(out, i + 3)
    }
  }
  function kick(impulse, point) {
    if (point) {
      const closest = nodes.reduce((a, b) =>
        a.position.distanceSquared(point) < b.position.distanceSquared(point) ? a : b,
      )
      closest.applyImpulse(impulse)
    } else {
      const share = impulse.scale(1 / 8)
      for (const node of nodes) node.applyImpulse(share)
    }
  }
  return { pose, kick }
}

// In composition order so that even two instances of a shared template can
// move independently. Above the body budget, keep a swarm together as a unit.
function ranges(doc, data, mode) {
  const result = []
  let cursor = 0,
    budget = 192
  for (const [index, obj] of doc.objects.entries()) {
    const motion = obj.physics ?? mode
    if (!['static', 'rigid', 'soft', 'none'].includes(motion))
      throw new Error('Unknown splat physics mode')
    const width = doc.assets[obj.asset].data.length
    if (!width || width % 14 || !Number.isInteger(obj.copies) || obj.copies < 1)
      throw new Error('Expected a composed splat scene')
    const end = cursor + width * obj.copies
    if (motion !== 'none') {
      const cost = motion === 'soft' ? 8 : 1
      const stride = obj.copies * cost > budget || !obj.spread ? end - cursor : width
      for (let i = cursor; i < end; i += stride) {
        if (budget < cost)
          throw new RangeError('Too many physics objects. Disable motion on distant assets.')
        budget -= cost
        // An instanced swarm has the mass of its whole object, even when
        // the physics budget requires treating it as a single proxy.
        const mass = ((obj.mass ?? 1) * stride) / (end - cursor)
        if (!Number.isFinite(mass) || mass <= 0) throw new RangeError('Expected positive splat mass')
        result.push({ index, motion, mass, start: i, end: i + stride, ...boundsOf(data, i, i + stride) })
      }
    }
    cursor = end
  }
  if (cursor !== data.length) throw new RangeError('Expected composed splat data')
  return result
}

// A feather can share the same proxy volume as a flower at rest. Avoid
// ejecting either object at high speed when enabling physics. Once two
// proxies have separated their normal collision response takes over.
function allowInitialOverlaps(world, ground) {
  const bodies = world.bodies.slice(1) // exclude the floor
  const ignored = new Map()
  for (const [i, body] of bodies.entries()) {
    body.updateAABB()
    if (body.mass && body.aabb.lowerBound.y < ground) {
      body.position.y += ground - body.aabb.lowerBound.y
      body.updateAABB()
    }
    for (let j = 0; j < i; j++) {
      const b = bodies[j]
      const overlap = (axis) =>
        Math.min(body.aabb.upperBound[axis], b.aabb.upperBound[axis]) -
        Math.max(body.aabb.lowerBound[axis], b.aabb.lowerBound[axis])
      if (overlap('x') > 1e-5 && overlap('y') > 1e-5 && overlap('z') > 1e-5) {
        if (!ignored.has(body)) ignored.set(body, new Set())
        ignored.get(body).add(b)
      }
    }
  }
  const broadphase = world.broadphase
  const test = broadphase.needBroadphaseCollision.bind(broadphase)
  broadphase.needBroadphaseCollision = (a, b) => {
    if (!test(a, b)) return false
    const pairs = ignored.get(a.id > b.id ? a : b)
    const other = a.id > b.id ? b : a
    if (!pairs?.has(other)) return true
    if (a.aabb.overlaps(b.aabb)) return false
    pairs.delete(other)
    return true
  }
}

/**
 * Compose over an optional animated pose with a reusable output array.
 * frame(elapsedSeconds, posedData), frame.impulse([ix,iy,iz], index, [x,y,z]).
 * Times are relative to Drop. Scene units are metres and masses are kg.
 */
export function createSplatPhysics(
  doc,
  restData,
  { mode = 'rigid', floor, gravity, compliance = 0.0015, colliders = [] } = {},
) {
  if (!(Number.isFinite(compliance) && compliance >= 0)) throw new RangeError('Invalid splat compliance')
  const list = ranges(doc, restData, mode)
  const out = new Float32Array(restData.length)
  const ground =
    floor ??
    Math.min(-1.45, ...list.filter((r) => r.index === 0).map((r) => r.center.y - r.half.y - 0.4))
  if (!Number.isFinite(ground)) throw new RangeError('Invalid floor height')
  let world, actors, elapsed
  function reset() {
    world?.dispose()
    world = new Physics({ gravity })
    world.world.defaultContactMaterial.restitution = 0.39
    world.world.defaultContactMaterial.friction = 0.47
    add(world, new Vector3(0, ground, 0), { shape: 'plane' })
    for (const collider of colliders) world.addSDF(collider)
    actors = list.map((r) =>
      r.motion === 'soft'
        ? soft(world, r, r.mass, compliance)
        : rigid(world, r, r.motion === 'static' ? 0 : r.mass),
    )
    allowInitialOverlaps(world.world, ground)
    elapsed = 0
  }
  reset()
  function frame(seconds, posedData = restData) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('Invalid elapsed time')
    if (posedData.length !== restData.length) throw new RangeError('Splat pose size changed')
    if (seconds < elapsed) reset()
    world.step(seconds - elapsed)
    elapsed = seconds
    out.set(posedData)
    if (world.time > 0) for (const actor of actors) actor.pose(posedData, out)
    return out
  }
  frame.impulse = (vector, index = 0, at) => {
    const vec = (a) => {
      if (a.length !== 3 || !a.every(Number.isFinite)) throw new RangeError('Expected a 3D vector')
      return new Vec3(...a)
    }
    const impulse = vec(vector)
    const point = at && vec(at)
    const instances = list.filter((r) => r.index === index).length
    if (!instances) return
    const share = impulse.scale(1 / instances)
    list.forEach((r, i) => {
      if (r.index === index) actors[i].kick(share, point)
    })
  }
  frame.reset = reset
  frame.dispose = () => world.dispose()
  return frame
}
