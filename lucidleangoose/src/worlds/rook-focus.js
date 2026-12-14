import * as T from 'three'

// All distances are in XR metres. The crystal sits on the controller ray,
// independent of the handedness or roll of the hand that holds it.
const { PI, sin, cos } = Math
const tau = 2 * PI
const tipZ = -0.36
const unit = (n) => Math.max(0, Math.min(1, n))
const black = 0x08152a,
  slate = 0x233656,
  bronze = 0x76502c,
  gold = 0xf2bd6b
const ice = 0x61defb,
  silver = 0xe2fdff
const polar = (r, a, z) => [r * cos(a), r * sin(a), z]

function luminous(material) {
  material.fog = false
  material.userData.nightLit = true
  return material
}

// Batch all stationary metalwork into one draw. The metal facets are tinted
// in local space so small engraved details remain readable above a dark roof.
function batch() {
  const xyz = [],
    colors = [],
    indices = []
  const ink = new T.Color()
  function point(x, color, light = 1) {
    const id = xyz.length / 3
    xyz.push(...x)
    ink.setHex(color).multiplyScalar(light).toArray(colors, colors.length)
    return id
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d)
  }
  function shell(profile, sides = 10, x = 0, y = 0) {
    for (let k = 1; k < profile.length; k++) {
      const [z, r, color] = profile[k - 1]
      const [end, radius, tint] = profile[k]
      for (let j = 0; j < sides; j++) {
        const a = (tau * j) / sides,
          b = (tau * (j + 1)) / sides
        const shade = 0.69 + 0.34 * sin(a) + 0.18 * cos(3 * a) + 0.16 * sin(5 * a)
        const vertex = (w, angle, h, c, v) =>
          point([x + w * cos(angle), y + w * sin(angle), h], c, shade * v)
        const lo = vertex(r, a, z, color, 1)
        const high = vertex(radius, b, end, tint, 0.88)
        if (r > 0) indices.push(lo, vertex(r, b, z, color, 0.86), high)
        if (radius > 0) indices.push(lo, high, vertex(radius, a, end, tint, 1))
      }
    }
  }
  function finish(name, transparent = false) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    const m = new T.Mesh(
      geo,
      luminous(
        new T.MeshBasicMaterial({
          vertexColors: true,
          side: T.DoubleSide,
          transparent,
          depthWrite: !transparent,
          blending: transparent ? T.AdditiveBlending : T.NormalBlending,
        }),
      ),
    )
    m.name = name
    return m
  }
  return { shell, point, quad, finish }
}

function handle() {
  const b = batch()
  b.shell([
    [0.077, 0, slate],
    [0.065, 0.02, bronze],
    [0.06, 0.021, gold],
    [0.055, 0.016, slate],
    [0.035, 0.015, black],
    [-0.06, 0.015, slate],
    [-0.071, 0.019, gold],
    [-0.077, 0.02, bronze],
    [-0.082, 0.015, black],
    [-0.22, 0.009, slate],
    [-0.223, 0.011, gold],
    [-0.231, 0.012, bronze],
    [-0.244, 0.009, slate],
    [-0.278, 0.013, black],
    [-0.288, 0.016, gold],
    [-0.291, 0.018, bronze],
    [-0.296, 0.019, gold],
    [-0.301, 0.016, slate],
    [-0.313, 0.008, ice],
    [-0.315, 0, silver],
  ])
  // Raised double gold bindings over the dark fluted shaft.
  for (const z of [0.044, -0.093, -0.102, -0.204, -0.261, -0.268]) {
    const r = z < -0.25 ? 0.013 : z < -0.2 ? 0.0108 : 0.0158
    b.shell([
      [z + 0.003, r - 0.001, bronze],
      [z, r + 0.001, gold],
      [z - 0.002, r - 0.001, bronze],
    ])
  }
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    for (const sign of [-1, 1]) {
      let last
      for (let j = 0; j <= 14; j++) {
        const t = j / 14
        const z = -0.103 - t * 0.102,
          r = 0.0152 - 0.0049 * t
        const angle = a + sign * t * tau * 0.2
        const p = b.point(polar(r, angle - 0.056, z), sign < 0 ? bronze : ice)
        const q = b.point(polar(r, angle + 0.056, z), sign < 0 ? gold : silver)
        if (last) b.quad(...last, q, p)
        last = [p, q]
      }
    }
    // Five sweeping rook feathers curl over the setting. A sharp silver
    // ridge separates the cool enamel from the gilded outside of each barb.
    for (let j = 0; j < 3; j++) {
      const angle = a - 0.3 + j * 0.28,
        len = 0.049 + 0.02 * j
      const base = b.point(polar(0.015, angle - 0.09, -0.289), bronze)
      const l = b.point(polar(0.032, angle - 0.23, -0.308), slate)
      const r = b.point(polar(0.033, angle + 0.24, -0.311), bronze)
      const ridge = b.point(polar(0.037, angle, -0.312), j === 2 ? ice : gold)
      const tip = b.point(polar(0.034 + 0.006 * j, angle + 0.32, -0.29 - len), j === 2 ? silver : gold)
      b.quad(base, l, tip, ridge)
      b.quad(base, ridge, tip, r)
    }
  }
  return b.finish('Rook · obsidian and gilt feathers')
}

function shield() {
  const b = batch()
  function stroke(a, r, c, s, width, hue, glint = hue) {
    const p = polar(r, a, 0),
      q = polar(s, c, 0)
    const angle = Math.atan2(q[1] - p[1], q[0] - p[0])
    const dx = width * sin(angle),
      dy = -width * cos(angle)
    const side = (v, n, tint) => b.point([v[0] + dx * n, v[1] + dy * n, 0], tint)
    b.quad(side(p, 1, hue), side(p, -1, hue), side(q, -1, glint), side(q, 1, glint))
  }
  const step = tau / 120
  for (let j = 0; j < 120; j++) {
    const a = j * step
    stroke(a, 0.135, a + step, 0.135, 0.001, ice)
    if (j % 10 < 8) stroke(a, 0.154, a + step, 0.154, 0.00058, gold)
    if (!(j % 2)) stroke(a, 0.14, a, j % 10 === 0 ? 0.162 : 0.147, 0.00086, silver)
    if (!(j % 10)) {
      // Diamond keys and interwoven feather vanes leave the target visible.
      for (const s of [-1, 1]) {
        stroke(a, 0.136, a + s * step, 0.12, 0.0014, ice, silver)
        stroke(a + s * step, 0.12, a, 0.097, 0.00094, silver, ice)
        stroke(a, 0.112, a + s * 0.23, 0.084, 0.00075, ice, slate)
        stroke(a + s * 0.23, 0.084, a + s * 0.524, 0.128, 0.00062, slate, ice)
      }
    }
  }
  const m = b.finish('Rook · protective circle', true)
  m.position.z = -0.46
  return m
}

function mist() {
  const n = 48,
    pixels = new Uint8Array(n * n * 4)
  for (let j = 0; j < n * n; j++) {
    const r2 = (((j % n) + 0.5) / n - 0.5) ** 2 + ((Math.floor(j / n) + 0.5) / n - 0.5) ** 2
    pixels.set([255, 255, 255, 255 * Math.exp(-23 * r2)], j * 4)
  }
  const map = new T.DataTexture(pixels, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const glow = new T.Sprite(
    luminous(
      new T.SpriteMaterial({
        map,
        opacity: 0.3,
        color: ice,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  )
  // The mesh renderer owns draw buffers per geometry. Give the glow its own
  // quad so retiring one controller releases them independently of the other.
  glow.geometry = glow.geometry.clone()
  glow.position.z = tipZ + 0.018
  glow.name = 'Rook · crystal glow'
  return glow
}

export function createFocus() {
  const root = new T.Group(),
    tip = new T.Vector3(0, 0, tipZ)
  root.name = 'Rook · casting focus'
  const b = batch()
  b.shell(
    [
      [0.041, 0, 0x2469a7],
      [0.012, 0.016, ice],
      [-0.006, 0.014, silver],
      [-0.046, 0, 0x55b3ff],
    ],
    7,
  )
  const crystal = b.finish('Rook · star crystal')
  crystal.position.copy(tip)
  const chips = batch()
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7,
      r = 0.032 + 0.007 * sin(a * 3)
    const z = 0.008 * cos(a * 2)
    chips.shell(
      [
        [z + 0.015, 0, slate],
        [z, 0.0042, i % 2 ? ice : gold],
        [z - 0.019, 0, silver],
      ],
      4,
      r * cos(a),
      r * sin(a),
    )
  }
  const shards = chips.finish('Rook · orbiting splinters')
  const glow = mist(),
    wardRing = shield()
  const particles = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    luminous(
      new T.MeshBasicMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
    42,
  )
  particles.name = 'Rook · gathering motes'
  particles.frustumCulled = false
  const color = new T.Color()
  for (let i = 0; i < 42; i++)
    particles.setColorAt(i, color.setHex(i % 7 === 0 ? gold : i % 3 === 0 ? ice : silver))
  root.add(handle(), crystal, shards, glow, particles, wardRing)
  const matrix = new T.Matrix4()
  function update(charge = 0, ward = 0, flash = 0, time = 0, lite = false) {
    const power = unit(charge),
      guard = unit(ward),
      release = unit(flash)
    const energy = power + 0.62 * release
    crystal.rotation.z = time * 1.37
    crystal.scale.setScalar(1 + 0.2 * energy)
    crystal.material.color.setScalar(0.78 + 0.38 * energy)
    shards.rotation.z = 1.8 * time + 4 * power
    shards.position.z = tipZ - 0.019 * energy + 0.003 * sin(4 * time)
    const orbit = 1 + 0.84 * energy
    shards.scale.set(orbit, orbit, 0.93 + 0.35 * power)
    glow.material.opacity = 0.16 + 0.23 * power + 0.28 * release
    glow.scale.setScalar(0.108 + 0.08 * energy)
    wardRing.visible = guard > 0.005
    wardRing.material.opacity = guard * (0.62 + 0.06 * sin(5 * time))
    wardRing.rotation.z = time * 0.37
    wardRing.scale.setScalar(0.66 + 0.34 * guard)
    particles.visible = energy > 0.005
    if (!particles.visible) return
    particles.count = lite ? 18 : 42
    particles.material.opacity = unit(energy)
    for (let i = 0; i < particles.count; i++) {
      const t = (i * 0.61803398875 + time * (0.79 + 0.034 * (i % 8))) % 1
      const a = i * 2.4 + t * 5.3 + time * 3
      const r = 0.018 + 0.084 * (1 - t) * power + 0.113 * t * release
      const size = 0.0017 * sin(PI * t)
      const z = tipZ + 0.14 * (1 - t) - 0.031 - 0.18 * release * t
      matrix.makeScale(size, size, size * (1.55 + release * 4)).setPosition(r * cos(a), r * sin(a), z)
      particles.setMatrixAt(i, matrix)
    }
    particles.instanceMatrix.needsUpdate = true
  }
  update()
  function dispose() {
    for (const child of root.children) {
      child.geometry.dispose()
      child.material.map?.dispose()
      child.material.dispose()
    }
    particles.dispose()
  }
  return { root, tip, update, dispose }
}
