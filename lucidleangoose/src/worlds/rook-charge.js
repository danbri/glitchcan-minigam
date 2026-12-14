// All clocks are simulation seconds. Charging pauses with the world and is
// sampled just once per stereo frame, independently of input events.
const { sin, cos, PI, min, max, exp, floor } = Math
const tau = 2 * PI
export const fullChargeSeconds = 2.5
export function holdCharge(cloud, power) {
  cloud.input = power
  cloud.charge = max(power, cloud.base + (1 - cloud.base) * cloud.energy)
}
export function windUp(cloud, dt, holding, npc, active) {
  if (holding) {
    cloud.held += dt
    const u = min(1, cloud.held / fullChargeSeconds)
    cloud.energy = u * (1.2 - 0.2 * u)
    holdCharge(cloud, cloud.input)
  } else {
    cloud.held = 0
    cloud.energy = npc ? cloud.charge : 0
  }
  const drive = cloud.energy
  // Counter-rotating rings keep their angular momentum as they unwind into
  // the attack. Phase integration avoids jumps as the rate changes.
  const gathering = holding || drive > 0
  if (gathering) {
    cloud.gather = min(1, cloud.gather + dt * (npc ? 3.4 : 2.4))
  } else if (!active) cloud.gather *= exp(-dt * 9)
  const motion = active ? cloud.power : drive
  cloud.spin += tau * dt * (0.29 + 0.96 * motion)
  cloud.chargePhase += tau * dt * (1.8 + 2.7 * motion)
}

// Entries are successive groups in the GPU buffer, interleaved so Lite
// retains all three paths. Local basis: forward to rival, across, vertical.
// Two high, oblique orbits cross over a broad low orbit. A travelling pulse
// compresses and releases successive knots of birds rather than moving the
// entire ring as one rigid wheel.
const loops = [
  { yaw: 0.36, tilt: 0.81, speed: 1.04, radius: 1.08, y: 1.23 },
  { yaw: -0.52, tilt: -0.87, speed: -0.88, radius: 1.01, y: 1.36 },
  { yaw: 1.1, tilt: 0.27, speed: 1.21, radius: 1.28, y: 0.84 },
]
export function orbit(out, home, axis, right, scale, k, seed, noise, spin, phase) {
  const l = k % 3,
    track = loops[l]
  // The golden angle fills an orbit even for a five-group prefix.
  const a = floor(k / 3) * 2.39996322973 + l * 2.094
  const beat = phase + l * 2.094
  const roll = spin * track.speed
  const theta = a + roll + 0.18 * sin(3 * a + roll * 0.38) + 0.065 * sin(seed + spin * 0.71)
  const radius =
    track.radius * (1 + 0.065 * sin(beat) + 0.04 * cos(theta * 3 + beat * 0.48) + 0.095 * noise)
  const u = radius * cos(theta),
    v = radius * sin(theta)
  const yaw = track.yaw + 0.16 * sin(roll * 0.33)
  const tilt = track.tilt + 0.076 * cos(beat * 0.48 + theta)
  const z = v * cos(tilt)
  out.copy(home)
  out.addScaledVector(axis, scale * (u * cos(yaw) - z * sin(yaw)))
  out.addScaledVector(right, scale * (u * sin(yaw) + z * cos(yaw)))
  out.y += scale * (track.y + v * sin(tilt) + 0.07 * sin(beat + theta) + 0.09 * noise)
}
