// The mouth and the foreleg share a moving pin. Resolve the effective torso
// separation in the contact frame. Neither body is moved by the controller.
// A planted fox can generate torque, its partner opposes the turn with ground
// traction. On release the bodies retain the velocities the solver produced.
const { sin, cos, atan2, hypot, min, max, exp } = Math
const clamp = (x, lo = 0, hi = 1) => max(lo, min(x, hi))
const angle = (x) => atan2(sin(x), cos(x))
const mix = (x, y, t) => x + (y - x) * t

export function newGrip(id, leader, actors, side) {
  const a = actors[leader],
    b = actors[1 - leader]
  for (const f of actors) {
    f.grabSide = side
    f.contactWeight = 0
  }
  b.slip = max(0.13, b.slip)
  return { id, leader, side, stage: 'bite', time: a.time, tension: 0, arc: 0, work: 0, overload: 0 }
}

export function gripPose(g, actors) {
  const a = actors[g.leader],
    b = actors[1 - g.leader]
  const x = b.position.x - a.position.x,
    z = b.position.z - a.position.z
  const d = hypot(x, z)
  const side = (-g.side * 0.092) / d
  const y = 0.208 + 0.063 * a.swing + 0.03 * sin(4 * g.arc)
  a.grabPoint.set(
    a.position.x + 0.62 * x + side * z,
    y + 0.5 * (a.position.y + b.position.y),
    a.position.z + 0.62 * z - side * x,
  )
  b.grabPoint.copy(a.grabPoint)
}

// Applied once at the fixed solver interval, after the two ground reactions.
export function swing(g, actors, dt) {
  const a = actors[g.leader],
    b = actors[1 - g.leader]
  const age = a.time - g.time
  const px = b.position.x - a.position.x,
    pz = b.position.z - a.position.z
  const r = hypot(px, pz),
    x = px / r,
    z = pz / r
  const dx = b.velocity.x - a.velocity.x,
    dz = b.velocity.z - a.velocity.z
  const radial = x * dx + z * dz,
    across = z * dx - x * dz
  const reduced = 1 / (1 / a.mass + 1 / b.mass)
  const braced = a.position.y <= 0 && a.velocity.y <= 0
  const baseStrength = a.strength * (1 - 0.36 * a.fatigue)
  const gripLimit = 89 * baseStrength
  const leverage = clamp((a.mass * a.strength) / (b.mass * b.strength), 0.14, 5)
  const drive = clamp((age - 0.108) / 0.13)
  const power = drive * baseStrength * (braced ? 1 : 0.08)
  const target = (3.57 + 0.24 * clamp(leverage - 1)) * g.side
  // The available work and traction, plus the defender's resistance,
  // determine how much of the intended angular speed is actually reached.
  const limit = power * min(58, 9.2 * a.mass)
  const tangent = clamp(reduced * (target - across) * 11, -limit, limit)
  const needed = reduced * ((0.767 - r) * 1330 - 62 * radial - (across * across) / r)
  const pull = clamp(needed, -gripLimit, max(gripLimit, 110))
  const hard = (((0.625 - r) / dt - radial) * reduced) / dt
  const normal = max(hard, pull)
  g.tension = hypot(pull, tangent)
  g.work += max(0, tangent * across) * dt
  g.overload = max(0, g.overload + dt * (max(0, -needed / gripLimit - 1) - 0.025))
  b.contactForce.set(normal * x + tangent * z, 0, normal * z - tangent * x)
  a.contactForce.copy(b.contactForce).negate()
  a.velocity.addScaledVector(a.contactForce, dt / a.mass)
  b.velocity.addScaledVector(b.contactForce, dt / b.mass)
  const omega = across / r
  g.arc += omega * dt
  const heading = atan2(x, z)
  const load = clamp(age * 10)
  g.stage = age < 0.185 ? 'bite' : 'swing'
  a.grip = b.caught = load
  for (const f of actors) {
    const holder = f === a
    f.swing = drive
    f.contact = 0
    f.contactWeight = 0
    const aim = heading + (holder ? -0.085 * g.side : Math.PI - 0.09 * omega)
    f.turnSpeed = mix(f.turnSpeed, omega + angle(aim - f.yaw) * 17, 1 - exp(-dt * 34))
    f.yaw = angle(f.yaw + f.turnSpeed * dt)
    f.drive = max(f.drive, holder ? 0.78 : 0.6)
    f.ears = clamp(0.7 + drive * 0.19)
    f.crouch = mix(f.crouch, holder ? 0.73 : 0.3, dt * 17)
    f.lean = mix(f.lean, clamp(omega * (holder ? 0.19 : -0.2), -1, 1), dt * 12)
    f.jaw = holder ? 1 - 0.91 * load : 0.78 + 0.17 * sin(age * 20)
    f.rear = mix(f.rear, 0, dt * 14)
    f.pawL *= 0.85
    f.pawR *= 0.85
    f.reach *= 0.82
    f.fatigue = clamp(f.fatigue + dt * (holder ? 0.23 : 0.12))
  }
  // A badly outmatched challenger loses the hold. A completed pivot
  // lets go tangentially before the opponent circles the anchor twice.
  const broken = r > 0.868 || g.overload > 0.034 || (age > 0.24 && leverage < 0.36)
  if (!broken && Math.abs(g.arc) < 2.62 + 0.49 * clamp(leverage - 1) && age < 1.045) return null
  const speed = hypot(b.velocity.x, b.velocity.z)
  const flung = !broken && speed > 1.02 && Math.abs(g.arc) > 0.91
  const energy = clamp((speed - 0.65) / 1.45)
  if (flung) {
    // A short vertical lift paid for by the extensor work of the holder.
    // After lift-off gravity alone controls the flight until landing.
    const lift = min(1.57, Math.sqrt((2 * min(5.8, 0.17 * g.work) * baseStrength) / b.mass))
    if (braced && b.position.y === 0) b.velocity.y = lift
    b.slip = max(b.slip, 0.36 + 0.23 * energy)
    b.stagger = max(b.stagger, 0.7 * energy)
    b.turnSpeed += g.side * (1.1 + 1.7 * energy)
    b.fallSide = -g.side
    b.tumble = energy * 0.1
  }
  a.grip = b.caught = 0
  a.swing = b.swing = 0
  a.fatigue = clamp(a.fatigue + 0.24)
  b.release = {
    id: g.id,
    leader: g.leader,
    side: g.side,
    speed,
    time: a.time,
    point: b.grabPoint.toArray(),
    flung,
    broken,
    arc: g.arc,
    work: g.work,
  }
  return b.release
}
export function recoverFall(actor, dt) {
  const event = actor.release
  if (!event?.flung) {
    actor.tumble = 0
    return
  }
  const age = actor.time - event.time,
    energy = clamp((event.speed - 0.65) / 1.45)
  const roll = energy * clamp(1.1 - (age - 0.33) * 2.3)
  actor.tumble = mix(actor.tumble, roll, 1 - exp(-dt * (age < 0.27 ? 18 : 10)))
  if (actor.tumble < 0.002) actor.tumble = 0
}
