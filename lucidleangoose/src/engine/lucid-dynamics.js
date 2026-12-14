// A Lucid body is a position and a collision radius in scene units. Rotations
// and articulated geometry remain in the field. The solver only moves centres.
const scalar = (x, min = -Infinity, max = Infinity) => {
  if (!Number.isFinite(x) || x < min || x > max) throw Error('Invalid Lucid physics value')
  return x
}
function vector(v) {
  if (!Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite))
    throw Error('Expected a Lucid physics vector')
  return v
}
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])

// Early scenes put physical properties directly on shapes and subscribe a
// named position parameter to the body. Keep these aliases on the same arrays
// as the newer phys_NAME variables so both forms can be mixed.
function legacyBodies(root, params) {
  const out = []
  function resolve(x) {
    if (Array.isArray(x)) return x.map(resolve)
    if (x?.var) return params[x.var]
    return x
  }
  function visit(n, depth) {
    if (!n || typeof n !== 'object') return
    if (depth > 128) throw Error('Lucid physics tree too deep')
    if (n.physics) {
      out.push({
        name: n.id || 'body_' + out.length,
        pos: resolve(n.transform?.translate),
        radius: resolve(n.params?.r) ?? 0.5,
        radiusVar: n.params?.r?.var,
        mass: n.physics.type === 'static' ? 0 : n.physics.mass,
        restitution: n.physics.restitution,
      })
    }
    if (n.child) visit(n.child, depth + 1)
    for (const c of n.children ?? []) visit(c, depth + 1)
  }
  visit(root, 0)
  return out
}

export function lucidDynamics(doc, params) {
  const cfg = doc.physics
  const dt = scalar(cfg.dt ?? 1 / 60, 0.001, 1)
  const iterations = scalar(cfg.iterations ?? 4, 1, 100)
  if (!Number.isInteger(iterations)) throw Error('Expected whole Lucid iteration count')
  const damping = scalar(cfg.damping ?? 0.99, 0, 1)
  const gravity = vector(cfg.gravity ?? [0, -9.8, 0])
  const bounds = cfg.bounds ?? {}
  const low = [bounds.minX ?? -Infinity, scalar(cfg.groundY ?? -2), bounds.minZ ?? -Infinity]
  const high = [bounds.maxX ?? Infinity, Infinity, bounds.maxZ ?? Infinity]
  for (const axis of [0, 2]) {
    if (low[axis] !== -Infinity) scalar(low[axis])
    if (high[axis] !== Infinity) scalar(high[axis], low[axis])
  }
  const byName = new Map()
  const aliases = new Map()
  const specs = cfg.bodies ?? legacyBodies(doc.root, params)
  if (!Array.isArray(specs) || specs.length > 128) throw Error('Invalid Lucid body count')
  const bodies = specs.map((spec, i) => {
    const name = spec.name ?? 'body_' + i
    if (typeof name !== 'string' || byName.has(name))
      throw Error('Invalid or duplicate Lucid body ' + name)
    const mass = scalar(spec.mass ?? 1, 0)
    const point = vector(spec.pos ?? [0, 0, 0]).slice()
    const b = {
      point,
      correction: [0, 0, 0],
      velocity: vector(spec.velocity ?? [0, 0, 0]).slice(),
      name,
      w: mass === 0 ? 0 : scalar(1 / mass),
      radius: scalar(spec.radius ?? 0.3, 0),
      radiusVar: spec.radiusVar,
      bounce: scalar(spec.restitution ?? 0.7, 0, 1),
    }
    byName.set(name, b)
    return b
  })
  // Centre the scene restitution knob on the authored per-ball values.
  // Mapping both on creation and on edits keeps a saved scene reproducible.
  const bounce = bodies.map((b) => b.bounce)
  const mean = bounce.reduce((a, b) => a + b, 0) / Math.max(1, bodies.length)
  function setBounce(value) {
    scalar(value, 0, 1)
    for (const [i, b] of bodies.entries()) {
      const original = bounce[i]
      if (value < mean) b.bounce = (original * value) / mean
      else if (value > mean) b.bounce = original + ((1 - original) * (value - mean)) / (1 - mean)
      else b.bounce = original
    }
  }
  if (params.restitution !== undefined) setBounce(params.restitution)

  function get(id) {
    if (!byName.has(id)) throw Error('Unknown Lucid physics body ' + id)
    return byName.get(id)
  }
  for (const [key, def] of Object.entries(doc.params ?? {})) {
    if (def?.physics?.property !== 'position') continue
    const b = get(def.physics.body)
    aliases.set(key, b)
    b.point.splice(0, 3, ...vector(params[key]))
  }
  const alpha = (c) => scalar(c, 0) / (dt * dt)
  const rods = (cfg.distanceConstraints ?? []).map((c) => {
    const a = get(c.bodyA),
      b = get(c.bodyB)
    return {
      a,
      b,
      length: scalar(c.length ?? distance(a.point, b.point), 0),
      alpha: alpha(c.compliance ?? 0),
    }
  })
  const targets = (cfg.positionConstraints ?? []).map((c) => {
    const body = get(c.body)
    const axis = ['x', 'y', 'z'].indexOf(c.axis ?? 'y')
    if (axis < 0) throw Error('Invalid Lucid target axis')
    const base = scalar([c.baseX, c.baseY, c.baseZ][axis] ?? body.point[axis])
    return { body, axis, base, driver: c.rigTarget, alpha: alpha(c.compliance ?? 0.01) }
  })
  if (rods.length + targets.length > 1024) throw Error('Too many Lucid constraints')

  // A shared linear channel commands a common offset. Limit the drive at
  // the first wall instead of forcing all feet to collapse onto that wall.
  const travel = new Map()
  for (const c of targets) {
    if (!c.driver || c.axis === 1) continue
    const key = c.driver + ':' + c.axis
    let range = travel.get(key)
    if (!range) travel.set(key, (range = { min: -Infinity, max: Infinity }))
    range.min = Math.max(range.min, low[c.axis] + c.body.radius - c.base)
    range.max = Math.min(range.max, high[c.axis] - c.body.radius - c.base)
    c.range = range
  }
  // The source has lift targets instead of foot friction. Preserve the
  // stance along free horizontal axes to keep the feet from splaying.
  const walkers = bodies.filter((b) => targets.some((c) => c.body === b && c.axis === 1 && c.driver))
  for (const b of walkers) {
    b.pin = [0, 2].filter((k) => !targets.some((c) => c.body === b && c.axis === k))
    b.origin = b.point.slice()
  }
  function contact(a, b) {
    const sum = a.w + b.w
    if (!sum) return
    const d = distance(a.point, b.point)
    const overlap = a.radius + b.radius - d
    if (overlap <= 0) return
    // A deterministic normal also separates a pair starting at the same centre.
    let approaching = 0
    for (let k = 0; k < 3; k++) {
      const n = d ? (b.point[k] - a.point[k]) / d : +(k === 0)
      approaching += n * (a.velocity[k] - b.velocity[k])
    }
    const impulse = (Math.max(0, approaching) * (1 + Math.min(a.bounce, b.bounce))) / sum
    for (let k = 0; k < 3; k++) {
      const n = d ? (b.point[k] - a.point[k]) / d : +(k === 0)
      a.point[k] -= n * overlap * (a.w / sum)
      b.point[k] += n * overlap * (b.w / sum)
      a.velocity[k] -= n * impulse * a.w
      b.velocity[k] += n * impulse * b.w
    }
  }

  function advance(values) {
    const g = Array.isArray(params.gravity) ? params.gravity : gravity
    for (const b of bodies)
      if (b.w) {
        for (let k = 0; k < 3; k++) {
          b.correction[k] = 0
          b.velocity[k] += g[k] * dt
          b.point[k] += b.velocity[k] * dt
          b.velocity[k] *= damping
        }
      }
    for (const c of targets) {
      c.lambda = 0
      let offset = c.driver ? scalar(values[c.driver]) : 0
      if (c.range) offset = Math.min(c.range.max, Math.max(c.range.min, offset))
      c.target = c.base + offset
    }
    for (const c of rods) c.lambda = 0
    for (let i = 0; i < iterations; i++) {
      // Apply each position target along its own axis. In Obstacle Walk the
      // same foot has independent vertical lift and forward motion.
      for (const c of targets) {
        const { body: b, axis, target, alpha } = c
        if (!b.w) continue
        const delta = (target - b.point[axis] - alpha * c.lambda) / (b.w + alpha)
        c.lambda += delta
        b.correction[axis] += delta * b.w
        b.point[axis] += delta * b.w
      }
      for (const c of rods) {
        const { a, b, length, alpha } = c
        const d = distance(a.point, b.point)
        if (d < 1e-6 || !(a.w + b.w)) continue
        const change = (d - length - alpha * c.lambda) / (a.w + b.w + alpha)
        c.lambda += change
        const amount = change / d
        for (let k = 0; k < 3; k++) {
          const delta = (b.point[k] - a.point[k]) * amount
          a.correction[k] += a.w * delta
          b.correction[k] -= b.w * delta
          a.point[k] += a.w * delta
          b.point[k] -= b.w * delta
        }
      }
      for (const b of walkers) {
        for (const k of b.pin) {
          b.point[k] = b.origin[k]
          b.velocity[k] = 0
          b.correction[k] = 0
        }
      }
      for (const b of bodies)
        if (b.w) {
          for (let k = 0; k < 3; k++) {
            const min = low[k] + b.radius,
              max = high[k] - b.radius
            if (b.point[k] < min) {
              b.point[k] = min
              if (b.velocity[k] < 0) b.velocity[k] *= -b.bounce
              if (k === 1 && Math.abs(b.velocity[k]) < 0.1) b.velocity[k] = 0
            } else if (b.point[k] > max) {
              b.point[k] = max
              if (b.velocity[k] > 0) b.velocity[k] *= -b.bounce
            }
          }
        }
      for (let j = 0; j < bodies.length; j++)
        for (let k = j + 1; k < bodies.length; k++) contact(bodies[j], bodies[k])
    }
    // Reconstruct the velocity contribution from XPBD projections only.
    // Contacts already apply impulses, so their separation must be excluded.
    for (const b of bodies) for (let k = 0; k < 3; k++) b.velocity[k] += b.correction[k] / dt
  }
  function edit(name, value) {
    const b = aliases.get(name)
    if (b) {
      b.point.splice(0, 3, ...vector(value))
      b.velocity.fill(0)
    }
    for (const body of bodies) {
      if (body.radiusVar === name) body.radius = scalar(value, 0)
    }
    if (name === 'restitution') setBounce(value)
  }
  function publish(values) {
    for (const b of bodies) values['phys_' + b.name] = b.point
    for (const [name, b] of aliases) values[name] = b.point
  }
  function impulse(name, v) {
    const b = get(name)
    vector(v)
    for (let i = 0; i < 3; i++) b.velocity[i] += v[i] * b.w
  }
  return { dt, advance, publish, edit, impulse }
}
