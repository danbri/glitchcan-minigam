// Body coordinates in metres. +Z is the bill, +X is the left wing.
// phase = 0 at the top of a beat and π at the bottom. Bank and look
// are in radians. The SDF transform channels are YXZ angles in degrees.
export const gullPerchHeight = 0.19
const { sin, cos, min, max, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
export function gullPose({ time = 0, phase = 0, power = 0, bank = 0, fold = 0, look = 0 } = {}) {
  const rest = clamp(fold)
  const fly = 1 - rest
  const effort = clamp(power) * fly
  const roll = clamp(bank, -1.12, 1.12)
  const glance = clamp(look, -1.5, 1.5)
  const neck = [0, mix(0.059, 0.118, rest) + 0.0025 * sin(time * 3.18), mix(0.191, 0.111, rest)]
  const pose = {
    fold: rest,
    neck,
    headTurn: [
      mix(5, -3, rest) + 3.4 * sin(time * 1.6) + effort * 3 * cos(phase),
      (glance * 180) / PI,
      -roll * 43 + 3.1 * sin(time * 2.88),
    ],
    tailTurn: [mix(1, -12, rest) + effort * 7 * sin(phase - 0.6), roll * 9, roll * 13],
    fan: clamp(0.25 + 0.5 * Math.abs(roll) + 0.35 * effort - 0.2 * rest),
    legs: [mix(95, 0, rest), 0, 0],
    // Flatten the toes before lowering the ankle through the final arc.
    toeTurn: [180 * fly ** 3 - 95 * fly, 0, 0],
  }
  for (const side of [1, -1]) {
    const name = side === 1 ? 'port' : 'starboard'
    // The elbow lifts first on recovery. A delayed wrist sweeps the tips
    // aft and then rolls them forward as the wing loads on the next stroke.
    const t = phase + 0.085 * side * roll
    const stroke = cos(t) - 0.115 * cos(2 * t)
    const lag = cos(t - 0.79)
    const flex = max(0, -sin(t))
    const trim = side * roll * fly
    pose[name + 'Wing'] = [
      -4 * fly + effort * 7 * sin(t) + trim * 3,
      effort * 5 * flex,
      9 * fly + effort * 33 * stroke + trim * 5.9,
    ]
    pose[name + 'Hand'] = [
      mix(2, -32, rest) - effort * 12 * sin(t - 0.45),
      mix(0, 86, rest) + effort * (14 * flex - 3 * sin(t)) - 0.6 * trim,
      fly * (-18 + 2.2 * sin(2 * time + side * 0.64)) + effort * (16 * lag - 12 * stroke) + trim * 3.3,
    ]
  }
  return pose
}
