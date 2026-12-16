// A translational grip. A small body hangs from an attachment at a fixed
// offset above its centre. No orientation, spin or hand geometry is assumed.
// Force is the reaction ON the character. Positions are in the actor frame.
export function createPointGrip({ mass, target, height = 0.16, radius = 0.08,
  capture = 0.025, release = 0.075, maxForce = 500, stiffness = 18000, dampingRatio = 0.85, method = 'bounded' }) {
  if (!(Number.isFinite(mass) && mass > 0 && stiffness > 0 && maxForce > 0 && release > capture && capture > 0)) {
    throw new RangeError('Check grip mass, stiffness, force and distances')
  }
  const position = [target[0], target[1] - height, target[2]]
  const velocity = [0, 0, 0]
  const grip = { mass, position, velocity, height, radius, state: 'ready', gap: 0,
    forceN: 0, limited: false, floorImpulse: 0, close, open, step }
  function gap(p) {
    return Math.hypot(position[0] - p[0], position[1] + height - p[1], position[2] - p[2])
  }
  function close(p) {
    if (grip.state !== 'ready') return
    grip.gap = gap(p)
    grip.state = grip.gap <= capture ? 'held' : 'missed'
  }
  function open() {
    if (grip.state === 'held') grip.state = 'released'
  }
  function step(load, h) {
    const { position: pad, velocity: v, force } = load
    force[0] = force[1] = force[2] = 0
    grip.forceN = grip.floorImpulse = 0
    grip.limited = false
    grip.gap = gap(pad)
    if (grip.state === 'ready' || grip.state === 'landed') return
    if (grip.state === 'held' && grip.gap > release) grip.state = 'slipped'
    if (grip.state === 'held') {
      // The wrist also moves. Damping for a fixed hand can reverse the
      // relative velocity every substep when the parcel is heavy.
      const inverse = 1 / mass + load.inverseMassBound()
      const nominal = 2 * dampingRatio * Math.sqrt(stiffness * mass)
      const damping = method === 'fixed' ? nominal : method === 'reduced'
        ? 2 * dampingRatio * Math.sqrt(stiffness / inverse)
        : Math.min(nominal, 0.9 / (h * inverse))
      for (let k = 0; k < 3; k++) {
        const d = position[k] - pad[k] + (k === 1 ? height : 0)
        force[k] = stiffness * d + damping * (velocity[k] - v[k])
      }
      const f = Math.hypot(force[0], force[1], force[2])
      if (f > maxForce) {
        for (let k = 0; k < 3; k++) force[k] *= maxForce / f
        grip.limited = true
      }
      grip.forceN = Math.min(maxForce, f)
    }
    // Symplectic Euler at contact frequency. Opening changes only the
    // force law, so the parcel leaves with its own position and velocity.
    for (let k = 0; k < 3; k++) {
      velocity[k] -= (force[k] / mass + (k === 1 ? 9.81 : 0)) * h
      position[k] += velocity[k] * h
    }
    if (position[1] <= radius) {
      // This experiment ends at the first inelastic floor contact.
      position[1] = radius
      grip.floorImpulse = -mass * velocity[1]
      velocity.fill(0)
      grip.state = 'landed'
    }
  }
  return grip
}
