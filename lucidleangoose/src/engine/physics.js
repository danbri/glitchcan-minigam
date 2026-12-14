import * as C from 'cannon-es'
import { Quaternion, Vector3 } from 'three'

function positive(n, name) {
  if (!(n > 0 && Number.isFinite(n))) throw new RangeError(`${name} must be positive`)
  return n
}

function vector(v = [0, 0, 0]) {
  if (v?.length !== 3 || !v.every(Number.isFinite)) throw new TypeError('Expected [x,y,z]')
  return new C.Vec3(...v)
}

function axis(v) {
  const a = vector(v)
  positive(a.normalize(), 'hinge axis length')
  return a
}

function shapeOf(spec) {
  switch (spec.shape) {
    case 'sphere':
      return new C.Sphere(positive(spec.radius, 'radius'))
    case 'box': {
      const v = vector(spec.halfExtents)
      positive(Math.min(v.x, v.y, v.z), 'box half extents')
      return new C.Box(v)
    }
    case 'cylinder': {
      const r = positive(spec.radius, 'radius')
      return new C.Cylinder(r, r, positive(spec.height, 'height'), 16)
    }
    case 'plane':
      return new C.Plane()
    default:
      throw new Error(`Unknown physics shape: ${spec.shape}`)
  }
}

/** Fixed-step SI world. Body dimensions and velocities are always in world space. */
export class Physics {
  constructor({ gravity = [0, -9.81, 0], dt = 1 / 120, maxSteps = 30 } = {}) {
    this.dt = positive(dt, 'dt')
    this.maxSteps = positive(Math.floor(maxSteps), 'maxSteps')
    this.world = new C.World({ gravity: vector(gravity) })
    this.world.broadphase = new C.SAPBroadphase(this.world)
    this.bodies = new Map()
    this.bindings = new Map()
    this.fields = new Set()
    this.callbacks = new Set()
    this.parentRotation = new Quaternion()
    this.accumulator = 0
    this.time = 0
  }

  add(object, spec) {
    const { id = object.uuid, mass = 0, velocity, linearDamping, angularDamping, fixedRotation } = spec
    if (this.bodies.has(id)) throw new Error(`Duplicate body id: ${id}`)
    if (mass < 0 || !Number.isFinite(mass)) throw new RangeError('Invalid mass')
    const pos = object.getWorldPosition(new Vector3())
    const rot = object.getWorldQuaternion(new Quaternion())
    const body = new C.Body({
      mass,
      velocity: vector(velocity),
      linearDamping,
      angularDamping,
      fixedRotation,
      position: new C.Vec3().copy(pos),
      quaternion: new C.Quaternion().copy(rot),
    })
    const offset = new C.Quaternion()
    if (spec.shape === 'plane') offset.setFromEuler(-Math.PI / 2, 0, 0)
    body.addShape(shapeOf(spec), undefined, offset)
    this.world.addBody(body)
    this.bodies.set(id, body)
    this.bindings.set(body, object)
    return body
  }

  link({
    a,
    b,
    type,
    distance,
    pivotA,
    pivotB,
    axisA,
    axisB,
    maxForce = 1e6,
    collideConnected = false,
  }) {
    const A = this.bodies.get(a),
      B = this.bodies.get(b)
    if (!A || !B || A === B) throw new Error(`Invalid constraint endpoints: ${a}, ${b}`)
    let joint
    switch (type) {
      case 'distance':
        joint = new C.DistanceConstraint(A, B, distance ?? A.position.distanceTo(B.position), maxForce)
        break
      case 'point':
        joint = new C.PointToPointConstraint(A, vector(pivotA), B, vector(pivotB), maxForce)
        break
      case 'lock':
        joint = new C.LockConstraint(A, B, { maxForce })
        break
      case 'hinge':
        joint = new C.HingeConstraint(A, B, {
          pivotA: vector(pivotA),
          pivotB: vector(pivotB),
          axisA: axis(axisA),
          axisB: axis(axisB),
          maxForce,
        })
        break
      default:
        throw new Error(`Unknown constraint: ${type}`)
    }
    joint.collideConnected = collideConnected
    this.world.addConstraint(joint)
    return joint
  }

  remove(id) {
    const body = this.bodies.get(id)
    if (!body) return
    for (const c of [...this.world.constraints]) {
      if (c.bodyA === body || c.bodyB === body) this.world.removeConstraint(c)
    }
    this.world.removeBody(body)
    this.bindings.delete(body)
    this.bodies.delete(id)
  }

  /** Register a world-space distance sampler as a one-way, static collision field. */
  addSDF(field, { restitution = 0.15, friction = 0.3, epsilon = 0.001 } = {}) {
    if (typeof field.distanceAt !== 'function') throw new TypeError('Expected distanceAt(point)')
    const collider = { field, restitution, friction, epsilon: positive(epsilon, 'epsilon') }
    this.fields.add(collider)
    return () => this.fields.delete(collider)
  }

  beforeStep(fn) {
    this.callbacks.add(fn)
    return () => this.callbacks.delete(fn)
  }

  step(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('Invalid elapsed seconds')
    this.accumulator = Math.min(this.accumulator + seconds, this.dt * this.maxSteps)
    let count = 0
    while (this.accumulator >= this.dt - 1e-12 && count < this.maxSteps) {
      for (const fn of this.callbacks) fn(this.dt, this.time)
      this.world.step(this.dt)
      for (const collider of this.fields) {
        for (const body of this.bindings.keys()) {
          if (body.mass && body.shapes[0] instanceof C.Sphere) resolveSphere(body, collider)
        }
      }
      this.time += this.dt
      this.accumulator = Math.max(0, this.accumulator - this.dt)
      count++
    }

    for (const [body, object] of this.bindings) {
      object.position.copy(body.position)
      object.quaternion.copy(body.quaternion)
      if (object.parent) {
        object.parent.worldToLocal(object.position)
        object.quaternion.premultiply(object.parent.getWorldQuaternion(this.parentRotation).invert())
      }
    }
    return count
  }

  dispose() {
    for (const id of this.bodies.keys()) this.remove(id)
    this.fields.clear()
    this.callbacks.clear()
  }
}

const sample = new Vector3(),
  normal = new Vector3(),
  tangent = new Vector3()

function resolveSphere(body, { field, restitution, friction, epsilon }) {
  sample.copy(body.position)
  const penetration = body.shapes[0].radius - field.distanceAt(sample)
  if (!(penetration > 0)) return

  // Use central differences so CSG, rotated and animated distance samplers all work.
  for (const axis of ['x', 'y', 'z']) {
    sample[axis] = body.position[axis] + epsilon
    const plus = field.distanceAt(sample)
    sample[axis] = body.position[axis] - epsilon
    normal[axis] = plus - field.distanceAt(sample)
    sample[axis] = body.position[axis]
  }
  if (normal.lengthSq() < 1e-20) normal.set(0, 1, 0)
  normal.normalize()
  sample.addScaledVector(normal, penetration)
  body.position.copy(sample)
  body.aabbNeedsUpdate = true
  const vn = normal.dot(body.velocity)
  if (vn < 0) {
    tangent.copy(body.velocity).addScaledVector(normal, -vn)
    const speed = tangent.length()
    if (speed) tangent.multiplyScalar(Math.max(0, 1 + (friction * (1 + restitution) * vn) / speed))
    tangent.addScaledVector(normal, -vn * restitution)
    body.velocity.copy(tangent)
  }
}
