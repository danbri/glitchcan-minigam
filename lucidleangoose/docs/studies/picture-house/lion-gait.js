// X forward, Y up. Metres, seconds. The four pads follow the same moving
// ground. The gait sets the timings and the impulse share for each limb.
// Right fore, left fore, left hind, right hind (rotary gallop).
export const stride = 4.18,
  period = 0.492,
  duty = 0.212
export const legs = [
  { joint: 22, phase: 0, share: 0.26, fore: true },
  { joint: 16, phase: 0.115, share: 0.28, fore: true },
  { joint: 27, phase: 0.49, share: 0.22, fore: false },
  { joint: 43, phase: 0.6, share: 0.24, fore: false },
]
const { PI, cos, sin, acos, atan2, hypot, min, max } = Math
const TAU = 2 * PI
const cycle = (t) => t - Math.floor(t)
const limit = (x) => max(-1, min(1, x))
const length = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
const tilt = (a, b) => atan2(b[0] - a[0], a[1] - b[1])

// One half-sine ground reaction per paw. Integrating twice gives the
// vertical motion relative to free fall. Choose the initial velocity so
// height repeats every stride. The shares sum to one body weight on average.
function support(t, share) {
  const q = min(1, t / duty)
  const force = q === 1 ? 0 : ((share * PI) / (2 * duty)) * sin(q * PI)
  const rise = 0.5 * duty * (q - sin(q * PI) / PI) + max(0, t - duty)
  const y = share * 9.81 * period ** 2 * (rise - 0.5 * t * (t + 1 - duty))
  return { force, y }
}

// Toe clearance, reach, toe pitch and carpal / hock bend during recovery.
// Periodic Hermite interpolation matches ground velocity at both transitions.
const foreSwing = [
  [duty, 0.528 - (stride * duty) / 2, 0, 0, 0.29],
  [0.32, -0.137, 0.221, -0.96, -0.36],
  [0.49, 0.065, 0.285, -1.82, -1.08],
  [0.665, 0.686, 0.275, -1.35, -1.05],
  [0.845, 1.219, 0.298, -0.21, -0.16],
  [0.946, 1.092, 0.117, -0.02, 0.09],
  [1, 0.528 + (stride * duty) / 2, 0, 0, 0.29],
]
const hindSwing = [
  [duty, -0.43 - (stride * duty) / 2, 0, 0, 0.35],
  [0.343, -1.156, 0.321, -1.34, 0.19],
  [0.48, -0.934, 0.374, -1.48, 0.51],
  [0.675, -0.332, 0.233, -1.15, 0.81],
  [0.864, 0.185, 0.182, -0.42, 0.61],
  [0.949, 0.15, 0.08, -0.08, 0.39],
  [1, -0.43 + (stride * duty) / 2, 0, 0, 0.29],
]
function pawTarget(t, fore) {
  const path = fore ? foreSwing : hindSwing
  if (t <= duty) return [path[0][1] + stride * (duty - t), 0, 0, fore ? 0 : 0.29 + (0.06 * t) / duty]
  const i = path.findIndex((row) => row[0] >= t) - 1
  const a = path[i],
    b = path[i + 1],
    dt = b[0] - a[0],
    s = (t - a[0]) / dt
  function slope(j, k) {
    if (j === 0 || j === path.length - 1) return k === 1 ? -stride : 0
    const lo = path[j - 1],
      hi = path[j + 1]
    return (hi[k] - lo[k]) / (hi[0] - lo[0])
  }
  return [1, 2, 3, 4].map(
    (k) =>
      a[k] +
      s * s * (3 - 2 * s) * (b[k] - a[k]) +
      dt * s * (1 - s) * ((1 - s) * slope(i, k) - s * slope(i + 1, k)),
  )
}

export function unpackLion(buffer) {
  const [magic, count, vertices, indices, ...textureSizes] = new Uint32Array(buffer, 0, 7)
  if (magic !== 0x314f454c || count !== 48) throw Error('Could not read the lioness mesh.')
  const rest = Array.from({ length: count }, (_, i) => new Float32Array(buffer, 28 + i * 12, 3))
  let offset = 28 + count * 12
  function take(bytes) {
    const data = new Uint8Array(buffer, offset, bytes)
    offset += bytes
    return data
  }
  return {
    rest,
    vertices: take(vertices * 32),
    indices: take(indices * 4),
    textures: textureSizes.map(take),
  }
}

export function gallop(rest, time) {
  const phase = cycle(time / period)
  const joints = [],
    matrices = new Float32Array(rest.length * 16)
  const feet = legs.map((leg) => {
    const t = cycle(phase - leg.phase)
    return { ...leg, t, ...support(t, leg.share) }
  })
  const height = 0.813 + feet.reduce((y, f) => y + f.y, 0)
  // Rotate about the lateral axis, then move the joint to the solved pivot.
  function place(i, p, a, z = p[2] ?? rest[i][2]) {
    const [x, y, r] = rest[i],
      c = cos(a),
      s = sin(a)
    joints[i] = [p[0], p[1], z]
    matrices.set(
      [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, p[0] - x * c + y * s, p[1] - x * s - y * c, z - r, 1],
      16 * i,
    )
  }
  function point(i, j) {
    const [x, y, z] = rest[j],
      k = 16 * i
    return [
      matrices[k] * x + matrices[k + 4] * y + matrices[k + 12],
      matrices[k + 1] * x + matrices[k + 5] * y + matrices[k + 13],
      z + matrices[k + 14],
    ]
  }
  // Load and unload the two girdles in turn. Flex the lumbar chain as
  // the hind feet pass outside the forefeet, flatten it into suspension.
  const pitch = -0.139 * cos(TAU * (phase - 0.14))
  const curl = 0.11 + 0.278 * cos(TAU * (phase - 0.405))
  let x = -0.407 + 0.042 * curl,
    y = height - 0.032 - 0.35 * pitch
  for (let i = 1; i <= 4; i++) {
    const a = pitch + (curl * (2.5 - i)) / 1.5
    place(i, [x, y], a, 0.018 * sin(TAU * (phase - 0.084 * i)))
    ;[x, y] = point(i, i + 1)
  }
  const neck = atan2(0.902 + 0.046 * sin(TAU * (phase - 0.38)) - y, 0.37)
  for (let i = 5; i <= 7; i++) {
    place(i, [x, y], neck - 0.29 + 0.12 * (i - 6), 0.016 * sin(TAU * (phase - 0.084 * i)))
    ;[x, y] = point(i, i + 1)
  }
  const head = -0.051 + 0.038 * sin(TAU * (phase - 0.075))
  place(8, [x, y], head, 0.013 * sin(TAU * (phase - 0.646)))
  place(9, point(8, 9), head + 0.134 - 0.031 * cos(TAU * phase))
  for (const ear of [11, 13]) place(ear, point(8, ear), head + 0.21 + 0.064 * cos(TAU * phase))
  ;[x, y] = joints[1]
  for (let i = 32; i <= 41; i++) {
    const u = (i - 32) / 9
    const slope = 0.25 - 0.3 * u - 0.35 * u * u + 0.183 * sin(TAU * (phase - 0.45 * u))
    const a = i === 41 ? slope : slope - atan2(rest[i][1] - rest[i + 1][1], rest[i][0] - rest[i + 1][0])
    place(i, [x, y], a, 0.083 * u * u * sin(TAU * (phase - 0.34 * u)))
    ;[x, y] = point(i, i + 1)
  }
  for (const foot of feet) {
    const { joint: i, t, fore } = foot
    const origin = point(fore ? 4 : 1, i)
    const reach = cos(TAU * (t + 0.135))
    // Scapula glides against the rib cage. Hind feet pass on wider tracks.
    origin[0] += (fore ? 0.179 : 0.062) * reach
    if (fore) {
      origin[1] += 0.048 * max(0, cos(TAU * (t - 0.103))) ** 2 - 0.027
      const blade = point(4, i - 1)
      place(i - 1, blade, tilt(blade, origin) - tilt(rest[i - 1], rest[i]))
    }
    const [px, clearance, roll, bend] = pawTarget(t, fore)
    // A planned compressive load lowers the ankle, leaving the pad on
    // its original tangent. Maximum squash is about eight millimetres.
    const pad = 1 - 0.052 * foot.force
    const py = 0.0695 * pad + clearance
    // Three segments. Keep the metapodial pointing along the requested
    // direction within reach, then solve the first two links analytically.
    const a = length(rest[i], rest[i + 1]),
      b = length(rest[i + 1], rest[i + 2]),
      c = length(rest[i + 2], rest[i + 3])
    const d = atan2(px - origin[0], origin[1] - py)
    const demand = hypot(px - origin[0], py - origin[1])
    const r = min(demand, a + b + c - 0.001)
    const bound = acos(limit((r * r + c * c - (a + b - 0.001) ** 2) / (2 * r * c)))
    const wanted = fore && t <= duty ? 0.29 + 0.13 * sin((PI * t) / duty) ** 2 : bend
    const angle = d + max(-bound, min(bound, wanted))
    const end = [origin[0] + r * sin(d), origin[1] - r * cos(d)]
    const wrist = [end[0] - c * sin(angle), end[1] + c * cos(angle)]
    const span = length(origin, wrist)
    const upper =
      tilt(origin, wrist) + (fore ? -1 : 1) * acos(limit((a * a + span * span - b * b) / (2 * a * span)))
    const elbow = [origin[0] + a * sin(upper), origin[1] - a * cos(upper)]
    // Separate the passing fore and hind paws in the gathered flight.
    const crossing = fore ? (t - 0.381) / 0.164 : (t - 0.835) / 0.164
    const splay = cos((limit(crossing) * PI) / 2) ** 2
    const track = fore ? -0.021 - 0.018 * splay : 0.022 + 0.095 * splay
    const z = (index, amount) => rest[index][2] + Math.sign(rest[index][2]) * track * amount
    place(i, origin, upper - tilt(rest[i], rest[i + 1]))
    place(i + 1, elbow, tilt(elbow, wrist) - tilt(rest[i + 1], rest[i + 2]), z(i + 1, 0.6))
    place(i + 2, wrist, angle - tilt(rest[i + 2], rest[i + 3]), z(i + 2, 1))
    place(i + 3, end, roll, z(i + 3, 1))
    const base = 16 * (i + 3)
    matrices[base + 5] *= pad
    matrices[base + 13] += (1 - pad) * rest[i + 3][1]
    foot.paw = joints[i + 3]
    foot.shortfall = demand - r
  }
  return { feet, matrices, joints, phase }
}
