// External force at a named point on a limb. Metres, seconds, newtons in
// the actor frame. Use sim.solve.loads = [load, ...] on the stance solver.
// sample() maps joint rates to point velocity. The transpose maps the force
// back to joint torques. These use the same columns even for a moving offset.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

function column(axis, point, pivot, out) {
  const x = point[0] - pivot[0], y = point[1] - pivot[1], z = point[2] - pivot[2]
  out[0] = axis[1] * z - axis[2] * y
  out[1] = axis[2] * x - axis[0] * z
  out[2] = axis[0] * y - axis[1] * x
}

// evaluate(load, h) can update load.force in place each contact step. Without a
// callback set load.force directly. Applied torque is positive J^T F. Motor
// compensation, when desired, must use the opposite sign on a separate path.
export function createSegmentLoad(sim, { limb, segment, t = 1, offset = [0, 0, 0] }, evaluate) {
  if (!sim.solve) throw new Error('Segment loads require the stance solver')
  const l = sim.limb(limb)
  if (!l || !Number.isInteger(segment) || !l.joints[segment]) throw new RangeError('Unknown limb segment')
  const joints = l.joints.slice(0, segment + 1)
  if (l.ab) joints.push(l.ab)
  const cols = joints.map(() => [0, 0, 0])
  const pitch = [0, 0, 0], roll = [0, 0, 0], axis = [0, 0, 0], pivot = [0, 0, 0]
  const position = [0, 0, 0], velocity = [0, 0, 0], force = [0, 0, 0]
  const torque = new Float64Array(joints.length)
  const trunk = sim.trunk
  const load = { position, velocity, force, torque, joints, pitchTorque: 0, rollTorque: 0,
    sample, step, apply, inverseMassBound, counterWeight }

  // Ask the muscles to oppose an expected weight at this pose.
  function counterWeight(newtons, effort) {
    sample()
    for (let i = 0; i < joints.length; i++) effort[joints[i].name] = cols[i][1] * newtons
  }

  // Upper bound on the pad acceleration per unit force in any direction
  // for the solver's diagonal inertia. Sum the norms of the rank-one
  // rotational terms. Translation contributes no more than 1/M.
  function inverseMassBound() {
    const body = sim.body.trunk
    let w = 1 / body.mass + dot(pitch, pitch) / body.inertia[0] + dot(roll, roll) / body.inertia[1]
    for (let i = 0; i < joints.length; i++) w += dot(cols[i], cols[i]) / joints[i].inertia
    return w
  }

  function sample(free = true) {
    sim.segmentPoint(limb, segment, t, offset, position)
    pivot[0] = trunk.x
    pivot[1] = trunk.y
    pivot[2] = trunk.z
    // The trunk turns about X, then Z. Its pitch axis follows its roll.
    axis[0] = Math.cos(trunk.roll)
    axis[1] = Math.sin(trunk.roll)
    axis[2] = 0
    column(axis, position, pivot, pitch)
    roll[0] = trunk.y - position[1]
    roll[1] = position[0] - trunk.x
    velocity[0] = free ? trunk.vx : 0
    velocity[1] = trunk.vy
    velocity[2] = free ? trunk.vz : 0
    for (let k = 0; k < 3; k++) velocity[k] += pitch[k] * trunk.vp + roll[k] * trunk.vr

    axis[0] = l.ab ? -l.abc : -1
    axis[1] = -l.abs
    sim.trunkDir(axis, axis)
    for (let i = 0; i < joints.length; i++) {
      const j = joints[i]
      if (j.abduct) {
        axis[0] = axis[1] = 0
        axis[2] = l.side
        sim.trunkDir(axis, axis)
      }
      sim.trunkPoint(j.abduct ? l.attach : l.points[j.k], pivot)
      column(axis, position, pivot, cols[i])
      for (let k = 0; k < 3; k++) velocity[k] += cols[i][k] * j.rate
    }
  }

  function step(h, free) {
    sample(free)
    if (evaluate) evaluate(load, h)
    apply()
  }

  function apply() {
    load.pitchTorque = dot(pitch, force)
    load.rollTorque = dot(roll, force)
    for (let i = 0; i < joints.length; i++) {
      torque[i] = dot(cols[i], force)
      joints[i].external += torque[i]
    }
  }
  return load
}

// A single object can touch several segments at once. Sample all points
// at the same instant before advancing its state and applying each force.
export function createLoadGroup(sim, sites, evaluate) {
  const pads = sites.map(site => createSegmentLoad(sim, site))
  const force = [0, 0, 0]
  const group = { pads, force, pitchTorque: 0, rollTorque: 0, sample, step }
  function sample(free) {
    for (let i = 0; i < pads.length; i++) pads[i].sample(free)
  }
  function step(h, free) {
    sample(free)
    evaluate(pads, h)
    force.fill(0)
    group.pitchTorque = group.rollTorque = 0
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i]
      p.apply()
      for (let k = 0; k < 3; k++) force[k] += p.force[k]
      group.pitchTorque += p.pitchTorque
      group.rollTorque += p.rollTorque
    }
  }
  return group
}
