import { lucidDynamics } from './lucid-dynamics.js'

const tau = 2 * Math.PI
const fract = (x) => x - Math.floor(x)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(x, hi))
const step = (a, x) => +(x >= a)
function smoothstep(a, b, x) {
  if (a === b) return step(a, x)
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const hash = (x) => fract(Math.sin(x) * 43758.5453123)
function noise(x, y = 0, z = 0) {
  const cell = Math.floor(x) + 57 * Math.floor(y) + 113 * Math.floor(z)
  const [u, v, w] = [x, y, z].map((a) => smoothstep(0, 1, fract(a)))
  const row = (i) => mix(hash(i), hash(i + 1), u)
  const slice = (i) => mix(row(i), row(i + 57), v)
  return mix(slice(cell), slice(cell + 113), w)
}
function octave(turbulence, x, y = 0, z = 0, count = 4) {
  let sum = 0
  for (let i = 0; i < clamp(Math.floor(count), 0, 6); i++) {
    const scale = 2 ** i
    const n = noise(x * scale, y * scale, z * scale)
    sum += ((turbulence ? Math.abs(n * 2 - 1) : n) * 0.5) / scale
  }
  return sum
}
const math = {
  add: (...xs) => xs.reduce((a, b) => a + b, 0),
  sub: (x, y = 0) => x - y,
  mul: (...xs) => xs.reduce((a, b) => a * b, 1),
  div: (x, y) => (y === 0 ? 0 : x / y),
  mod: (x, y) => (y === 0 ? 0 : x - y * Math.floor(x / y)),
  neg: (x) => -x,
  atan: (x, y) => (y === undefined ? Math.atan(x) : Math.atan2(x, y)),
  sqrt: (x) => Math.sqrt(Math.max(0, x)),
  step,
  smoothstep,
  fract,
  mix,
  lerp: mix,
  hash,
  noise,
  clamp,
  fbm: (...args) => octave(false, ...args),
  turbulence: (...args) => octave(true, ...args),
}
for (const name of [
  'min',
  'max',
  'abs',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'log',
  'exp',
  'pow',
  'floor',
  'ceil',
  'round',
])
  math[name] = Math[name]

function finite(value, label) {
  if (!Number.isFinite(value)) throw Error('Invalid Lucid scalar ' + label)
  return value
}
function copy(value, name) {
  if (Array.isArray(value) && value.length === 3) return value.map((x) => finite(x, name))
  return finite(value, name)
}

// Compile scalar driver expressions once. Lucid uses both raw variable names
// and JSON var nodes. Follow derived references in dependency order.
function expression(e, values, dependency, depth = 0) {
  if (depth > 64) throw Error('Lucid expression too deep')
  if (typeof e === 'number') return () => e
  const name = typeof e === 'string' ? e : (e?.var ?? (e?.type === 'var' ? e.name : null))
  if (name) {
    dependency?.(name)
    return () => finite(values[name], name)
  }
  if (e && typeof e.expr === 'object') return expression(e.expr, values, dependency, depth + 1)
  if (e?.value !== undefined) return expression(e.value, values, dependency, depth + 1)
  const op = e?.expr ?? e?.op
  if (!Object.hasOwn(math, op) || !Array.isArray(e.args) || e.args.length > 128)
    throw Error('Invalid Lucid rig operator ' + op)
  const args = e.args.map((a) => expression(a, values, dependency, depth + 1))
  return () => finite(math[op](...args.map((f) => f())), op)
}
function wave(kind, angle, driver) {
  const phase = fract(angle / tau)
  switch (kind) {
    case 'step':
      return smoothstep(0, 0.3, phase) - smoothstep(0.5, 0.8, phase)
    case 'linear':
      return driver
    case 'triangle':
      return 1 - 4 * Math.abs(phase - 0.5)
    case 'cos':
      return Math.cos(angle)
    case 'sin':
      return Math.sin(angle)
    default:
      throw Error('Unsupported Lucid waveform ' + kind)
  }
}

// A compact declarative coupling found in the arm tutorial. Only recognize
// its threshold/linear-limit pattern. Never execute a scene's rule as JS.
function coupling(spec) {
  const rule = /^when (\w+) > ([\d.]+), (\w+)\.max = ([\d.]+) - \((\w+) - ([\d.]+)\) \* ([\d.]+)$/.exec(
    spec.rule,
  )
  if (!rule || rule[1] !== spec.driver || rule[5] !== spec.driver || rule[3] !== spec.follower) return
  const [threshold, limit, start, slope] = [rule[2], rule[4], rule[6], rule[7]].map((x) =>
    finite(Number(x), 'coupling'),
  )
  return (values) => {
    const x = finite(values[spec.driver], spec.driver)
    if (x > threshold)
      values[spec.follower] = Math.min(values[spec.follower], limit - (x - start) * slope)
  }
}

function compileRig(rig, values, violations) {
  const ops = [],
    checks = []
  const visiting = new Set(),
    done = new Set()
  function derive(name) {
    if (done.has(name) || !Object.hasOwn(rig.derived ?? {}, name)) return
    if (visiting.has(name) || visiting.size >= 128)
      throw Error('Cyclic or too deep Lucid derivation ' + name)
    visiting.add(name)
    const fn = expression(rig.derived[name], values, derive)
    visiting.delete(name)
    done.add(name)
    ops.push(() => {
      values[name] = fn()
    })
  }
  for (const [key, spec] of Object.entries({ ...rig.bounds, ...rig.constraints })) {
    if (spec.type === 'coupled') {
      const fn = coupling(spec)
      if (fn) ops.push(() => fn(values))
    } else {
      checks.push(() => {
        const x = values[key]
        if (x < spec.min || x > spec.max)
          violations.push({
            param: key,
            value: x,
            severity: spec.severity ?? 'warning',
            reason: spec.reason,
          })
      })
    }
  }
  for (const name of Object.keys(rig.derived ?? {})) derive(name)
  for (const [group, cycle] of Object.entries({ ...rig.animation, ...rig.phase })) {
    const driver = expression(cycle.driver, values)
    const followers = Object.entries(cycle.followers ?? cycle.coupling ?? {}).map(([key, spec]) => {
      const phase = expression(spec.phase ?? 0, values)
      const amplitude = expression(spec.amplitude ?? 1, values)
      const offset = expression(spec.offset ?? 0, values)
      return (d) => {
        values[group + '_' + key] = finite(
          offset() + amplitude() * wave(spec.waveform ?? 'sin', d + tau * phase(), d),
          key,
        )
      }
    })
    ops.push(() => {
      const d = driver()
      for (const fn of followers) fn(d)
    })
  }
  for (const [key, chain] of Object.entries(rig.chains ?? {})) {
    const { maxBend = Infinity, taper = 1 } = chain.constraints ?? {}
    const seed = chain.bend === undefined ? null : expression(chain.bend, values)
    for (const [i] of (chain.joints ?? []).entries()) {
      const name = key + '_joint' + i
      ops.push(() => {
        const value = finite((seed ? seed() : (values[name] ?? 0)) * taper ** i, name)
        values[name] = clamp(value, -maxBend, maxBend)
        if (value !== values[name]) violations.push({ param: name, value, severity: 'clamped' })
      })
    }
  }
  for (const [key, qty] of Object.entries(rig.conserved ?? {})) {
    const keys = qty.params ?? [],
      target = qty.target ?? 1
    if (keys.length < 2) continue
    ops.push(() => {
      const adjust = keys.includes(qty.adjust) ? qty.adjust : null
      const product = keys.reduce((a, k) => (k === adjust ? a : a * finite(values[k], k)), 1)
      if (adjust && product !== 0) values[adjust] = finite(target / product, key)
      else if (qty.warn && Math.abs(product - target) > (qty.tolerance ?? 0) * (Math.abs(target) || 1))
        violations.push({ param: key, value: product, severity: 'warning' })
    })
  }
  return () => {
    violations.length = 0
    for (const op of ops) op()
    for (const check of checks) check()
  }
}

// Follow only channels reachable from the geometry. A scene can declare
// a running phase rig without ever using its followers in a transform.
function animatedField(doc) {
  const rig = doc.rig ?? {}
  const channels = new Map(Object.entries(rig.derived ?? {}))
  for (const [group, cycle] of Object.entries({ ...rig.animation, ...rig.phase })) {
    for (const [name, def] of Object.entries(cycle.followers ?? cycle.coupling ?? {})) {
      channels.set(group + '_' + name, [cycle.driver, def.phase, def.amplitude, def.offset])
    }
  }
  for (const [chain, def] of Object.entries(rig.chains ?? {})) {
    if (def.bend === undefined) continue
    for (const [i] of (def.joints ?? []).entries()) channels.set(chain + '_joint' + i, def.bend)
  }
  const seen = new Set()
  function varying(x, depth = 0) {
    if (depth > 256) throw Error('Lucid tree too deep')
    if (typeof x === 'string') {
      if (x === 'time') return true
      return channels.has(x) && varying(channels.get(x), depth + 1)
    }
    if (!x || typeof x !== 'object' || seen.has(x)) return false
    seen.add(x)
    if (x.animate === true || x.type === 'customExpr') return true
    if (x.type === 'ref' && Object.hasOwn(doc.defs ?? {}, x.id) && varying(doc.defs[x.id], depth + 1))
      return true
    return Object.values(x).some((v) => varying(v, depth + 1))
  }
  return varying(doc.root)
}

/** Parameters are editable input values. The stable values dictionary also
 * includes the current pose, derived quantities and the simulation clock. */
export function createLucidState(doc, overrides = {}) {
  const values = Object.create(null),
    params = Object.create(null),
    violations = []
  const defaults = Object.create(null)
  for (const [name, def] of Object.entries(doc.params ?? {})) {
    if (def?.value !== undefined) defaults[name] = copy(def.value, name)
  }
  function validate(name, value) {
    if (!Object.hasOwn(defaults, name) || Array.isArray(defaults[name]) !== Array.isArray(value))
      throw Error('Invalid Lucid parameter ' + name)
    return copy(value, name)
  }
  for (const [name, x] of Object.entries(overrides)) defaults[name] = validate(name, x)
  const run = compileRig(doc.rig ?? {}, values, violations)
  const animated = !!doc.physics?.enabled || animatedField(doc)
  let physics, time, elapsed
  function pose(t) {
    Object.assign(values, params)
    values.time = t
    physics?.publish(values)
    run()
  }
  function reset() {
    time = elapsed = 0
    for (const [k, v] of Object.entries(defaults)) params[k] = copy(v, k)
    physics = doc.physics?.enabled ? lucidDynamics(doc, params) : null
    pose(0)
    return values
  }
  function set(name, x) {
    const v = validate(name, x)
    physics?.edit(name, v)
    params[name] = v
    pose(time)
    return values
  }
  function step(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw Error('Invalid Lucid timestep')
    time += dt
    if (physics) {
      const h = physics.dt
      elapsed += Math.min(256 * h, dt)
      // Sample the same phase at each simulation step at every display rate.
      while (elapsed + 1e-10 >= h) {
        elapsed -= h
        pose(time - elapsed)
        physics.advance(values)
      }
    }
    pose(time)
    return values
  }
  function impulse(name, v) {
    if (!physics) throw Error('No Lucid physics scene')
    physics.impulse(name, v)
  }
  reset()
  return { params, values, violations, step, set, reset, impulse, animated }
}

export const scalarOps = Object.freeze(math)
