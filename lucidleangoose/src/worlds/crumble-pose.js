// Metres, seconds and radians at the boundary. The graph's Euler transforms
// take degrees. All joint anchors are in actor space with +Z forward.
export const crumbleStride = 10
export const crumbleStance = 0.62
const { sin, cos, sqrt, hypot, PI, min, max } = Math
const turn = 2 * PI,
  deg = 180 / PI
const clamp = (u) => max(0, min(1, u))
const ease = (u) => u * u * (3 - 2 * u)
const mix = (a, b, t) => a + (b - a) * t
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

// The heavy knee bends forward in the plane of the hip and ankle.
function knee(hip, ankle) {
  const dx = ankle[0] - hip[0],
    dy = ankle[1] - hip[1],
    dz = ankle[2] - hip[2]
  const d = hypot(dx, dy, dz)
  const offset = sqrt(max(0, 4.68 ** 2 - 0.25 * d * d)) / hypot(dy, dz)
  return [hip[0] + dx * 0.5, hip[1] + dy * 0.5 + offset * dz, hip[2] + dz * 0.5 - offset * dy]
}

// Swing from the shoulder around two arcs. Pitch brings the knuckles
// forward first. The lateral arc opens the elbows as the arms rise.
function arc(length, side, pitch, spread) {
  const vertical = length * cos(spread)
  return [side * length * sin(spread), -vertical * cos(pitch), vertical * sin(pitch)]
}

export function crumblePose({ time: t = 0, distance = 0, speed = 0, alert = 0, look = 0 } = {}) {
  const motion = ease(clamp(Math.abs(speed) / 0.65)),
    roar = clamp(alert)
  const gaze = max(-1, min(look, 1))
  const phase = distance / crumbleStride,
    angle = turn * phase
  const weight = motion * sin(angle - 0.29) - 0.68 * roar
  const sink = motion * cos(2 * angle - 0.92)
  const breath = sin(t * 1.86),
    ripple = sin(2.3 * t - 0.6)
  const pelvis = [0.53 * weight, 10.14 - 0.29 * sink + 0.053 * breath, 0.07 * breath - 0.16 * roar]
  const chest = [
    0.44 * weight + 0.1 * sin(1.12 * t),
    15.21 - 0.28 * sink + 0.14 * breath + 0.49 * roar,
    0.23 + 0.13 * ripple - 0.21 * roar,
  ]
  const head = add(chest, [
    0.4 * sin(gaze) - 0.12 * weight,
    6.13 + 0.067 * ripple + 0.33 * roar,
    1 + 0.12 * breath - 0.41 * roar,
  ])
  const out = {
    pelvis,
    chest,
    head,
    headTurn: [9 + 3 * ripple - 26 * roar, deg * gaze + 4 * weight, -5 * weight + 2 * breath - 4 * roar],
    chestTurn: [
      1.5 * breath - 5 * roar,
      8 * motion * cos(angle - 0.36) + 7 * gaze,
      -4 * weight + 1.35 * ripple,
    ],
    jaw: 0.16 + 0.09 * breath + 1.19 * roar,
    fury: roar,
    flame: 1.15 + 0.11 * breath + 0.087 * sin(5.6 * t) + 0.85 * roar,
    melt: 0.11 * ripple - 0.2 * sink + 0.24 * roar,
    blink: 1 - 0.94 * max(0, 1 - Math.abs((t % 5.3) - 3.25) * 6) * (1 - roar),
  }
  for (const side of [1, -1]) {
    const prefix = side === 1 ? 'left' : 'right'
    const cycle = phase + (side < 0 ? 0.5 : 0),
      p = cycle - Math.floor(cycle)
    const u = max(0, (p - crumbleStance) / (1 - crumbleStance))
    const lift = motion * 16 * u * u * (1 - u) * (1 - u)
    // Quintic recovery joins the planted part of the stride with continuous
    // position, velocity and acceleration. A planted sole cancels root travel.
    const recover = u * u * u * (10 - 15 * u + 6 * u * u)
    const groundZ = crumbleStride * (0.5 * crumbleStance - p + recover)
    const foot = [
      side * (2.06 + 0.26 * lift),
      1.54 * lift + (side > 0 ? 1.8 * roar : 0),
      0.35 + groundZ * (distance === 0 ? motion : 1),
    ]
    const ankle = add(foot, [0, 1.62, -0.32])
    const hip = add(pelvis, [side * 1.51, 0, side * 0.61 * motion * cos(angle - 0.17)])
    const swing = -side * motion * cos(angle - 0.37)
    const shoulder = add(chest, [side * 2.65, 2.2 + 0.16 * side * weight + 0.28 * roar, 0.57 * swing])
    const raise = ease(clamp(roar * (1 + 0.08 * side)))
    const upper = mix(-0.19 + 0.32 * swing + 0.04 * breath, 2.92 + 0.13 * side, raise)
    const lower = mix(0.71 + 0.42 * swing + 0.053 * ripple, 2.77 + 0.1 * side, raise)
    const elbow = add(shoulder, arc(5.52, side, upper, 0.055 + 0.847 * raise))
    const wrist = add(elbow, arc(5.69, side, lower, 0.017 + 0.209 * raise))
    for (const [name, value] of Object.entries({
      Foot: foot,
      Ankle: ankle,
      Knee: knee(hip, ankle),
      Hip: hip,
      Shoulder: shoulder,
      Elbow: elbow,
      Wrist: wrist,
      FistTurn: [-deg * lower, 6 * side, side * (7 - 12 * raise)],
      Brow: 0.16 * sin(2.17 * t + side) - 0.21 * roar + 0.095 * side * gaze,
    }))
      out[prefix + name] = value
  }
  return out
}
