// The controllers consume elapsed seconds, local positions in metres and
// visible threats. Pose functions only see joint inputs, never render state.
import { MathUtils, Vector3 } from 'three'
import { foxPose } from './fox-pose.js'
import { gullPose, gullPerchHeight } from './gull-pose.js'
const { sin, cos, hypot, atan2, PI, max, min } = Math
const tau = PI * 2,
  damp = MathUtils.damp,
  smooth = MathUtils.smoothstep
function proximity(animal, threat, reach) {
  if (!threat) return 0
  const { x, y, z } = animal.position
  const d = hypot(x - threat.x, y - threat.y, z - threat.z)
  return 1 - smooth(d, 4, reach + 9 * (threat.fire ?? 0))
}

// In the clearing the vixen pauses to listen before a burst of speed.
// A second fox crosses the broad tree-lined street and retreats to cover.
export function foxRun(street = false) {
  const animal = {
    position: new Vector3(),
    yaw: 0,
    bank: 0,
    pitch: 0,
    label: 'Listening',
    channels: null,
    speed: 0,
    alert: 0,
  }
  let a = street ? 2.21 : 0,
    distance = 0,
    clock = 0,
    alarm = 10,
    look = street ? 0 : 0.53,
    cooldown = 0
  function place() {
    const rx = street ? 8 : 10,
      rz = street ? 4.6 : 6
    const x = (street ? 142 : 105) + rx * sin(a),
      z = (street ? 171 : 192) + (street ? -rz : rz) * cos(a)
    // Signed offset from the avenue centreline, crossing the kerb
    // and the outer edge of the raised paving onto the verge.
    const u = ((144.9 - x) * 43.1 + (186.5 - z) * 7.2) / Math.hypot(43.1, 7.2)
    const road = 3.98 + 0.12 * smooth(u, 2.78, 3.18) - 0.3 * smooth(u, 5.14, 5.64)
    animal.position.set(x, street ? road : 3.89, z)
    animal.yaw = atan2(rx * cos(a), (street ? rz : -rz) * sin(a))
    return hypot(rx * cos(a), rz * sin(a))
  }
  place()
  function step(dt, threat) {
    clock += dt
    cooldown -= dt
    const near = proximity(animal, threat, street ? 15 : 25)
    if (near > 0.16 && cooldown <= 0) {
      alarm = 0
      cooldown = 5
    }
    alarm += dt
    const listen = alarm < 0.56
    const alert = max(near, 1 - smooth(alarm, 2, 4))
    animal.alert = damp(animal.alert, alert, alert > animal.alert ? 10 : 3, dt)
    const resting = (clock + (street ? 2 : 0)) % 11 < 2.15
    const dash = smooth(alarm, 0.51, 0.82) * (1 - smooth(alarm, 2.2, 3.36))
    const cruise = resting ? 0 : 1.23 + 0.23 * sin(clock * 1.6)
    const wanted = listen ? 0 : max(cruise, dash * 4.65, near * 3.4)
    animal.speed = damp(animal.speed, wanted, wanted > animal.speed ? 6 : 4.1, dt)
    // Integrate the local arc length so footfalls keep pace on both axes.
    const ds = dt * animal.speed
    distance += ds
    a = (a + ds / place()) % tau
    place()
    const glance =
      threat && near > 0.06
        ? atan2(threat.x - animal.position.x, threat.z - animal.position.z) - animal.yaw
        : 0.93
    const idle = 0.1 * sin(1.6 * clock) + 0.17 * cos(0.67 * clock) + (resting ? 0.45 : 0)
    const attention = animal.alert * (1 - 0.82 * dash)
    look = damp(
      look,
      MathUtils.lerp(idle, MathUtils.clamp(atan2(sin(glance), cos(glance)), -1.1, 1.1), attention),
      8,
      dt,
    )
    animal.channels = foxPose({ time: clock, distance, speed: animal.speed, alert: animal.alert, look })
    animal.label =
      animal.speed > 2.1 ? 'Bounding' : listen ? 'Alert' : animal.speed < 0.25 ? 'Listening' : 'Trotting'
  }
  step(0)
  return Object.assign(animal, {
    step,
    cue() {
      alarm = 0
      cooldown = 5
    },
  })
}

// The park bird beats up from the pavilion, alternates glides and powered
// climbs, and folds its wings when it settles. The smaller circuit keeps a
// second bird at the kerb until an approaching actor flushes it.
export function gullRun(street = false) {
  const animal = {
    position: new Vector3(),
    yaw: 0,
    bank: 0,
    pitch: 0,
    alert: 0,
    channels: null,
    fold: 0,
  }
  let t = 0,
    cycle = street ? 0 : 0.165,
    waiting = street ? 6 : 0,
    phase = street ? 2.8 : 1.3,
    alarm = 10
  const duration = street ? 9.8 : 20.7
  const perch = street ? 3.98 : 8.3
  function step(dt, threat) {
    t += dt
    const risk = proximity(animal, threat, street ? 16 : 30)
    animal.alert = damp(animal.alert, risk, 4, dt)
    alarm += dt
    if (waiting > 0) {
      waiting = max(0, waiting - dt)
      if (risk > 0.15) waiting = 0
    } else {
      cycle += dt / duration
      if (cycle >= 1) {
        cycle = 0
        waiting = street ? 7 : 3.6
      }
    }
    const arc = min(cycle, 1 - cycle) * duration
    const lift = 1 - Math.exp(-arc * 0.89)
    const fold = (animal.fold = 1 - smooth(arc, 0, 0.64))
    const turn = tau * cycle
    const dip = smooth(alarm, 0, 1.4) * (1 - smooth(alarm, 1.4, 3.6)) * smooth(arc, 0.6, 3)
    const effort = max(
      1 - smooth(arc, 1, 2.7),
      animal.alert,
      0.93 * smooth(sin(t * 1.23 + 0.4), -0.3, 0.62),
      0.9 * dip,
    )
    phase = (phase + dt * (14 + 4 * effort)) % tau
    const bank = (0.22 + 0.12 * sin(turn * 3) + 0.59 * dip) * smooth(arc, 0.22, 2)
    const radiusX = street ? 8 : 38,
      radiusZ = street ? 9 : 26
    const z = street ? 177 : 194,
      x = street ? 147 : 64
    const y =
      perch +
      gullPerchHeight +
      lift *
        ((street ? 16 : 14) +
          (street ? 1 : 3.9) * sin(turn * 2) +
          2.4 * animal.alert -
          (street ? 2 : 6) * dip) -
      0.035 * effort * cos(phase) * lift
    animal.position.set(x + radiusX * sin(turn), y, z + radiusZ * (cos(turn) - 1))
    animal.yaw = atan2(radiusX * cos(turn), -radiusZ * sin(turn))
    animal.bank = bank
    animal.pitch =
      (-0.098 * cos(2 * turn) +
        (cycle < 0.5 ? -0.29 : 0.27) * (1 - smooth(arc, 0, 2.1)) +
        0.38 * dip * cos((alarm - 1.2) * 1.75)) *
      (1 - fold)
    animal.channels = gullPose({
      time: t,
      phase,
      power: effort,
      bank,
      fold,
      look: sin(t * 1.23) * (0.19 + 0.6 * fold),
    })
    animal.label =
      waiting > 0
        ? 'Perched'
        : arc < 1.5
          ? cycle < 0.5
            ? 'Taking off'
            : 'Landing'
          : dip > 0.2
            ? 'Swooping'
            : effort > 0.48
              ? 'Climbing'
              : 'Gliding'
  }
  step(0)
  return Object.assign(animal, {
    step,
    cue() {
      if (waiting > 0) waiting = 0
      else alarm = 0
    },
  })
}
