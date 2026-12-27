// Diagnostic for one 1/240 s step of an anatomical body, SI. Work is positive
// into the person. Use poses, path tension and contact impulses independently
// of the matrix factorisation. An unexplained zero-work impulse is a fault too.
import { FREE, HINGES } from './model.js'
import { pathState } from './paths.js'

const zeros = () => new Float64Array(FREE)
const product = (x, y) => x.reduce((sum, v, i) => sum + v*y[i], 0)
const momentum = (M, v) => M.map((_, i) => v.reduce((sum, x, j) =>
  sum + x*M[Math.max(i, j)][Math.min(i, j)], 0))
const kinetic = (M, v) => 0.5 * product(v, momentum(M, v))
const coordinates = s => [...s.x, ...s.quat, ...s.q, ...s.qd]

export function beginWork(s) {
  if (s.audit.last && coordinates(s).some((v, i) => v !== s.audit.last[i])) {
    throw Error('Position or velocity changed outside a physics step')
  }
  return { kin: s.kin, velocity: s.qd.slice(), muscle: zeros(), passive: zeros(), push: zeros(),
    self: zeros(), surface: zeros(), other: zeros(), resistance: [] }
}

export function accountContacts(people, contacts) {
  for (const c of contacts) c.rows.forEach((r, k) => {
    for (const [s, jacobian] of r.audit ?? []) {
      const target = r.sides.length > 1 ? s.work.other : c.b < 32 * people.length ? s.work.self : s.work.surface
      for (let i = 0; i < FREE; i++) target[i] += jacobian[i] * c.lam[k]
    }
  })
}

// Call after solving velocities, before moving the links. The pre-step
// Jacobian gives virtual shortening. Evaluate every path independently.
export function auditVelocity(s, dt) {
  const w = s.work, n = s.network
  const dv = s.qd.map((v, i) => v - w.velocity[i])
  const mid = s.qd.map((v, i) => (v + w.velocity[i])/2)
  const ledger = { muscle: 0, absorbed: 0, supplied: 0 }
  n.paths.forEach((path, index) => {
    const force = n.force[index]
    if (!Number.isFinite(force) || force < 0) throw RangeError('Invalid tension')
    const { arms } = pathState(path, s)
    let work = 0
    for (let j = 0; j < HINGES; j++) {
      const impulse = dt * arms[j] * force
      w.muscle[6+j] += impulse
      work += impulse * mid[6+j]
    }
    ledger.muscle += work
    ledger.supplied += Math.max(0, work)
    ledger.absorbed += Math.max(0, -work)
  })
  // Backward-Euler damping includes the velocity change in this step.
  for (const [index, g, coeff] of w.resistance) {
    const v = g.reduce((a, x, i) => a + x * dv[index+i], 0)
    g.forEach((x, i) => { w.passive[index+i] -= dt * coeff * v * x })
  }
  const external = ['push', 'passive', 'surface', 'self', 'other']
  for (const key of external) ledger[key] = product(mid, w[key])
  const err = momentum(w.kin.M, dv).map((x, i) => x + dt*w.kin.bias[i] - w.muscle[i]
    - external.reduce((total, key) => total + w[key][i], 0))
  ledger.unexplained = product(mid, err)
  ledger.maxImpulseError = Math.max(...err.map(Math.abs))
  if (!(ledger.maxImpulseError < 1e-7)) throw Error('Unaccounted impulse ' + ledger.maxImpulseError)
  ledger.start = kinetic(w.kin.M, w.velocity)
  ledger.bias = -dt * product(mid, w.kin.bias)
  ledger.frozen = kinetic(w.kin.M, s.qd)
  w.ledger = ledger
}

export function endWork(s, gravity) {
  const { kin, ledger: l } = s.work
  l.end = kinetic(s.kin.M, s.qd)
  l.gravity = gravity * kin.comp[0].m * (kin.com[1] - s.kin.com[1])
  // Frozen mass and first-order position stepping leave a measurable defect.
  // Keep it visible even when the impulse residual is at floating point noise.
  l.integration = l.end - l.frozen + l.bias - l.gravity
  l.closure = l.end - l.start - (l.muscle + l.gravity + l.passive + l.push
    + l.self + l.surface + l.other + l.integration + l.unexplained)
  if (!(Math.abs(l.closure) < 1e-7)) throw Error('Work ledger failed to close')
  s.audit.last = coordinates(s)
  s.audit.step = l
  s.work = null
}
