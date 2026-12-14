import { Vector3, MathUtils } from 'three'

const TAU = 2 * Math.PI

function wave(kind, angle, driver) {
  const p = MathUtils.euclideanModulo(angle / TAU, 1)
  switch (kind) {
    case 'step':
      return MathUtils.smoothstep(p, 0, 0.3) - MathUtils.smoothstep(p, 0.5, 0.8)
    case 'triangle':
      return 1 - 4 * Math.abs(p - 0.5)
    case 'linear':
      return driver
    case 'cos':
      return Math.cos(angle)
    case 'sin':
      return Math.sin(angle)
    default:
      throw new Error(`Unsupported Lucid waveform: ${kind}`)
  }
}

// Compile only the scalar phase expressions needed by the walking example.
function expression(value, params) {
  if (Number.isFinite(value)) return () => value
  if (value === 'time') return (t) => t
  if (typeof value === 'string' && Number.isFinite(params[value])) return () => params[value]
  if (value?.expr === 'mul' && Array.isArray(value.args)) {
    const terms = value.args.map((v) => expression(v, params))
    return (t) => terms.reduce((n, term) => n * term(t), 1)
  }
  throw new Error(`Unsupported Lucid expression: ${JSON.stringify(value)}`)
}

function phases(doc, params) {
  const targets = new Map()
  for (const [cycle, group] of Object.entries(doc.rig?.phase ?? {})) {
    const driver = expression(group.driver, params)
    for (const [name, def] of Object.entries(group.followers)) {
      const phase = expression(def.phase ?? 0, params)
      const amplitude = expression(def.amplitude ?? 1, params)
      const offset = expression(def.offset ?? 0, params)
      targets.set(`${cycle}_${name}`, (t) => {
        const d = driver(t)
        return offset(t) + amplitude(t) * wave(def.waveform ?? 'sin', d + TAU * phase(t), d)
      })
    }
  }
  return targets
}

/** Local-space XPBD particle rig for Lucid physics.bodies and phys_* transforms. */
export function createLucidRig(doc, mesh, vars = {}) {
  const config = doc.physics
  if (!config?.bodies?.length) throw new Error('Expected Lucid physics.bodies')
  const { dt = 1 / 60, iterations = 4, damping = 0.99, groundY = -2 } = config
  if (!(
    dt >= 1 / 1000 &&
    dt <= 1 &&
    Number.isInteger(iterations) &&
    iterations > 0 &&
    iterations <= 100
  )) {
    throw new RangeError('Invalid Lucid timestep or iterations')
  }
  const params = Object.fromEntries(Object.entries(doc.params ?? {}).map(([k, p]) => [k, p.value]))
  Object.assign(params, vars)
  const followers = phases(doc, params)
  const gravity = new Vector3(...(config.gravity ?? [0, -9.81, 0]))
  const nodes = new Map()
  for (const { name, pos = [0, 0, 0], mass = 1, radius = 0.3 } of config.bodies) {
    if (!name || nodes.has(name)) throw new Error(`Invalid Lucid body: ${name}`)
    if (
      !Number.isFinite(mass) ||
      mass < 0 ||
      !Array.isArray(pos) ||
      pos.length !== 3 ||
      !pos.every(Number.isFinite)
    ) {
      throw new Error(`Invalid Lucid mass or position: ${name}`)
    }
    const p = new Vector3(...pos)
    nodes.set(name, {
      p,
      initial: p.clone(),
      prev: p.clone(),
      v: new Vector3(),
      w: mass === 0 ? 0 : 1 / mass,
      floor: groundY + radius,
      axes: new Set(),
    })
  }
  function lookup(id) {
    if (!nodes.has(id)) throw new Error(`Unknown Lucid body: ${id}`)
    return nodes.get(id)
  }
  const rods = (config.distanceConstraints ?? []).map((c) => {
    const a = lookup(c.bodyA),
      b = lookup(c.bodyB)
    return { a, b, length: c.length ?? a.p.distanceTo(b.p), alpha: (c.compliance ?? 0) / dt ** 2 }
  })
  const pins = (config.positionConstraints ?? []).map((c) => {
    const body = lookup(c.body),
      axis = c.axis ?? 'y'
    if (!['x', 'y', 'z'].includes(axis)) throw new Error(`Invalid rig axis: ${axis}`)
    body.axes.add(axis)
    const fn = c.rigTarget ? followers.get(c.rigTarget) : () => 0
    if (!fn) throw new Error(`Unknown Lucid phase target: ${c.rigTarget}`)
    const base = c['base' + axis.toUpperCase()] ?? body.p[axis]
    return { body, axis, base, fn, alpha: (c.compliance ?? 0.01) / dt ** 2 }
  })

  let clock = 0,
    remainder = 0
  const delta = new Vector3()
  function simulate() {
    clock += dt
    for (const n of nodes.values()) {
      if (!n.w) continue
      n.prev.copy(n.p)
      n.v.addScaledVector(gravity, dt).multiplyScalar(damping)
      n.p.addScaledVector(n.v, dt)
    }
    for (const c of rods) c.lambda = 0
    for (const c of pins) {
      c.lambda = 0
      c.target = c.base + c.fn(clock)
    }
    for (let i = 0; i < iterations; i++) {
      for (const c of rods) {
        const { a, b, alpha } = c
        delta.subVectors(b.p, a.p)
        const d = delta.length()
        if (!d || !(a.w + b.w)) continue
        const change = (c.length - d - alpha * c.lambda) / (a.w + b.w + alpha)
        c.lambda += change
        a.p.addScaledVector(delta, (-a.w * change) / d)
        b.p.addScaledVector(delta, (b.w * change) / d)
      }
      for (const c of pins) {
        const { body, axis, alpha } = c
        if (!body.w) continue
        const change = (c.target - body.p[axis] - alpha * c.lambda) / (body.w + alpha)
        c.lambda += change
        body.p[axis] += body.w * change
      }
      for (const n of nodes.values()) {
        if (!n.w) continue
        // A foot with a vertical rig target needs lateral support against gravity.
        if (n.axes.has('y')) {
          if (!n.axes.has('x')) n.p.x = n.initial.x
          if (!n.axes.has('z')) n.p.z = n.initial.z
        }
        n.p.y = Math.max(n.floor, n.p.y)
      }
    }
    for (const n of nodes.values()) n.v.subVectors(n.p, n.prev).divideScalar(dt)
  }

  const updates = Object.create(null)
  for (const [name, n] of nodes) updates['phys_' + name] = { position: n.p.toArray() }
  return {
    params,
    step(seconds) {
      if (!(seconds >= 0 && Number.isFinite(seconds))) throw new RangeError('Invalid elapsed seconds')
      remainder = Math.min(0.25 + dt, remainder + seconds)
      if (remainder < dt - 1e-12) return
      while (remainder >= dt - 1e-12) {
        simulate()
        remainder -= dt
      }
      for (const [name, n] of nodes) n.p.toArray(updates['phys_' + name].position)
      mesh.setNodes(updates)
    },
  }
}
