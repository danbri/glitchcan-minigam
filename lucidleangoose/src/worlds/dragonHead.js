import * as THREE from 'three'

const { sin, cos, PI, pow, max, min, abs } = Math
const V = (...p) => new THREE.Vector3(...p)
const C = (hex) => new THREE.Color(hex)
const clamp = (x) => max(0, min(1, x))
const mix = THREE.MathUtils.lerp

// Profiles run from the neck to the tip of the rostrum. The fourth column
// describes the scalloped lip line and anchors both the gums and the teeth.
const maxilla = [
  [-1.03, 0.05, 0.18, -0.2],
  [-0.86, 0.62, 0.61, -0.45],
  [-0.46, 0.88, 0.76, -0.48],
  [-0.07, 0.964, 0.746, -0.375],
  [0.16, 0.913, 0.665, -0.278],
  [0.42, 0.744, 0.558, -0.21],
  [0.64, 0.56, 0.412, -0.228],
  [0.82, 0.509, 0.32, -0.259],
  [1.04, 0.462, 0.209, -0.294],
  [1.25, 0.45, 0.169, -0.313],
  [1.43, 0.482, 0.143, -0.263],
  [1.63, 0.5, 0.144, -0.243],
  [1.81, 0.42, 0.107, -0.282],
  [1.947, 0.232, -0.004, -0.331],
  [2.03, 0.015, -0.202, -0.431],
]
const mandible = [
  [-0.7, 0.03, -0.43, -0.38],
  [-0.44, 0.66, -0.632, -0.234],
  [-0.11, 0.826, -0.684, -0.246],
  [0.22, 0.806, -0.597, -0.353],
  [0.47, 0.651, -0.596, -0.402],
  [0.71, 0.498, -0.61, -0.408],
  [1.05, 0.398, -0.633, -0.442],
  [1.28, 0.38, -0.645, -0.481],
  [1.53, 0.411, -0.675, -0.44],
  [1.76, 0.368, -0.695, -0.412],
  [1.885, 0.245, -0.65, -0.432],
  [1.966, 0.015, -0.612, -0.478],
]

function profile(rows, z) {
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < z) i++
  const a = rows[i - 1],
    b = rows[i],
    t = clamp((z - a[0]) / (b[0] - a[0]))
  return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)]
}

function batch(group, mat, reduced) {
  const xyz = [],
    rgb = [],
    tri = [],
    uv = []
  function ring(points, colors, join = true) {
    const n = points.length,
      start = xyz.length / 3
    for (let k = 0; k < n; k++) {
      const i = start + k,
        j = start + ((k + 1) % n)
      const p = points[k]
      xyz.push(...p)
      uv.push((p.x + 0.71 * p.z) * 1.53, (p.y - 0.64 * p.z) * 1.53)
      rgb.push(...colors[k])
      if (join) tri.push(i - n, j - n, i, j - n, j, i)
    }
  }
  function finish() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3))
    geo.setIndex(tri)
    geo.computeVertexNormals()
    const mesh = new THREE.Mesh(geo, mat)
    mesh.castShadow = mesh.receiveShadow = !mat.isMeshBasicMaterial
    group.add(mesh)
  }
  return { ring, finish, reduced }
}

// Parallel-transported tapered sweeps. A displaced growth front makes each
// horn ridge run around the horn continuously, even across its tight bends.
function sweep(b, points, radii, from, to, steps = 10, n = 8, ridges = 0, flatten = 1) {
  if (b.reduced) {
    steps = max(3, Math.round(steps * 0.35))
    n = max(n < 7 ? 4 : 5, Math.round(n * 0.58))
    ridges = min(ridges, Math.floor(steps / 3))
  }
  const path = new THREE.CatmullRomCurve3(points.map((p) => V(...p)))
  let u = V(1, 0, 0)
  if (abs(path.getTangent(0).x) > 0.88) u = V(0, 1, 0)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      p = path.getPoint(t),
      d = path.getTangent(t)
    u.addScaledVector(d, -u.dot(d)).normalize()
    const v = V().crossVectors(d, u)
    const q = t * (radii.length - 1),
      k = min(radii.length - 2, Math.floor(q))
    const r = mix(radii[k], radii[k + 1], q - k)
    const base = C(from).lerp(C(to), pow(t, ridges ? 1.7 : 0.73))
    const row = [],
      colors = []
    for (let j = 0; j < n; j++) {
      const a = (2 * PI * j) / n
      const shell = ridges
        ? pow(0.5 + 0.5 * cos(2 * PI * ridges * (t + 0.17 * t * t) + 0.71 * sin(3 * a + 4 * t)), 2)
        : 0
      const striae = ridges
        ? 0.059 * cos(6 * a + 0.7 * t) + 0.023 * cos(10 * a - 5 * t)
        : 0.038 * cos(3 * a + t)
      const h = max(0.0003, r * (1 + striae - 0.123 * shell))
      row.push(
        p
          .clone()
          .addScaledVector(u, h * cos(a))
          .addScaledVector(v, h * flatten * sin(a)),
      )
      colors.push(base.clone().multiplyScalar((1 - 0.58 * shell) * (1 + 3 * striae)))
    }
    b.ring(row, colors, i > 0)
  }
}

// Interlocking osteoderms with a raised keel, a worn leading bevel and a
// darker back face. Direction is the vector from the root to the free tip.
function scute(b, origin, direction, out, width, height, shade = 1, bronze = 0.23) {
  const root = V(...origin),
    tail = V(...direction)
  const lateral = V()
    .crossVectors(V(...out), tail)
    .normalize()
  const normal = V().crossVectors(tail, lateral).normalize()
  const outline = [
    [0, 0],
    [0.12, -0.65],
    [0.37, -1],
    [0.66, -0.7],
    [1, 0],
    [0.67, 0.69],
    [0.36, 1],
    [0.115, 0.65],
  ]
  const facets = b.reduced ? outline.filter((_, i) => i !== 1 && i !== 7) : outline
  for (const [index, [scale, level, color]] of [
    [0.88, -0.56, 0x080c12],
    [1, 0, 0x14151b],
    [0.965, 0.31, 0x465561],
    [0.8, 0.57, 0x233340],
    [0.055, 0.99, 0x40515e],
  ].entries()) {
    if (b.reduced && index % 2) continue
    const row = [],
      colors = []
    for (const [t, w] of facets) {
      const h = height * (level + 0.29 * t * t - 0.27 * w * w)
      row.push(
        root
          .clone()
          .addScaledVector(tail, 0.44 + (t - 0.44) * scale)
          .addScaledVector(lateral, width * w * scale)
          .addScaledVector(normal, h),
      )
      const c = C(color)
      if (index === 2) c.lerp(C(0xc88d48), bronze * (0.4 + t * 0.55))
      if (index === 4) c.lerp(C(0xaf7b3d), bronze * 0.35)
      colors.push(c.multiplyScalar(shade * (1 - 0.24 * w)))
    }
    b.ring(row, colors, index > 0)
  }
}

function skull(b, rows) {
  const upper = rows === maxilla
  // A broad shelf on the inside leaves space for the roof of the mouth.
  const half = [
    [0, 1],
    [0.37, 0.948],
    [0.67, 0.83],
    [0.912, 0.657],
    [1, 0.39],
    [0.977, 0.18],
    [0.98, 0.045],
    [0.94, 0],
    [0.69, 0.045],
    [0.38, 0.137],
    [0, 0.167],
  ]
  const contour = half.concat(
    half
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  )
  for (const [i, [z, w, h, l]] of rows.entries()) {
    const row = [],
      colors = []
    for (const [x, y] of contour) {
      const interior = y < 0.178 && abs(x) < 0.95
      const recess = upper && z > 0.1 && z < 0.66 && abs(x) > 0.85 && y > 0.21
      row.push(V(x * w * (recess ? 0.893 : 1), mix(l, h, y), z))
      colors.push(
        C(interior ? 0x3d1015 : y < 0.09 ? 0x392323 : recess ? 0x07080c : 0x23303a).multiplyScalar(
          0.75 + 0.28 * y + 0.1 * cos(44 * x + 14 * y + 33 * z),
        ),
      )
    }
    b.ring(row, colors, i > 0)
  }
}

// A shallow domed almond with a sharp inner corner. The orbital rim, iris
// and aperture are separate surfaces so the eye can close and track prey.
function lens(b, w, h, depth, slant, outer, inner, sharp = 1) {
  const rings = b.reduced ? 2 : 5
  for (let i = 0; i <= rings; i++) {
    const r = 1 - (0.999 * i) / rings,
      row = [],
      colors = []
    for (let j = 0; j < 40; j += b.reduced ? 2 : 1) {
      const a = (j * PI) / 20,
        x = r * cos(a),
        y = r * Math.sign(sin(a)) * pow(abs(sin(a)), sharp)
      row.push(V(w * x, h * y + slant * x, depth * (1 - r * r)))
      colors.push(
        C(outer)
          .lerp(C(inner), 1 - r * r)
          .multiplyScalar(1 + 0.15 * sin(a * 19) * r),
      )
    }
    b.ring(row, colors, i > 0)
  }
}

// Seamless, deterministic grain shared by keratin and hide. Ridge noise
// supplies fine pits where the mineral layers have fractured and flaked.
function weathering() {
  const size = 256,
    data = new Uint8Array(4 * size * size)
  let seed = 32878
  const noise = Float32Array.from({ length: size * size }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  })
  function sample(x, y, n) {
    const i = Math.floor(x),
      j = Math.floor(y)
    const u = x - i,
      v = y - j
    const k = n - 1
    const a = i & k,
      b = (i + 1) & k,
      c = (j & k) * n,
      d = ((j + 1) & k) * n
    return mix(mix(noise[c + a], noise[c + b], u), mix(noise[d + a], noise[d + b], u), v)
  }
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size,
      y = Math.floor(i / size) / size
    const large = sample(x * 8, y * 8, 8),
      grain = sample(x * 32, y * 32, 32)
    const pores = sample(x * 128, y * 128, 128),
      dust = noise[i]
    const vein = clamp(1 - abs(large + 0.32 * grain + 0.127 * pores) * 8)
    const v = clamp(0.815 + 0.164 * large + 0.171 * grain + 0.171 * pores + 0.102 * dust - 0.321 * vein)
    data[4 * i] = data[4 * i + 1] = data[4 * i + 2] = Math.round(v * 255)
    data[4 * i + 3] = 255
  }
  const map = new THREE.DataTexture(data, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

function eyeGlow() {
  const n = 64
  const pixels = new Uint8Array(n * n * 4).fill(255)
  for (let i = 0; i < n * n; ++i) {
    const radius = Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 32
    pixels[4 * i + 3] = 255 * pow(clamp(1 - radius), 2.15)
  }
  const map = new THREE.DataTexture(pixels, n, n)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return new THREE.SpriteMaterial({
    color: 0xff760b,
    map,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
}

// Both resolutions use the same hierarchy, materials and mesh order. Only
// the tessellation changes so the rig can retain its pose across a swap.
export function dragonHead(reduced = false) {
  const object = new THREE.Group(),
    hinge = new THREE.Group(),
    lower = new THREE.Group(),
    mouth = new THREE.Object3D()
  object.name = 'Crown and skull'
  hinge.position.set(0, -0.306, -0.058)
  lower.position.copy(hinge.position).negate()
  hinge.add(lower)
  object.add(hinge, mouth)
  const material = (roughness, metalness) =>
    new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness, metalness })
  const lit = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const skin = material(0.52, 0.28),
    bone = material(0.4, 0.135),
    flesh = material(0.365, 0.04),
    ember = lit(),
    iris = lit()
  skin.bumpMap = skin.map = bone.bumpMap = bone.map = flesh.bumpMap = weathering()
  skin.bumpScale = 0.8
  bone.bumpScale = 0.46
  flesh.bumpScale = 0.22
  const batches = []
  function add(group, m) {
    const b = batch(group, m, reduced)
    batches.push(b)
    return b
  }
  const top = add(object, skin),
    bottom = add(lower, skin),
    ivory = add(object, bone),
    tooth = add(lower, bone)
  const heat = add(object, ember),
    gum = add(object, flesh),
    tongue = add(lower, flesh)
  skull(top, maxilla)
  skull(bottom, mandible)
  const eyes = [],
    strands = []
  const glow = eyeGlow(),
    wet = material(0.176, 0.08)
  wet.transparent = true
  wet.opacity = 0.74
  wet.depthWrite = false
  wet.forceSinglePass = true
  for (const s of [-1, 1]) {
    const mirror = ([x, y, z]) => [x * s, y, z]
    const spike = (pts, radii, ...args) => sweep(ivory, pts.map(mirror), radii, ...args)
    const plate = (o, d, n, ...args) => scute(top, mirror(o), mirror(d), mirror(n), ...args)
    const crack = (pts, size = 0.009) =>
      sweep(heat, pts.map(mirror), [0.001, size, size * 0.71, 0.001], 0xff4005, 0xff940d, 13, 5)

    // The horn roots rise from the brow and sweep back before turning up.
    spike(
      [
        [0.542, 0.439, -0.112],
        [0.821, 0.716, -0.35],
        [1.134, 0.973, -0.693],
        [1.303, 1.149, -1.062],
        [1.369, 1.348, -1.467],
        [1.331, 1.719, -1.89],
        [1.218, 2.035, -2.137],
      ],
      [0.376, 0.338, 0.283, 0.219, 0.152, 0.083, 0.001],
      0x221d1c,
      0xf4d6a1,
      111,
      24,
      19,
      0.88,
    )
    spike(
      [
        [0.707, 0.24, -0.242],
        [1.131, 0.5, -0.475],
        [1.476, 0.691, -0.971],
        [1.642, 0.944, -1.357],
      ],
      [0.224, 0.157, 0.091, 0],
      0x191a20,
      0xc8995c,
      44,
      14,
      8,
    )
    spike(
      [
        [0.392, 0.544, -0.329],
        [0.541, 0.961, -0.58],
        [0.616, 1.249, -0.996],
        [0.536, 1.418, -1.32],
      ],
      [0.198, 0.16, 0.092, 0],
      0x302c28,
      0xb08955,
      39,
      12,
      7,
    )
    for (let k = 0; k < 4; k++) {
      const y = 0.132 - k * 0.157
      spike(
        [
          [0.731, y, 0.121],
          [1.036, y - 0.014, -0.125],
          [1.421 - 0.046 * k, y + 0.021 - 0.1 * k, -0.567],
          [1.812 - k * 0.144, y + 0.25 - 0.207 * k, -0.974 + k * 0.073],
        ],
        [0.178, 0.132, 0.077, 0.001],
        0x24222a,
        0xd1ac73,
        28,
        12,
        5,
        0.76,
      )
      plate(
        [0.686, y + 0.045, 0.402],
        [0.596, -0.053 - 0.049 * k, -0.872],
        [1, 0.2, 0.46],
        0.177,
        0.113,
        1.12,
        0.44,
      )
    }

    // Superciliary ridge and overlapping temple plates
    for (let k = 0; k < 4; k++) {
      plate(
        [0.316 + 0.122 * k, 0.238 + 0.091 * k, 0.861 - 0.186 * k],
        [0.572, 0.257, -0.538],
        [0.47, 0.85, 0.87],
        0.161,
        0.122,
        1.05,
        0.33,
      )
      plate(
        [0.132 + 0.073 * k, 0.461 + 0.084 * k, 0.577 - 0.254 * k],
        [0.35, 0.374, -0.581],
        [0.28, 1, 0.3],
        0.208,
        0.097,
        1,
        0.23,
      )
    }
    sweep(
      top,
      [
        [0.339, 0.209, 0.854],
        [0.474, 0.233, 0.755],
        [0.734, 0.344, 0.544],
        [1.065, 0.571, 0.218],
        [1.253, 0.611, -0.12],
      ].map(mirror),
      [0.012, 0.087, 0.105, 0.096, 0],
      0x141218,
      0x674525,
      19,
      9,
    )
    crack(
      [
        [0.469, 0.26, 0.824],
        [0.614, 0.332, 0.723],
        [0.854, 0.449, 0.531],
        [1.046, 0.53, 0.314],
      ],
      0.013,
    )
    crack(
      [
        [0.816, 0.105, 0.535],
        [1.049, 0.111, 0.187],
        [1.238, 0.148, -0.204],
      ],
      0.011,
    )
    crack([
      [0.876, -0.035, 0.333],
      [1.08, -0.079, 0.125],
      [1.222, -0.12, -0.252],
    ])
    for (let i = 0; i < 4; i++) {
      plate(
        [0.489 + i * 0.115, 0.014 + i * 0.032, 0.724 - i * 0.127],
        [0.35, 0.065, -0.264],
        [0.58, -0.24, 0.83],
        0.091,
        0.054,
        0.93,
        0.19,
      )
    }
    // Nasal rails merge the brow into the cheek under the orbital rim.
    sweep(
      top,
      [
        [0.311, 0.164, 1.276],
        [0.384, 0.243, 0.94],
        [0.462, 0.173, 0.746],
        [0.625, 0.049, 0.612],
        [0.855, 0.064, 0.37],
      ].map(mirror),
      [0.012, 0.05, 0.082, 0.077, 0.067],
      0x1a2128,
      0x2d2421,
      21,
      9,
    )
    for (let i = 0; i < 4; i++) {
      const z = 0.764 - i * 0.165
      const [w, h, l] = profile(maxilla, z)
      for (let j = 0; j < 2; j++) {
        plate(
          [w * 0.902, l + 0.067 + j * 0.107, z],
          [i < 2 ? 0.215 : 0.169, 0.033 - 0.041 * j, -0.254],
          [1, 0.14, 0.78],
          0.103,
          0.043,
          0.96,
          0.176,
        )
      }
    }
    const orbit = new THREE.Group(),
      lid = new THREE.Group(),
      pupil = new THREE.Group()
    orbit.position.set(...mirror([0.691, 0.169, 0.627]))
    orbit.rotation.y = 0.819 * s
    orbit.scale.x = s
    object.add(orbit)
    orbit.add(lid)
    lid.add(pupil)
    lens(add(orbit, skin), 0.325, 0.162, 0.048, 0.107, 0x201818, 0x030303, 1.53)
    lens(add(lid, iris), 0.243, 0.101, 0.063, 0.077, 0xcf3000, 0xffc73c, 1.47)
    lens(add(pupil, lit()), 0.024, 0.088, 0.006, 0, 0x2c1100, 0x070303, 1.63)
    const halo = new THREE.Sprite(glow)
    halo.position.z = 0.104
    halo.scale.set(0.99, 0.65, 1)
    orbit.add(halo)
    eyes.push({ s, lid, pupil })
    const rim = add(orbit, skin)
    for (const up of [1, -1]) {
      sweep(
        rim,
        [
          [-0.289, -0.093, 0.005],
          [-0.123, -0.042 + 0.081 * up, 0.027],
          [0.052, 0.019 + 0.111 * up, 0.025],
          [0.213, 0.072 + 0.067 * up, 0.022],
          [0.306, 0.114, 0.008],
        ],
        [0.008, 0.024, up > 0 ? 0.048 : 0.025, 0.019, 0.001],
        0x211719,
        0x654831,
        15,
        7,
      )
    }

    // The muzzle widens again around the nares.
    for (let i = 0; i < 7; i++) {
      const z = 0.89 + i * 0.157,
        [w, h, l] = profile(maxilla, z)
      plate(
        [w * 0.425, h - 0.044, z],
        [0.171, 0.084, -0.262],
        [0.535, 1, 0.328],
        0.101,
        0.052,
        0.97,
        0.158,
      )
      for (let j = 0; j < 3; j++) {
        plate(
          [w * (0.788 + 0.075 * j), mix(l, h, 0.639 - 0.202 * j), z + 0.041 * (j % 2)],
          [0.108, 0.041 + 0.015 * cos(i), -0.19 - 0.035 * sin(i)],
          [1, 0.25, 0.18],
          0.079,
          0.026,
          0.7 + j * 0.08,
          0.1,
        )
      }
    }
    const nare = new THREE.Group()
    nare.position.set(...mirror([0.333, 0.026, 1.826]))
    nare.rotation.order = 'YXZ'
    nare.rotation.y = s * 0.827
    nare.rotation.x = -0.437
    nare.rotation.z = s * 0.36
    object.add(nare)
    lens(add(nare, skin), 0.146, 0.077, 0.021, 0, 0x110a08, 0x020203, 1.38)
    lens(add(nare, ember), 0.097, 0.035, 0.029, 0, 0x600700, 0xff6900, 1.42)
    sweep(
      add(nare, skin),
      [
        [-0.18, 0, -0.022],
        [-0.12, 0.069, 0.021],
        [0.014, 0.099, 0.015],
        [0.142, 0.053, 0.014],
        [0.164, -0.028, -0.034],
      ],
      [0.014, 0.039, 0.046, 0.041, 0],
      0x664733,
      0x323b43,
      15,
      8,
    )
    spike(
      [
        [0.315, 0.087, 1.631],
        [0.435, 0.215, 1.555],
        [0.481, 0.321, 1.403],
      ],
      [0.099, 0.067, 0],
      0x49382f,
      0xbe9261,
      13,
      10,
      3,
    )

    for (const upper of [true, false]) {
      const rows = upper ? maxilla : mandible,
        sign = upper ? -1 : 1
      const roots = rows.slice(4).map(([z, w, , l]) => mirror([w * 0.87, l - sign * 0.018, z]))
      sweep(
        upper ? gum : tongue,
        roots,
        [0.041, 0.049, 0.048, 0.063, 0.041, 0.008],
        0x3b1516,
        0x823525,
        29,
        9,
      )
      const lip = rows.slice(3).map(([z, w, , l]) => mirror([w * 0.963, l - sign * 0.037, z]))
      sweep(
        upper ? top : bottom,
        lip,
        [0.011, 0.046, 0.042, 0.04, 0.044, 0.008],
        0x151218,
        0x674235,
        26,
        9,
      )
      const positions = upper
        ? [
            0.409, 0.54, 0.68, 0.804, 0.922, 1.03, 1.14, 1.252, 1.355, 1.462, 1.604, 1.73, 1.826, 1.894,
            1.944, 1.976,
          ]
        : [
            0.475, 0.611, 0.749, 0.862, 0.975, 1.087, 1.196, 1.309, 1.413, 1.533, 1.674, 1.778, 1.853,
            1.903, 1.934,
          ]
      for (const [i, z] of positions.entries()) {
        const [w, , l] = profile(rows, z)
        const fang = upper ? i === 10 || i === 2 : i === 9 || i === 4
        const length =
          (upper ? 0.169 : 0.127) +
          0.021 * sin(i * 21 + s) +
          0.033 * sin(i * 4.56) +
          (fang ? (upper ? 0.266 : 0.165) : i % 4 === 0 ? 0.053 : 0)
        const radius = fang ? 0.074 : 0.043 + 0.008 * cos(i * 9)
        const x = (upper ? 0.864 : 0.822) * w
        sweep(
          upper ? ivory : tooth,
          [
            [x, l - sign * 0.054, z],
            [x + 0.011, l + sign * 0.024, z],
            [x + 0.014, l + sign * length * 0.52, z - 0.013],
            [x - 0.017, l + sign * length * 0.846, z - length * 0.155],
            [x - 0.027, l + sign * length, z - length * 0.371],
          ].map(mirror),
          [radius * 0.84, radius, radius * 0.73, radius * 0.366, 0.0004],
          0x8e5534,
          0xffedbf,
          fang ? 14 : 8,
          fang ? 11 : 7,
        )
      }
    }
    for (let i = 0; i < 11; i++) {
      const z = 0.231 + 0.145 * i,
        [w, h, l] = profile(mandible, z)
      scute(
        bottom,
        mirror([0.94 * w, mix(h, l, 0.604), z]),
        mirror([0.111, -0.081, -0.249]),
        mirror([1, -0.38, 0.19]),
        0.097,
        0.056,
        0.944,
        0.247,
      )
    }
    for (let i = 0; i < 3; i++) {
      sweep(
        tooth,
        [
          [0.676 - i * 0.053, -0.462, 0.063 + i * 0.191],
          [0.909 - i * 0.081, -0.591, 0.009 + i * 0.123],
          [1.046 - i * 0.13, -0.903, -0.316 + i * 0.074],
        ].map(mirror),
        [0.137, 0.101, 0],
        0x2c2623,
        0xc38d54,
        19,
        10,
        4,
      )
    }
    sweep(
      tooth,
      [
        [0.19, -0.561, 1.779],
        [0.211, -0.728, 1.737],
        [0.233, -0.86, 1.628],
      ].map(mirror),
      [0.117, 0.069, 0],
      0x2c2623,
      0xa97544,
      13,
      9,
      2,
    )
    // Each thread starts under a gum ridge and stays tethered to a
    // point on the moving jaw. Thinning follows the changing span.
    const thread = new THREE.Group()
    object.add(thread)
    const z = s > 0 ? 0.864 : 1.062
    const [w, , l] = profile(maxilla, z)
    const [lw, , ll] = profile(mandible, z)
    thread.position.set(s * w * 0.855, l + 0.011, z)
    const anchor = V(s * lw * 0.813, ll - 0.009, z + 0.045).sub(hinge.position)
    strands.push({ thread, anchor })
    sweep(
      add(thread, wet),
      [
        [0, 0, 0],
        [0.004, -0.32, 0.012],
        [0.001, -0.65, 0.017],
        [0, -1, 0],
      ],
      [0.024, 0.007, 0.004, 0.005, 0.008, 0.022],
      0x43212a,
      0x916158,
      14,
      5,
    )
    // Palatal rugae
    for (let k = 0; k < 9; k++) {
      const z = 0.44 + 0.128 * k,
        [w, h, l] = profile(maxilla, z)
      sweep(
        gum,
        [
          [0, mix(l, h, 0.144), z - 0.045],
          [w * 0.38, mix(l, h, 0.082), z],
          [w * 0.774, l + 0.022, z + 0.072],
        ].map(mirror),
        [0.012, 0.032, 0.007],
        0x6c2020,
        0x501419,
        8,
        6,
      )
    }
    // Each half of the tongue starts with a half-elliptic section. The
    // medial wall thins down to a groove, then opens into a tapered fork.
    for (let i = 0; i <= 38; i += reduced ? 2 : 1) {
      const t = i / 38,
        z = 0.046 + 1.678 * t
      const split = THREE.MathUtils.smoothstep(t, 0.624, 0.797)
      const tip = clamp((t - 0.797) / 0.203)
      const x0 = 0.052 * split * tip * (1 + 0.67 * sin(PI * tip))
      const y = -0.395 - 0.044 * t - 0.048 * sin(PI * t) + 0.025 * sin(PI * tip)
      const w = (0.333 - 0.203 * t) * (1 - 0.997 * tip * tip)
      const h = (0.097 - 0.039 * t) * (1 - 0.999 * tip * tip)
      const row = [],
        colors = []
      for (let j = 0; j <= 16; j += reduced ? 2 : 1) {
        const a = (PI * j) / 16,
          u = sin(a)
        const fold = 0.976 - 0.135 * pow(1 - u, 7) + 0.019 * cos(t * 41 + u * 13)
        const height = fold * cos(a) * mix(1, 1.356 * Math.sqrt(u), split)
        row.push(V(s * (x0 + w * u), y + h * height, z))
        colors.push(C(0x51101a).lerp(C(0xa6332c), t).multiplyScalar(fold))
      }
      tongue.ring(row, colors, i > 0)
    }
    sweep(
      gum,
      [
        [0.156, -0.017, 0.044],
        [0.319, -0.125, 0.326],
        [0.268, -0.148, 0.772],
        [0.191, -0.207, 1.343],
      ].map(mirror),
      [0.046, 0.071, 0.053, 0.009],
      0x741610,
      0x320c0b,
      22,
      8,
    )
    crack(
      [
        [0.932, 0.256, 0.269],
        [1.015, 0.293, 0.059],
        [1.139, 0.39, -0.18],
        [1.243, 0.486, -0.56],
      ],
      0.017,
    )
    crack(
      [
        [0.88, -0.142, 0.181],
        [1.04, -0.264, 0.128],
        [1.22, -0.318, -0.366],
      ],
      0.012,
    )
  }
  // Median nasal keel and recurved crown.
  for (let i = 0; i < 11; i++) {
    const z = 1.942 - 0.209 * i,
      [, h] = profile(maxilla, z)
    scute(
      top,
      [0, h - 0.048, z],
      [0, i < 4 ? 0.131 : 0.184, -0.412],
      [0, 1, 0.31],
      i < 5 ? 0.154 : 0.211,
      0.092,
      1.28,
      0.42,
    )
  }
  sweep(
    ivory,
    [
      [0, 0.003, 1.791],
      [0, 0.195, 1.809],
      [0, 0.322, 1.745],
      [0, 0.48, 1.564],
    ],
    [0.147, 0.11, 0.058, 0],
    0x362e29,
    0xbc8e50,
    28,
    12,
    5,
  )
  sweep(
    top,
    [
      [0, -0.061, 1.85],
      [0, -0.148, 1.972],
      [0, -0.332, 2.012],
      [0, -0.492, 1.971],
    ],
    [0.174, 0.134, 0.076, 0],
    0x19252b,
    0x8a5e3c,
    17,
    12,
  )
  for (let i = 0; i < 3; i++) {
    const z = 0.239 - 0.36 * i
    sweep(
      ivory,
      [
        [0, 0.532, z],
        [0, 0.836, z - 0.088],
        [0, 0.999 + i * 0.127, z - 0.297],
        [0, 1.104 + i * 0.17, z - 0.514 - i * 0.121],
      ],
      [0.21, 0.154, 0.08, 0],
      0x262b30,
      0xbd8c5a,
      24,
      11,
      4,
    )
  }
  const throat = new THREE.Group()
  throat.position.copy(hinge.position)
  object.add(throat)
  const cavity = add(throat, flesh),
    core = add(throat, ember)
  lens(cavity, 0.698, 0.498, 0.135, 0, 0x1e0c0c, 0x941a0e)
  // Hot central aperture seen through the pleats at the back of the
  // throat. The outside cools through orange and red into the palate.
  for (let i = 0; i <= 12; i += reduced ? 3 : 1) {
    const r = 0.001 + (0.999 * i) / 12,
      row = [],
      colors = []
    for (let j = 0; j < 40; j += reduced ? 2 : 1) {
      const a = (PI * j) / 20
      const wave = sin(7 * a + 4 * r) * 0.105 + cos(3 * a - 3 * r) * 0.076
      const q = r * (1 + wave)
      const temp = clamp(1 - r + wave * r * (1 - r))
      row.push(
        V(0.401 * q * cos(a), 0.294 * q * sin(a), 0.159 + r * (0.16 + 0.084 * wave) - 0.255 * r ** 9),
      )
      colors.push(
        C(0x3a0a09)
          .lerp(C(0xff4904), temp * temp)
          .lerp(C(0xffdb42), temp ** 6),
      )
    }
    core.ring(row, colors, i > 0)
  }
  // Pleated buccal webbing spans the angle between the jaws. Its center
  // follows the bisector of the gape as the mandible rotates.
  for (const s of [-1, 1]) {
    for (let j = 0; j <= 14; j += reduced ? 2 : 1) {
      const t = j / 14,
        y = 2 * t - 1
      const row = [],
        colors = []
      for (let k = 0; k < 16; k += reduced ? 2 : 1) {
        const a = (k * PI) / 8
        const z = 0.266 + 0.347 * cos(a) + 0.077 * y * y
        const x = 0.534 - 0.151 * z + 0.088 * sin(a) + 0.033 * y * y + 0.009 * cos(9 * y + 4 * z)
        row.push(V(s * x, 0.384 * y, z))
        colors.push(C(0x61191b).multiplyScalar(0.72 + 0.23 * cos(y * 9 + 4 * z) + 0.175 * sin(6 * a)))
      }
      cavity.ring(row, colors, j > 0)
    }
  }
  for (const b of batches) b.finish()
  const down = V(0, -1, 0),
    span = V()
  function update({ time = 0, jaw = 0, fire = 0, blink = 0, lookX = 0, lookY = 0 } = {}) {
    const angle = 0.724 * clamp(jaw)
    hinge.rotation.x = angle
    throat.rotation.x = angle * 0.5
    throat.scale.y = 0.323 + 0.633 * jaw
    mouth.position.set(0, -0.375 - 1.001 * sin(angle), 1.95)
    const flicker = 0.08 * sin(time * 21.7) + 0.044 * sin(time * 39.3)
    ember.color.setScalar(0.751 + 0.244 * sin(time * 2.1) + fire * (2.24 + flicker * 3))
    iris.color.setScalar(1.57 + 0.113 * sin(time * 3.65) + fire * 0.62)
    glow.opacity = (1 - blink) * (0.124 + 0.51 * fire + 0.082 * jaw)
    for (const { thread, anchor } of strands) {
      thread.visible = fire < 2 / 3
      span.copy(anchor).applyQuaternion(hinge.quaternion).add(hinge.position).sub(thread.position)
      const length = span.length()
      const thin = (1 - clamp(fire * 1.5)) / Math.sqrt(length * 2.4)
      thread.scale.set(thin, length, thin)
      thread.quaternion.setFromUnitVectors(down, span.normalize())
    }
    for (const { s, lid, pupil } of eyes) {
      lid.visible = blink < 0.973
      lid.scale.y = max(0.001, 1 - blink)
      pupil.position.set(0.067 * s * lookX, 0.021 * s * lookX + 0.018 * lookY, 0.064)
      pupil.scale.x = 1 - 0.425 * fire
    }
  }
  update()
  return { object, mouth, update }
}
