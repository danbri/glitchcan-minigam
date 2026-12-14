// Wind-blown cloaks and a pair of constellations sewn in metal thread.
// Model space is one hood height, looking down +Z. Both LODs use the
// same bones, including the staff socket used to launch the birds.
import * as T from 'three'

const { PI, sin, cos, abs, max, min, floor } = Math
const tau = 2 * PI
const V = (...v) => new T.Vector3(...v)
const clamp = (x) => max(0, min(1, x))
const lerp = (x, y, t) => x + (y - x) * t
const ink = (hex) => new T.Color(hex)
const point = (x, y, z, color, bone, b = bone, t = 0, c = bone, f = 0, d = b) => [
  x,
  y,
  z,
  color,
  bone,
  b,
  t,
  c,
  f,
  d,
]
const gripAt = V(-0.212, 0.667, 0.302)
const tipAt = V(-0.212, 0.954, 0.355)

// Each court has a distinct profile visible at rooftop distance. Lit
// thread and bone weights are baked once, shared by both eye passes.
export const rivalColors = Object.freeze([
  0xff8542, 0xb087ff, 0x63f6a1, 0xff4879, 0xffdb65, 0x75bcff, 0xfff0cf,
])
const frost = {
  name: 'Frost',
  dyes: [0x080e1e, 0x214566, 0x217d94, 0xb4dfda, 0x577598, 0x36e8ff, 0xe7ffff],
}
const courts = [
  { name: 'Ember', dyes: [0x160b1c, 0x752038, 0xb54128, 0xffbf61, 0x924023, 0xff8930, 0xfff1b8] },
  {
    name: 'Amethyst',
    dyes: [0x17092f, 0x6433a1, 0xac79ef, 0xf7deff, 0x864390, rivalColors[1], 0xfff7ff],
    points: 4,
    spread: 0.83,
    train: 0.61,
  },
  {
    name: 'Verdigris',
    dyes: [0x051d20, 0x197050, 0x33af78, 0xf7dfa2, 0xb67736, rivalColors[2], 0xe5ffdb],
    points: 5,
    spread: 1.18,
    train: 0.41,
  },
  {
    name: 'Thorn',
    dyes: [0x13081a, 0x59123d, 0xd01f4f, 0xffac9d, 0x921b47, rivalColors[3], 0xffefef],
    points: 3,
    spread: 1.12,
    train: 0.62,
  },
  {
    name: 'Sol',
    dyes: [0x211331, 0x3e3672, 0xe29e1e, 0xffea9c, 0xb56c1c, rivalColors[4], 0xffffda],
    points: 10,
    spread: 1.25,
    train: 0.46,
  },
  {
    name: 'Tempest',
    dyes: [0x10173b, 0x3251ba, 0x569adb, 0xf3fcff, 0x7ba1ce, rivalColors[5], 0xe9fdff],
    points: 6,
    spread: 1.32,
    train: 0.56,
  },
  {
    name: 'Eclipse',
    dyes: [0x130e26, 0xddd3bd, 0x251935, 0xffebad, 0xa27a48, rivalColors[6], 0xffffff],
    points: 2,
    spread: 1.06,
    train: 0.68,
  },
]

function rig() {
  const bones = [],
    rest = []
  function joint(name, x, y, z, parent) {
    const b = new T.Bone()
    b.name = name
    const index = bones.length
    rest.push(V(x, y, z))
    bones.push(b)
    b.position.copy(rest[index])
    if (parent != null) {
      bones[parent].add(b)
      b.position.sub(rest[parent])
    }
    return index
  }
  const base = joint('Hem', 0, 0, 0)
  const spine = joint('Sternum', 0, 0.45, 0, base)
  const head = joint('Cowl', 0, 0.773, 0, spine)
  const staff = joint('Casting shoulder', -0.126, 0.704, 0, spine)
  const rod = joint('Grip', gripAt.x, gripAt.y, gripAt.z, staff)
  const free = joint('Conjuring shoulder', 0.126, 0.704, 0, spine)
  const cape = Array.from({ length: 6 }, (_, i) => {
    const inner = joint('Mantle ' + i, 0, 0.718, 0, spine)
    const outer = joint('Train ' + i, 0, 0.36, -0.17, inner)
    return [inner, outer]
  })
  return { bones, base, spine, head, staff, rod, free, cape }
}

function tailor(court, joints, lite) {
  const { base, spine, head, staff, rod, free, cape } = joints
  const amber = court !== frost
  const { name, spread = 1, train = amber ? 0.47 : 0.405, points = 8 } = court
  const [shadow, silk, sash, brass, bronze, flame, star] = court.dyes.map(ink)
  const dark = ink(0x03040b)
  const grids = []
  // One scratch colour per garment. Every vertex immediately copies its
  // components, so there is no per-vertex Color allocation on rival swaps.
  const dye = new T.Color()
  const mix = (a, b, t) => dye.copy(a).lerp(b, clamp(t))
  const shade = (c, t) => dye.copy(c).multiplyScalar(t)
  function grid(n, m, sample) {
    grids.push({ n, m, sample })
  }
  const round = lite ? 8 : 14
  // A tapered wire, ribbon, finger or feather. Moonlight along the crest
  // is baked into the embroidery so the pose is readable in night mode.
  function wire(path, material, bone, sides = lite ? 4 : 7) {
    const dir = V()
      .subVectors(V(...path.at(-1)), V(...path[0]))
      .normalize()
    const x = dir
      .clone()
      .cross(abs(dir.z) < 0.9 ? V(0, 0, 1) : V(0, 1, 0))
      .normalize()
    const y = x.clone().cross(dir)
    grid(sides, path.length - 1, (u, v, i, j) => {
      const [a, b, c, r, tint] = path[j]
      const h = cos(tau * u) * r,
        k = sin(tau * u) * r
      return point(
        a + x.x * h + y.x * k,
        b + x.y * h + y.y * k,
        c + x.z * h + y.z * k,
        shade(tint ?? material, 0.72 + 0.31 * cos(tau * u + 0.4)),
        bone,
      )
    })
  }
  function gem(bone, x, y, z, rx, ry, rz, c, glint = c) {
    grid(lite ? 5 : 8, 4, (u, v) => {
      const a = u * tau,
        r = sin(PI * v)
      return point(
        x + rx * sin(a) * r,
        y - ry * cos(PI * v),
        z + rz * cos(a) * r,
        mix(c, glint, v * (0.68 + 0.32 * sin(a))),
        bone,
      )
    })
  }

  // Velvet surcoat. Irregular fluted folds catch the sky on the ridges.
  const tunic = [
    [0, 0.172, 0.155, -0.03],
    [0.042, 0.163, 0.151, -0.025],
    [0.22, 0.13, 0.115, -0.012],
    [0.39, 0.098, 0.085, 0],
    [0.475, 0.084, 0.068, 0],
    [0.53, 0.083, 0.067, 0],
    [0.641, 0.119, 0.083, 0.002],
    [0.706, 0.156, 0.082, 0],
    [0.748, 0.128, 0.073, 0],
    [0.766, 0.043, 0.037, -0.009],
  ]
  function body(u, j, rim = false) {
    const a = tau * u
    const [h, x, z, k] = tunic[j]
    const pleat = cos(11 * a + h * 3 + 0.54 * sin(a * 5)) + 0.32 * sin(17 * a - 2 * h)
    const r = 1 + pleat * (0.079 - 0.06 * h) + (rim ? 0.043 : 0)
    const c = mix(shadow, silk, 0.33 + 0.33 * pleat + 0.27 * cos(a))
    const h0 = h + (j === 0 ? 0.014 * (1 + cos(a * 7)) : 0)
    return point(x * r * sin(a), h0, k + z * r * cos(a), c, base, spine, clamp((h - 0.26) * 4))
  }
  grid(lite ? 24 : 54, tunic.length - 1, (u, v, i, j) => body(u, j))
  // A pointed split stole follows the same pleats and spine weights.
  for (const side of [-1, 1]) {
    grid(6, 7, (u, v, i, j) => {
      const p = body(side * (0.007 + 0.06 * u + 0.024 * (1 - v)), j + 1, true)
      p[1] += (1 - v) ** 5 * 0.071 * (1 - abs(2 * u - 1))
      p[3] = i === 0 || i === 6 ? brass : i === 1 ? bronze : mix(sash, shadow, 0.68 - 0.23 * v)
      return p
    })
  }

  // The cape pours backwards in a fan. The broken hem uses an octave
  // of short points over longer lobes, each animated by adjacent ribs.
  function mantle(u, v) {
    const a = (2 * u - 1) * 1.97
    const fold = cos(27 * u + 0.65 * sin(v * 7 + u * 11)) + 0.63 * cos(56 * u + v * 2.7)
    const width = 0.141 + 0.163 * spread * v + 0.059 * spread * v * v
    const end =
      name === 'Eclipse'
        ? 0.042 + 0.215 * (1 - abs(2 * u - 1)) ** 2
        : name === 'Thorn'
          ? 0.05 + 0.182 * abs(sin(tau * 8 * u))
          : 0.047 + 0.115 * (0.5 + 0.5 * sin(43 * u + 0.2)) + 0.052 * (0.5 + 0.5 * cos(132 * u))
    const y = lerp(0.742 - 0.04 * abs(sin(a)), end, v) + 0.057 * v * sin(a * 2.2 + amber)
    const z = -cos(a) * (0.099 + v * 0.076) - v * v * train + 0.028 * fold * (0.4 + v)
    const x = sin(a) * (width + 0.022 * fold) + 0.043 * sin(v * 5) * v
    const b = min(4, floor(u * 5))
    const [j1, j2] = cape[b],
      [j3, j4] = cape[b + 1]
    const tint = mix(shadow, silk, 0.37 + 0.34 * fold - 0.22 * cos(a) + 0.25 * v)
    return point(x, y, z, tint, j1, j2, clamp(v * 2 - 0.59), j3, 5 * u - b, j4)
  }
  const cuts = lite ? 32 : 84
  grid(cuts, lite ? 6 : 12, mantle)
  for (const side of [0, 1]) {
    grid(3, 12, (u, v, i) => {
      const p = mantle(side ? 1 - u * 0.019 : u * 0.019, v)
      p[0] += (side ? 1 : -1) * 0.003
      p[3] = i === 1 ? brass : i === 2 ? bronze : sash
      return p
    })
  }
  grid(cuts, 2, (u, v, i, j) => {
    const p = mantle(u, 0.91 + 0.022 * v)
    p[2] -= 0.005
    p[3] = j === 1 ? bronze : sash
    return p
  })

  // A compass embroidered on the back. Use the cloak's
  // exact surface samples and bone blends so it doesn't float on folds.
  if (!lite)
    for (const a of [0, 1]) {
      grid(64, 2, (u, v) => {
        const theta = tau * u
        const r = (a === 0 ? 0.91 : 0.52 + 0.35 * max(0, cos(points * theta)) ** 2) + 0.077 * (v - 0.5)
        const p = mantle(0.5 + 0.114 * r * sin(theta), 0.38 + 0.174 * r * cos(theta))
        p[2] -= 0.009
        p[3] = a === 0 ? bronze : brass
        return p
      })
    }

  // Deep sleeves: shoulder, elbow, hand. Flared hanging cuffs are part
  // of the same surface, with an open dark lining under the gold braid.
  for (const side of [-1, 1]) {
    const left = side < 0
    const bone = left ? staff : free
    const path = left
      ? [
          [0.124, 0.716, -0.046, 0.052],
          [0.162, 0.694, 0.021, 0.08],
          [0.203, 0.601, 0.126, 0.067],
          [0.213, 0.624, 0.215, 0.079],
          [0.214, 0.632, 0.262, 0.093],
          [0.214, 0.635, 0.27, 0.097],
          [0.214, 0.635, 0.274, 0.083],
          [0.214, 0.653, 0.228, 0.024],
        ]
      : [
          [0.126, 0.716, -0.042, 0.056],
          [0.177, 0.694, 0.056, 0.085],
          [0.235, 0.604, 0.092, 0.067],
          [0.246, 0.617, 0.138, 0.071],
          [0.26, 0.62, 0.178, 0.088],
          [0.263, 0.621, 0.186, 0.089],
          [0.265, 0.622, 0.19, 0.078],
          [0.26, 0.65, 0.163, 0.024],
        ]
    if (!lite) {
      const [x, y, z, r] = path[2]
      const [X, Y, Z, R] = path[3]
      const band = (t) => [lerp(x, X, t), lerp(y, Y, t), lerp(z, Z, t), lerp(r, R, t) + 0.003]
      path.splice(3, 0, band(0.45), band(0.53), band(0.62), band(0.7))
    }
    grid(round, path.length - 1, (u, v, i, j) => {
      const [x, y, z, r] = path[j],
        a = u * tau
      const fold = sin(a * 5 + v * 2)
      const braid = !lite && j >= 3 && j <= 6
      const stripe = j
      if (!lite && j > 2) j = braid ? 2 : j - 4
      const drop = (1 - cos(a)) * 0.029 * max(0, 1 - abs(j - 5) * 0.35)
      const c = braid
        ? stripe === 4
          ? brass
          : stripe === 6
            ? bronze
            : shadow
        : j === 5
          ? brass
          : j === 4
            ? bronze
            : j > 5
              ? dark
              : mix(shadow, silk, 0.32 + 0.28 * cos(a) + 0.18 * fold)
      return point(
        side * (x + sin(a) * r * (1 + fold * 0.07)),
        y + r * cos(a) - drop,
        z,
        c,
        spine,
        bone,
        clamp(j * 0.44),
      )
    })
    // Gilt darts sewn into the stole echo the points of the crest.
    if (court.points && !lite)
      for (let k = 0; k < 3; k++) {
        const height = 0.19 + k * 0.072
        const path = [height - 0.03, height, height + 0.03].map((y, j) => {
          const p = body(side * (0.05 + 0.01 * (j % 2)), 2, true)
          const q = body(side * (0.05 + 0.01 * (j % 2)), 3, true)
          const t = (y - 0.22) / 0.17
          const x = lerp(p[0], q[0], t),
            z = lerp(p[2], q[2], t) + 0.007
          return [x, y, z, j === 1 ? 0.008 : 0.001, j === 1 ? brass : bronze]
        })
        wire(path, flame, base, 4)
      }
    // Mantle feathers overlap like tiles and taper away from the neck.
    for (let i = 0; i < (lite ? 4 : 8); i++) {
      const t = i / (lite ? 3 : 7),
        a = lerp(0.81, 2.83, t)
      const length = (0.061 + 0.072 * t + 0.019 * (i % 2)) * (name === 'Tempest' ? 1.61 : spread)
      grid(4, 4, (u, v, j) => {
        const r = 0.085 + length * v
        const theta = a + (u - 0.5) * (lite ? 0.76 : 0.51) * (1 - v * v)
        const c = j === 0 ? bronze : j === 2 ? mix(silk, brass, 0.36) : shadow
        return point(
          side * r * sin(theta),
          0.801 -
            0.111 * v +
            0.047 * v ** 4 -
            0.012 * t +
            (name === 'Thorn' ? 0.11 * v ** 3 : name === 'Tempest' ? 0.068 * v ** 3 : 0),
          r * cos(theta) * 0.8 - 0.032 * v,
          c,
          spine,
        )
      })
    }
  }
  // Staff gauntlet, fingers wound around ashwood.
  gem(staff, -0.21, 0.667, 0.297, 0.035, 0.038, 0.043, shadow, bronze)
  for (let i = 0; i < 4; i++) {
    const y = 0.644 + i * 0.014
    wire(
      [
        [-0.236, y, 0.295, 0.009],
        [-0.225, y, 0.323, 0.009],
        [-0.201, y, 0.323, 0.007],
        [-0.191, y, 0.306, 0.004],
      ],
      i === 2 ? brass : bronze,
      staff,
      4,
    )
  }
  // The second hand opens like a fan.
  gem(free, 0.264, 0.66, 0.212, 0.036, 0.027, 0.059, shadow, bronze)
  for (let i = 0; i < 5; i++) {
    const t = (i - 2) / 2
    const dx = 0.259 + 0.043 * t,
      z = 0.309 - 0.037 * t * t
    wire(
      [
        [dx, 0.654, 0.23, 0.009],
        [dx + 0.014 * t, 0.679, z - 0.017, 0.009],
        [dx + 0.016 * t, 0.694, z, 0.006, brass],
        [dx + 0.019 * t, 0.728 - 0.017 * t * t, z + 0.003, 0.001, flame],
      ],
      shadow,
      free,
      4,
    )
  }

  // The hood is lofted along the head axis. Its beaked outer lip
  // doubles back into a concave black aperture, hollow even in profile.
  const hood = [
    [-0.174, 0.933, 0.001, 0.002, shadow],
    [-0.097, 0.907, 0.052, 0.062, silk],
    [-0.058, 0.86, 0.081, 0.119, silk],
    [-0.01, 0.856, 0.092, 0.144, silk],
    [0.055, 0.844, 0.088, 0.126, shadow],
    [0.1, 0.837, 0.081, 0.119, silk],
    [0.118, 0.837, 0.077, 0.118, bronze],
    [0.124, 0.838, 0.073, 0.111, brass],
    [0.122, 0.837, 0.068, 0.102, shadow],
    [0.089, 0.837, 0.061, 0.093, dark],
    [0.065, 0.837, 0.048, 0.078, dark],
    [0.085, 0.837, 0, 0, dark],
  ]
  if (name === 'Amethyst') {
    // Bent witch's peak, narrow opposite folds.
    hood[0] = [-0.163, 1.112, 0, 0, brass]
    hood[1] = [-0.104, 1.054, 0.039, 0.064, silk]
    hood[2] = [-0.071, 0.943, 0.075, 0.141, silk]
    hood[3] = [-0.01, 0.865, 0.094, 0.173, silk]
  } else if (name === 'Tempest') {
    hood[0] = [-0.26, 0.921, 0, 0, sash]
    hood[1] = [-0.148, 0.908, 0.052, 0.062, silk]
  } else if (name === 'Thorn') {
    hood[0] = [-0.141, 1.03, 0, 0, shadow]
    hood[1] = [-0.09, 0.947, 0.048, 0.08, silk]
  } else if (court.points) {
    hood[0] = [-0.11, 0.89, 0.003, 0.01, shadow]
    hood[1] = [-0.092, 0.894, 0.062, 0.071, silk]
  }
  grid(lite ? 16 : 36, hood.length - 1, (u, v, i, j) => {
    const [z, y, w, h, c] = hood[j],
      a = u * tau
    const r = cos(a),
      tip = max(0, r) ** 9
    const arch = 1 - 0.32 * tip + 0.14 * max(0, -r)
    const front = clamp((j - 3) / 4)
    const wrinkle = 0.005 * sin(a * 6 + v * 6) * sin(a) ** 2
    return point(
      (w * arch + wrinkle) * sin(a),
      y + h * r + 0.009 * abs(sin(a)) * r,
      z + front * (0.03 * tip - 0.047 * max(0, -r) ** 2),
      shade(c, 0.59 + 0.3 * r + 0.15 * cos(6 * a)),
      head,
    )
  })
  for (const s of [-1, 1]) {
    wire(
      [
        [0.007 * s, 0.856, 0.098, 0.001],
        [0.022 * s, 0.86, 0.098, 0.008, star],
        [0.04 * s, 0.87, 0.095, 0.002],
      ],
      flame,
      head,
      6,
    )
    if (!court.points) {
      // A pair of etched points in one crown, swept quills on the other.
      const crest = amber
        ? [
            [0.065, 0.873, 0.06, 0.017],
            [0.09, 0.931, 0.059, 0.017],
            [0.105, 0.977, 0.014, 0.011],
            [0.101, 1, -0.081, 0],
          ]
        : [
            [0.067, 0.867, 0.059, 0.014],
            [0.093, 0.91, -0.009, 0.011],
            [0.108, 0.948, -0.083, 0.009],
            [0.134, 0.961, -0.162, 0],
          ]
      wire(
        crest.map(([x, y, z, r]) => [s * x, y, z, r]),
        brass,
        head,
      )
      if (!lite) {
        const [x, y, z] = crest[1]
        wire(
          [
            [s * x, y, z, 0.01],
            [s * 0.12, 0.935, -0.052, 0.009, brass],
            [s * 0.144, amber ? 0.964 : 0.93, -0.142, 0.002],
          ],
          bronze,
          head,
        )
      }
    }
    wire(
      [
        [0, 0.945, 0.148, 0.003],
        [s * 0.047, 0.92, 0.124, 0.006],
        [s * 0.073, 0.89, 0.088, 0.005],
        [s * 0.081, 0.864, 0.045, 0.003],
      ],
      bronze,
      head,
    )
    if (!lite) {
      wire(
        [
          [s * 0.076, 0.87, 0.064, 0.005],
          [s * 0.084, 0.828, 0.059, 0.003],
          [s * 0.091, 0.809, 0.062, 0],
        ],
        brass,
        head,
      )
      gem(head, s * 0.091, 0.808, 0.062, 0.006, 0.014, 0.006, flame, star)
    }
  }
  gem(head, 0, 0.945, 0.151, 0.012, 0.021, 0.009, flame, star)

  // Layered cowl, belt and a faceted clasp.
  for (const [y, w, d, h] of [
    [0.465, 0.091, 0.076, 0.028],
    [0.743, 0.168, 0.109, 0.046],
  ]) {
    grid(lite ? 18 : 36, 5, (u, v, i, j) => {
      const a = u * tau,
        r = 1 + 0.031 * sin(a * 7 + v * 9)
      const dy = y > 0.6 ? -0.065 * max(0, cos(a)) ** 3 : 0.013 * sin(a)
      const c = j === 0 || j === 5 ? brass : j === 1 ? bronze : j === 3 ? sash : shadow
      return point(w * sin(a) * r, y + dy + h * (v - 0.5) * 1.56, d * cos(a) * r, c, spine)
    })
  }
  for (const [y, z, r] of [
    [0.68, 0.116, 0.031],
    [0.468, 0.085, 0.022],
  ]) {
    gem(spine, 0, y, z, r, r * 1.37, 0.012, bronze, brass)
    gem(spine, 0, y, z + 0.011, r * 0.61, r * 0.92, 0.009, flame, star)
  }
  if (!lite)
    for (const side of [-1, 1]) {
      wire(
        [
          [side * 0.104, 0.711, 0.085, 0.003],
          [side * 0.07, 0.661, 0.1, 0.003],
          [0, 0.625, 0.109, 0.003],
        ],
        brass,
        spine,
        4,
      )
      for (let j = 0; j < 3; j++)
        gem(spine, side * (0.027 + 0.02 * j), 0.643 + j * 0.012, 0.11, 0.005, 0.013, 0.005, brass)
    }

  // An armillary cage around the focus. Each tine is tapered at both
  // ends, with a break above the crystal where the flock emerges.
  wire(
    [
      [-0.212, 0.02, 0.185, 0.001],
      [-0.212, 0.078, 0.197, 0.013, brass],
      [-0.212, 0.109, 0.201, 0.009],
      [-0.212, 0.602, 0.29, 0.01],
      [-0.212, 0.708, 0.309, 0.011, brass],
      [-0.212, 0.846, 0.334, 0.013],
      [-0.212, 0.868, 0.34, 0.024, brass],
      [-0.212, 0.898, 0.345, 0.008],
    ],
    bronze,
    rod,
  )
  const { x, y, z } = tipAt
  for (const s of [-1, 1]) {
    const arc = [
      [x, y - 0.087, z - 0.016, 0.015],
      [x + s * 0.031, y - 0.064, z, 0.011],
      [x + s * 0.053, y - 0.019, z, 0.008],
      [x + s * 0.05, y + 0.015, z, 0.006],
      [x + s * 0.032, y + 0.046, z, 0.001, flame],
    ]
    wire(arc, brass, rod)
    wire(
      arc.map(([a, b, c, r]) => [x + 0.14 * (a - x), b, c + (a - x), r * 0.76]),
      bronze,
      rod,
    )
  }
  gem(rod, x, y, z, 0.027, 0.043, 0.026, flame, star)
  if (court.points)
    regalia(name, lite, { grid, wire, gem }, joints, { flame, star, silk, brass, bronze, shadow, sash })
  return weave(grids)
}

// Count first so the template writes directly to the final typed arrays.
// Each vertex can blend two longitudinal and two transverse cloth joints.
function weave(grids) {
  let vertices = 0,
    indices = 0
  for (const { n, m } of grids) {
    vertices += (n + 1) * (m + 1)
    indices += n * m * 6
  }
  const pos = new Float32Array(3 * vertices),
    colors = new Float32Array(3 * vertices)
  const skin = new Uint16Array(4 * vertices),
    weights = new Float32Array(4 * vertices)
  const faces = new Uint16Array(indices)
  let k = 0,
    offset = 0
  for (const { n, m, sample } of grids) {
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++, k++) {
        const [x, y, z, color, a, b, t, c, f, d] = sample(i / n, j / m, i, j)
        const p = k * 3,
          q = k * 4
        pos[p] = x
        pos[p + 1] = y
        pos[p + 2] = z
        color.toArray(colors, p)
        skin[q] = a
        skin[q + 1] = b
        skin[q + 2] = c
        skin[q + 3] = d
        weights[q] = (1 - t) * (1 - f)
        weights[q + 1] = t * (1 - f)
        weights[q + 2] = (1 - t) * f
        weights[q + 3] = t * f
        if (!i || !j) continue
        faces[offset++] = k - n - 2
        faces[offset++] = k - n - 1
        faces[offset++] = k
        faces[offset++] = k
        faces[offset++] = k - 1
        faces[offset++] = k - n - 2
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  geo.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
  geo.setAttribute('skinIndex', new T.BufferAttribute(skin, 4))
  geo.setIndex(new T.BufferAttribute(faces, 1))
  return geo
}

export function createWizard(index, variantIndex = 0) {
  const variant = Number.isInteger(variantIndex) ? variantIndex : 0
  const court = index ? (courts[variant] ?? courts[0]) : frost
  const root = new T.Group(),
    tip = V()
  const joints = rig()
  const { bones, spine, head, staff, rod, free, cape } = joints
  root.add(bones[0])
  root.updateMatrixWorld(true)
  const skeleton = new T.Skeleton(bones)
  // Mirror the rig after binding so that the opposite hand carries
  // the staff. The casting socket follows the same reflection.
  if (index) bones[0].scale.x = -1
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })
  material.userData.nightLit = true
  const robes = [false, true].map((lite) => {
    const mesh = new T.SkinnedMesh(tailor(court, joints, lite), material)
    mesh.name = court.name + ' · ' + (lite ? 'distant' : 'embroidered') + ' robes'
    mesh.bind(skeleton, new T.Matrix4())
    root.add(mesh)
    return mesh
  })
  const update = (time, charge = 0, cast = 0, hit = 0, lite = false) => {
    const t = time + index * 4.8
    robes[0].visible = !lite
    robes[1].visible = !!lite
    bones[spine].rotation.set(
      0.021 * sin(2 * t) + 0.23 * cast - 0.15 * charge - 0.38 * hit,
      0.14 * charge - 0.22 * cast + 0.07 * sin(t),
      -0.07 * hit + 0.03 * cos(t),
    )
    bones[head].rotation.set(
      0.026 + 0.064 * sin(t * 1.4) - 0.08 * cast + 0.094 * hit,
      0.093 * sin(t * 1.63) - 0.21 * charge + 0.17 * cast,
      -0.06 * charge,
    )
    bones[staff].rotation.set(
      0.05 * sin(1.7 * t) - 0.29 * charge - 0.23 * cast + 0.32 * hit,
      -0.12 * charge + 0.15 * cast,
      -0.076 * sin(t),
    )
    bones[rod].rotation.x = 0.07 * sin(t) - 0.106 * charge + 0.937 * cast - 0.16 * hit
    bones[free].rotation.set(
      -0.13 + 0.17 * sin(t * 1.72) - 0.81 * charge - 0.29 * cast + 0.62 * hit,
      0.39 * charge - 0.69 * cast,
      0.34 * cast - 0.18 * charge,
    )
    for (let i = 0; i < cape.length; i++) {
      const [a, b] = cape[i],
        phase = 3.85 * t + 0.93 * i
      bones[a].rotation.set(
        0.11 + 0.086 * sin(phase) + 0.21 * charge + 0.12 * hit,
        0.094 * cos(t * 2.7 + 0.54 * i),
        0.07 * sin(phase * 0.66),
      )
      bones[b].rotation.set(
        0.14 + 0.18 * sin(phase - 1.94) + 0.27 * cast,
        0.127 * cos(t * 3.8 - 1.5 + i),
        0.09 * cos(phase - 2),
      )
    }
    // Keep a root-relative socket even when the parent has not yet
    // updated its world matrix. Rigid grip weights use this exact chain.
    tip.copy(tipAt).sub(gripAt)
    for (let b = bones[rod]; b !== root; b = b.parent)
      tip.multiply(b.scale).applyQuaternion(b.quaternion).add(b.position)
  }
  update(0)
  // Detached rivals leave World.dispose's traversal. Geometry disposal
  // also drops the WebGPU vertex, index and bone buffers in gpu-mesh.js.
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    root.removeFromParent()
    for (const mesh of robes) mesh.geometry.dispose()
    skeleton.dispose()
    material.dispose()
  }
  return { root, tip, update, dispose }
}

// Small solid ornaments use the same vertex stream and skeleton as the
// clothing. The large negative spaces separate the crowns even in Lite.
function regalia(
  name,
  lite,
  { grid, wire, gem },
  { head, spine, rod },
  { flame, star, silk, brass, bronze, shadow, sash },
) {
  // Radiating points vary in length along the halo, with a raised spine
  // graded from bronze to white. The dark backing remains open for Sol.
  if (name === 'Sol' || name === 'Eclipse') {
    const moon = name === 'Eclipse'
    const radius = moon ? 0.216 : 0.154,
      z = -0.121,
      center = 0.902
    const ring = (r, w, c) => {
      grid(lite ? 32 : 52, 2, (u, v, i, j) =>
        point(
          (r + w * v) * sin(tau * u),
          center + (r + w * v) * cos(tau * u),
          z - 0.024 * cos(tau * u),
          j === 1 ? c : bronze,
          head,
        ),
      )
    }
    if (moon) {
      // Crescent cut by an offset black disc. The underside tapers into
      // the mantle and the two high tips remain visible over the hood.
      grid(lite ? 32 : 52, 3, (u, v, i, j) => {
        const t = tau * u
        const r = radius * (1 - v) + 0.163 * v
        const c = j === 0 ? brass : j === 1 ? star : j === 2 ? silk : shadow
        return point(r * sin(t), center + r * cos(t) - 0.044 * v, z - 0.024 * cos(t), c, head)
      })
      ring(0.218, 0.009, flame)
    } else {
      ring(radius - 0.018, 0.017, brass)
      if (!lite) ring(radius - 0.038, 0.008, star)
    }
    const n = moon ? 7 : 19
    for (let k = 0; k < n; k++) {
      const a = lerp(-1.91, 1.91, k / (n - 1)),
        len = moon ? 0.046 : k % 2 ? 0.104 : 0.054
      grid(2, 2, (u, v, i) => {
        const t = a + (u - 0.5) * (1 - v) * 0.112,
          r = radius - 0.008 + len * v
        return point(
          r * sin(t),
          center + r * cos(t),
          z - 0.024 * cos(t) + (i === 1 ? 0.012 : 0),
          i === 1 ? star : i === 2 ? bronze : flame,
          head,
        )
      })
    }
  }

  // Long, dark, forward beak. Its fluting avoids occluding either eye.
  if (name === 'Thorn') {
    grid(6, 4, (u, v, i) => {
      const width = 0.047 * (1 - v) ** 0.78
      return point(
        (2 * u - 1) * width,
        0.847 - 0.073 * v * v - 0.024 * abs(2 * u - 1) * (1 - v),
        0.108 + 0.111 * v - 0.024 * (1 - v) * abs(2 * u - 1),
        i === 3 ? flame : i === 2 || i === 4 ? shadow : bronze,
        head,
      )
    })
  }

  for (const side of [-1, 1]) {
    const plume = (path, c = brass) =>
      wire(
        path.map(([x, y, z, r, shade]) => [side * x, y, z, r, shade]),
        c,
        head,
        lite ? 4 : 5,
      )
    if (name === 'Amethyst') {
      // Faceted crystals, tipped in light, grow outwards from the temples.
      for (let i = 0; i < 3; i++) {
        const h = 0.127 - 0.023 * i
        plume([
          [0.066, 0.874, 0.061 - i * 0.027, 0.009, bronze],
          [0.09 + 0.017 * i, 0.886 + h * 0.25, 0.032 - i * 0.053, 0.018, sash],
          [0.098 + 0.023 * i, 0.888 + h * 0.47, 0.021 - i * 0.071, 0.021, flame],
          [0.117 + 0.035 * i, 0.89 + h, -0.04 - i * 0.091, 0, star],
        ])
      }
      if (!lite) gem(head, side * 0.103, 0.86, 0.045, 0.008, 0.024, 0.011, flame, star)
    } else if (name === 'Verdigris') {
      // Weathered forked antlers. Tines share true branch knots and
      // bear small gilt leaves on the close model.
      plume(
        [
          [0.066, 0.878, 0.062, 0.012],
          [0.102, 0.909, 0.032, 0.018],
          [0.143, 0.981, -0.008, 0.015],
          [0.221, 1.008, -0.051, 0.011],
          [0.246, 1.053, -0.073, 0.008],
          [0.244, 1.132, -0.104, 0],
        ],
        bronze,
      )
      plume([
        [0.143, 0.981, -0.008, 0.012, bronze],
        [0.138, 1.056, 0.036, 0.009],
        [0.154, 1.088, 0.058, 0.005],
        [0.148, 1.126, 0.092, 0],
      ])
      plume([
        [0.221, 1.008, -0.051, 0.009, bronze],
        [0.198, 1.068, -0.13, 0.007],
        [0.173, 1.099, -0.15, 0],
      ])
      plume([
        [0.246, 1.053, -0.073, 0.007, bronze],
        [0.281, 1.095, -0.042, 0],
      ])
      if (!lite) {
        plume(
          [
            [0.139, 1.054, 0.036, 0.004],
            [0.171, 1.05, 0.042, 0.013, flame],
            [0.199, 1.054, 0.048, 0],
          ],
          silk,
        )
        plume(
          [
            [0.196, 1.065, -0.129, 0.004],
            [0.207, 1.082, -0.172, 0.013, flame],
            [0.202, 1.096, -0.218, 0],
          ],
          silk,
        )
      }
    } else if (name === 'Thorn') {
      for (let i = 0; i < 3; i++) {
        const r = 0.039 * i
        plume([
          [0.077, 0.862 + r, 0.042 - r, 0.014, bronze],
          [0.137, 0.899 + r, -0.018 - r, 0.018, sash],
          [0.172 - r, 0.97 + r, -0.042 - r, 0.012, brass],
          [0.154 - r, 1.031 + r, 0.016 - r * 1.4, 0, flame],
        ])
      }
      if (!lite)
        plume(
          [
            [0.077, 0.868, 0.055, 0.009],
            [0.125, 0.928, 0.105, 0],
          ],
          flame,
        )
    } else if (name === 'Tempest') {
      // Swept flight feathers with a silver rachis and layered barbs.
      for (let k = 0; k < 5; k++) {
        grid(4, 4, (u, v, i) => {
          const angle = 1.05 - 0.201 * k
          const r = (0.213 + 0.037 * sin(k * 0.8)) * v,
            d = (u - 0.5) * 0.106 * (1 - v * v)
          const c = i === 2 ? star : i === 1 ? flame : i === 0 ? shadow : silk
          return point(
            side * (0.072 + 0.133 * v - 0.011 * k) + side * 0.008 * sin(PI * u),
            0.877 + r * sin(angle) + d * cos(angle),
            0.051 - r * cos(angle) + d * sin(angle),
            c,
            head,
          )
        })
      }
    } else if (name === 'Sol') {
      plume(
        [
          [0.049, 0.915, 0.119, 0.011, bronze],
          [0.103, 0.919, 0.07, 0.014],
          [0.132, 0.913, 0.012, 0.01],
          [0.15, 0.877, -0.065, 0.004],
        ],
        brass,
      )
      gem(head, side * 0.114, 0.913, 0.056, 0.015, 0.031, 0.016, sash, star)
    } else if (name === 'Eclipse') {
      // Long pendant crescent, high ivory collar and narrow dark veil.
      plume([
        [0.062, 0.926, 0.064, 0.017, shadow],
        [0.104, 0.895, 0.027, 0.021, brass],
        [0.117, 0.833, 0.039, 0.014, silk],
        [0.108, 0.777, 0.077, 0, brass],
      ])
      grid(4, 4, (u, v, i) => {
        const c = i === 0 ? brass : i === 4 ? bronze : shadow
        return point(
          side * (0.082 + 0.102 * v + 0.043 * u),
          0.729 + 0.17 * v - 0.063 * u,
          0.044 - 0.183 * v - 0.016 * u + 0.023 * sin(PI * u),
          c,
          spine,
        )
      })
    }
    // Small crests around the staff crystal repeat the headpiece's
    // silhouette without changing the local point used by magic effects.
    const { x, y, z } = tipAt
    const wing = name === 'Tempest' || name === 'Thorn'
    wire(
      [
        [x + side * 0.041, y - 0.037, z, 0.006, bronze],
        [x + side * (wing ? 0.071 : 0.063), y - 0.017, z - 0.006, 0.014, flame],
        [x + side * (wing ? 0.097 : 0.06), y + 0.049, z - 0.029, 0, star],
      ],
      brass,
      rod,
      4,
    )
  }
}
