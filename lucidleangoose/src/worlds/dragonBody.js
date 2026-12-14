import {
  Bone,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DataTexture,
  DetachedBindMode,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  MeshStandardMaterial,
  RepeatWrapping,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Uint16BufferAttribute,
  Vector3,
} from 'three'

const { sin, cos, PI, abs, max, min, floor, pow } = Math
const clamp = (x) => max(0, min(1, x))
const v = (...xyz) => new Vector3(...xyz)
const up = v(0, 1, 0)
const ink = new Color(0x121b26),
  slate = new Color(0x283a49),
  edge = new Color(0x566170)
const bronze = new Color(0x916039),
  gold = new Color(0xce9756),
  ivory = new Color(0xf2dfb7)
const tint = (a, b, f) => a.clone().lerp(b, clamp(f))

// Tileable pitted keratin. Both colour and relief stay in the bind pose.
function patina(rand) {
  const n = 256,
    data = new Uint8Array(n * n * 4)
  const noise = new Float32Array(n * n)
  for (let d = 4; d <= n; d *= 2) {
    const lattice = Float32Array.from({ length: d * d }, rand)
    const sample = (x, y) => lattice[(x % d) + d * (y % d)]
    for (let i = 0; i < noise.length; i++) {
      const x = ((i % n) * d) / n,
        y = (floor(i / n) * d) / n,
        a = floor(x),
        b = floor(y)
      const row = (j) => sample(a, j) * (1 - x + a) + sample(a + 1, j) * (x - a)
      noise[i] += (row(b) * (1 - y + b) + row(b + 1) * (y - b) - 0.5) * 0.105
    }
  }
  // Broken angular fracture lines in the ridges. Distort the cell edges
  // with the lower octaves and leave portions of the network unbroken.
  const d = 19
  const sites = Array.from({ length: d * d }, () => [rand(), rand()])
  for (let i = 0; i < noise.length; i++) {
    const x = ((i % n) * d) / n + noise[i] * 1.06,
      y = (floor(i / n) * d) / n
    let near = 4,
      next = 4
    for (let a = floor(x) - 1; a <= floor(x) + 1; a++)
      for (let b = floor(y) - 1; b <= floor(y) + 1; b++) {
        const site = sites[((a + d) % d) + d * ((b + d) % d)]
        const dist = (x - a - site[0]) ** 2 + (y - b - site[1]) ** 2
        if (dist < near) {
          next = near
          near = dist
        } else next = min(next, dist)
      }
    const crack = clamp(1 - 9 * (next - near)) * clamp(0.65 + 3.8 * noise[(i + 14678) % noise.length])
    const k = 255 * clamp(0.857 + noise[i] * 1.68 - 0.45 * crack - (rand() < 0.012 ? 0.25 : 0))
    data.set([k, k, k, 255], 4 * i)
  }
  const tex = new DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.magFilter = LinearFilter
  tex.minFilter = LinearMipmapLinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}

// All plates, spurs and skin use the same axial weights. The moving parts
// are modeled on straight axes, so bending does not open seams in the hide.
export function dragonBody(reduced = false) {
  const object = new Group()
  object.name = 'Wyrm • axial and limb skeleton'
  let seed = 31857
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const bones = []
  function chain(n) {
    const first = bones.length
    for (let i = 0; i <= n; i++) bones.push(new Bone())
    return (t) => first + n * clamp(t)
  }
  const fixed = chain(0),
    chest = chain(0),
    cervical = chain(18),
    caudal = chain(26)
  const skeleton = new Skeleton(bones)
  const buffers = []
  function batch(material) {
    const positions = [],
      colors = [],
      indices = [],
      uv = [],
      weights = [],
      joints = []
    const add = (p, c, k, brightness = 1) => {
      positions.push(p.x, p.y, p.z)
      colors.push(c.r * brightness, c.g * brightness, c.b * brightness)
      uv.push(0.71 * p.x + 0.39 * p.y - 0.32 * p.z, 0.52 * p.z + 0.56 * p.y - 0.23 * p.x)
      const j = floor(k),
        f = k - j
      joints.push(j, Math.ceil(k), 0, 0)
      weights.push(1 - f, f, 0, 0)
    }
    function grid(m, n, emit, wrap = false) {
      const start = positions.length / 3
      const stride = wrap ? n : n + 1
      for (let i = 0; i <= m; i++)
        for (let j = 0; j < stride; j++) {
          emit(i / m, j / n, add, i, j)
          if (i < m && j < n) {
            const a = start + i * stride + j,
              b = start + i * stride + ((j + 1) % stride)
            indices.push(a, a + stride, b, b, a + stride, b + stride)
          }
        }
    }
    // Use a single vertex at each point of the small overlapping scales
    // instead of collapsing an entire row of nearly degenerate faces.
    grid.scale = (n, emit) => {
      const base = positions.length / 3
      emit(1, 0.5)
      if (reduced && n === 4) {
        // A four-face diamond retains the highlight on each small scale.
        emit(2, 0)
        emit(2, 0.5)
        emit(2, 1)
        emit(4, 0.5)
        for (let j = base + 1; j <= base + 2; j++) {
          indices.push(base, j, j + 1, j, base + 4, j + 1)
        }
        return
      }
      if (reduced) n = 2
      for (let j = 0; j <= n; j++) emit(2, j / n)
      for (let j = 0; j <= n; j++) emit(3, j / n)
      emit(4, 0.5)
      for (let j = 0; j < n; j++) {
        const a = base + 1 + j,
          b = a + n + 1
        indices.push(base, a, a + 1, a, b, a + 1, a + 1, b, b + 1, b, base + 2 * n + 3, b + 1)
      }
    }
    grid.add = add
    buffers.push(() => {
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(positions, 3))
      g.setAttribute('color', new Float32BufferAttribute(colors, 3))
      g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
      g.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4))
      g.setAttribute('skinIndex', new Uint16BufferAttribute(joints, 4))
      g.setIndex(indices)
      g.computeVertexNormals()
      const mesh = new SkinnedMesh(g, material)
      mesh.name = material.name
      mesh.castShadow = mesh.receiveShadow = true
      mesh.bindMode = DetachedBindMode
      mesh.bind(skeleton, new Matrix4())
      mesh.boundingSphere = new Sphere(v(0, 2, 0), 14)
      object.add(mesh)
    })
    return grid
  }
  const map = patina(rand)
  const mat = (name, roughness, metalness, bumpScale) =>
    new MeshStandardMaterial({
      name,
      roughness,
      metalness,
      vertexColors: true,
      bumpMap: map,
      map,
      bumpScale,
    })
  const hide = batch(mat('Obsidian scutes', 0.46, 0.23, 0.039))
  const brass = batch(mat('Oxidised ventral armour', 0.42, 0.41, 0.042))
  const horn = batch(mat('Striated horn', 0.38, 0.16, 0.021))
  const fire = new MeshStandardMaterial({
    name: 'Ember vents',
    color: 0xdd420d,
    emissive: 0xff4502,
    emissiveIntensity: 2.5,
    vertexColors: true,
  })
  const glow = batch(fire)

  // Each profile gives a curve of centres and independent half-axes.
  // Parameter increases from tip to root for limbs, and towards the head
  // on the spine. Angular zero is the dorsal line.
  function form(stations, axis, skin = fixed, detail = 16) {
    const path = new CatmullRomCurve3(
      stations.map(([x, y, z]) => v(x, y, z)),
      false,
      'catmullrom',
      0.45,
    )
    const section = new CatmullRomCurve3(
      stations.map(([, , , w, h]) => v(w, h, 0)),
      false,
      'catmullrom',
      0.45,
    )
    const x = axis === 1 ? v(-1, 0, 0) : v(1, 0, 0)
    const y = axis === 1 ? v(0, 0, 1) : v(0, 1, 0)
    function frame(t) {
      t = clamp(t)
      const p = path.getPoint(t),
        r = section.getPoint(t)
      return {
        p,
        r,
        x,
        y,
        k: skin(t),
        at: (a, d = 0) =>
          p
            .clone()
            .addScaledVector(x, (r.x + d) * sin(a))
            .addScaledVector(y, (r.y + d) * cos(a)),
        normal: (a) => x.clone().multiplyScalar(sin(a)).addScaledVector(y, cos(a)),
      }
    }
    let ring
    const rows = (reduced ? 1 : 2) * stations.length
    const samples = (2 * stations.length + 1) * detail
    if (reduced) detail = detail < 12 ? 6 : detail < 16 ? 8 : 10
    hide(
      rows,
      detail,
      (t, u, add) => {
        if (u === 0) ring = frame(t)
        add(ring.at(2 * PI * u), ink, ring.k, 0.6 + 0.46 * rand())
      },
      true,
    )
    // Keep random scale colour and horn placement identical across LODs.
    for (let i = (rows + 1) * detail; i < samples; i++) rand()
    if (skin === cervical || skin === caudal) {
      for (const end of [0, 1]) {
        const f = frame(end)
        hide(
          reduced ? 1 : 3,
          detail,
          (t, u, add) => {
            const q = end ? t : 1 - t
            const pos = f.at(2 * PI * u).lerp(f.p, q * q)
            pos.z += (end ? 0.21 : -0.05) * q
            add(pos, ink, f.k)
          },
          true,
        )
      }
    }
    return frame
  }

  // The pointed tip projects away from the skin, while the root of
  // each keeled scale sinks under the next row.
  function scales(frame, count, columns, start, end, arc = PI, large = false) {
    const dt = (end - start) / count,
      da = (2 * arc) / columns
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < columns; j++) {
        const theta = (j + (i % 2) * 0.5 + rand() * 0.09) * da - arc
        const t = start + (i + 0.5 + 0.13 * (rand() - 0.5)) * dt
        const f = frame(t)
        const size = 0.5 * (f.r.x + f.r.y) * da
        const shoulder = abs(theta) < 0.55
        const h = min(0.145, size * (0.26 + rand() * 0.115)) * (shoulder ? 1.29 : 1)
        const skew = (rand() - 0.5) * 0.19
        const warm = rand() < (shoulder ? 0.1 : 0.025)
        const c = warm
          ? tint(slate, bronze, rand() * 0.46 + 0.28)
          : tint(slate, edge, rand() ** 3 * 0.45)
        const shade = (0.74 + 0.52 * rand()) * (0.86 + 0.14 * cos(theta))
        const width = 0.6 + rand() * 0.115
        let row,
          last = -1
        hide.scale(large ? 6 : 4, (k, q) => {
          if (k !== last) {
            row = frame(t + dt * [0, -0.87, reduced && !large ? 0 : -0.31, 0.21, 0.82][k])
            last = k
          }
          const s = 2 * q - 1,
            b = abs(s)
          const a =
            theta +
            da * (s * width * [0, 0, reduced && !large ? 1.08 : 0.86, 1, 0][k] + skew * (1 - k / 4))
          const ridge = pow(1 - b, 3)
          const d = h * ([0, 0.84, 1, 0.58, -0.29][k] * (1 - 0.78 * b) + 0.3 * ridge - 0.22 * b)
          const wear = (k === 1 ? 0.6 : k === 2 ? 0.33 : k === 3 ? 0.12 : 0) * (ridge + 0.3)
          const pigment = tint(c, warm ? gold : edge, wear)
          hide.add(row.at(a, d), pigment, row.k, shade * [0, 1.08, 1.13, 0.91, 0.32][k] * (1 - 0.39 * b))
        })
      }
    }
  }

  function belly(frame, n, start, end, arc, strength) {
    const dt = (end - start) / n
    for (let i = 0; i < n; i++) {
      const t = start + (i + 0.5) * dt
      const c = tint(bronze, gold, 0.06 + 0.23 * rand())
      brass(reduced ? 3 : 5, reduced ? 6 : n > 20 ? 8 : 14, (u, q, add, j) => {
        if (reduced) j = [0, 2, 4, 5][j]
        const s = 2 * q - 1,
          b = abs(s)
        const row = frame(t + dt * ([-0.52, -0.62, -0.49, -0.21, 0.22, 0.68][j] + 0.4 * b))
        const a = PI + arc * s * (0.92 + 0.09 * sin(PI * u))
        const ridge = pow(1 - b, 7)
        const d =
          strength *
          row.r.y *
          ([-0.014, 0.06, 0.091, 0.085, 0.041, -0.018][j] + 0.047 * ridge - 0.026 * b)
        const color = tint(c, gold, (j === 2 ? 0.61 : 0.05) + 0.28 * ridge)
        add(row.at(a, d), color, row.k, [0.14, 0.58, 1.15, 0.91, 0.63, 0.2][j] * (1 - 0.46 * b))
      })
    }
  }

  // Fluted cones with a curved centre line, radial growth rings and a
  // pale, worn tip. Basis follows the tangent even on recurved talons.
  function spur(base, dir, bend, r, k, claw = false, flatten = 1) {
    const ref = abs(dir.clone().normalize().x) < 0.85 ? v(1, 0, 0) : up
    let x, y, p
    const rows = reduced ? (claw ? 4 : 2) : claw ? 8 : 5
    const sides = reduced ? (claw ? 6 : 5) : claw ? 8 : 7
    horn(
      rows,
      sides,
      (u, q, add, i, j) => {
        if (j === 0) {
          const tangent = dir
            .clone()
            .addScaledVector(bend, 2 * u)
            .normalize()
          y = v().crossVectors(tangent, ref).normalize()
          x = v().crossVectors(y, tangent)
          p = base
            .clone()
            .addScaledVector(dir, u)
            .addScaledVector(bend, u * u)
        }
        const a = 2 * PI * q
        const w = r * pow(1 - u, 0.8) * (1 + 0.069 * cos(4 * a) + 0.063 * sin(i * 3))
        const c = claw
          ? tint(bronze, ivory, 0.22 + u)
          : tint(tint(ink, bronze, u * 0.96), ivory, pow(u, 3))
        add(
          p
            .clone()
            .addScaledVector(x, w * sin(a) * flatten)
            .addScaledVector(y, w * cos(a)),
          c,
          k,
          (0.9 + 0.15 * cos(a * 3) + 0.1 * rand()) * (0.31 + 0.69 * clamp(4 * u)),
        )
      },
      true,
    )
    const samples = claw ? 9 * 8 : 6 * 7
    for (let i = (rows + 1) * sides; i < samples; i++) rand()
  }

  function crest(frame, n, from, to, heights, limb = false) {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        f = frame(from + (to - from) * u)
      const h = heights(u) * (0.88 + rand() * 0.23) * (i % 2 ? 0.72 : 1)
      const r = min(0.21, 0.26 * h)
      const a = limb ? PI : 0.035 * sin(i * 17)
      const normal = f.normal(a)
      const back = limb ? v(0, 0.35, 0) : v(0, 0, -1)
      const base = f.at(a, -0.55 * r)
      spur(
        base,
        normal
          .clone()
          .multiplyScalar(h)
          .addScaledVector(back, h * 0.19),
        back
          .clone()
          .multiplyScalar(h * 0.74)
          .addScaledVector(normal, -0.2 * h),
        r,
        f.k,
        false,
        0.59,
      )
      if (!limb && i % 2 === 0)
        for (const side of [-1, 1]) {
          const lat = side * (0.52 + 0.12 * rand())
          const outward = f.normal(lat)
          spur(
            f.at(lat, -r * 0.38),
            outward.multiplyScalar(0.56 * h).addScaledVector(back, 0.22 * h),
            v(0.17 * side, -0.09, -0.47).multiplyScalar(h),
            r * 0.58,
            f.k,
          )
        }
    }
  }

  function vent(frame, t, a, size, width) {
    glow(reduced ? 2 : 4, reduced ? 1 : 2, (u, q, add) => {
      const f = frame(t + (u - 0.5) * size)
      add(
        f.at(a + width * ((q - 0.5) * sin(u * PI) + 0.48 * u), f.r.x * (0.055 + 0.033 * sin(PI * u))),
        gold,
        f.k,
      )
    })
  }

  const trunk = form(
    [
      [0, 2.17, -3.55, 0, 0],
      [0, 2.16, -3.14, 0.93, 0.91],
      [0, 2.22, -2.64, 1.36, 1.11],
      [0, 2.32, -2.01, 1.44, 1.19],
      [0, 2.37, -1.34, 1.38, 1.19],
      [0, 2.31, -0.63, 1.5, 1.34],
      [0, 2.31, 0.04, 1.64, 1.44],
      [0, 2.38, 0.71, 1.55, 1.4],
      [0, 2.48, 1.25, 1.31, 1.19],
      [0, 2.53, 1.68, 0.87, 0.86],
      [0, 2.5, 1.94, 0, 0],
    ],
    0,
    chest,
  )
  scales(trunk, 16, 23, 0.064, 0.951, 2.31)
  belly(trunk, 15, 0.12, 0.93, 0.97, 0.88)
  crest(trunk, 10, 0.12, 0.73, (u) => 0.55 + 0.52 * u)

  const neckFrame = form(
    [
      [0, 0, 0, 1.41, 1.31],
      [0, 0, 0.6, 1.3, 1.26],
      [0, 0, 1.2, 1.14, 1.12],
      [0, 0, 1.8, 0.94, 0.96],
      [0, 0, 2.4, 0.79, 0.83],
      [0, 0, 3, 0.69, 0.74],
      [0, 0, 3.6, 0.64, 0.64],
    ],
    0,
    cervical,
  )
  scales(neckFrame, 15, 21, 0.017, 0.998, 2.31, true)
  belly(neckFrame, 14, 0.025, 1, 0.98, 1.19)
  crest(neckFrame, 10, 0.035, 0.97, (u) => 0.65 + 0.29 * sin(PI * u))
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const t = 0.22 + i * 0.084,
        a = side * (1.46 + 0.16 * sin(i * 0.83))
      const f = neckFrame(t),
        h = (0.57 + 0.35 * t) * (i % 2 ? 0.63 : 1)
      spur(
        f.at(a, -0.07),
        v(side * 0.47, -0.23, -0.61).multiplyScalar(h),
        v(side * -0.17, 0.13, -0.41).multiplyScalar(h),
        0.145 * h,
        f.k,
      )
      vent(neckFrame, t, a + side * 0.18, 0.077, 0.06)
    }
  }

  const tailFrame = form(
    Array.from({ length: 14 }, (_, i) => {
      const u = i / 13,
        w = 0.033 + 0.977 * pow(u, 1.28)
      return [0, 0, (i - 13) * 0.68, w, w * (1.08 - 0.1 * u)]
    }),
    0,
    caudal,
  )
  scales(tailFrame, 36, 14, 0.04, 0.993, 2.39)
  belly(tailFrame, 25, 0.07, 0.998, 0.9, 0.89)
  crest(tailFrame, 20, 0.045, 1, (u) => 0.25 + 0.35 * u + 0.24 * pow(1 - u, 5))
  for (const side of [-1, 1]) {
    for (let i = 1; i < 7; i++) {
      const f = tailFrame(i * 0.025)
      const h = 0.6 - 0.064 * i
      spur(f.at(side * 1.59), v(side * h, 0.03, -0.35), v(-0.24 * side, 0.02, -0.16), 0.12, f.k)
    }
  }
  spur(v(0, 0, 0.01 - 13 * 0.68), v(0.03, 0.13, -0.5), v(0, 0.21, -0.15), 0.11, caudal(0))

  function foot(side, rear) {
    const x = side * (rear ? 1.63 : 1.81),
      z = rear ? -2.59 : 1.99
    const pad = form(
      [
        [x, 0.29, z - 0.65, 0, 0],
        [x, 0.3, z - 0.4, 0.43, 0.31],
        [x, 0.32, z, 0.57, 0.332],
        [x, 0.28, z + 0.3, 0.59, 0.28],
        [x, 0.22, z + 0.57, 0.44, 0.21],
        [x, 0.17, z + 0.72, 0, 0],
      ],
      0,
      fixed,
      12,
    )
    scales(pad, 5, 10, 0.16, 0.91, 1.68)
    for (let i = 0; i < 4; i++) {
      const s = i - 1.5,
        dx = (s * 0.13 + 0.086) * side
      const bx = x + side * s * 0.256
      const length = (rear ? 0.81 : 0.94) - 0.11 * abs(s)
      const bz = z + 0.16 - 0.064 * abs(s)
      const toe = form(
        [
          [bx, 0.22, bz, 0, 0],
          [bx + dx * 0.22, 0.245, bz + 0.19, 0.188, 0.2],
          [bx + dx * 0.57, 0.234, bz + length * 0.61, 0.183, 0.224],
          [bx + dx * 0.85, 0.208, bz + length * 0.87, 0.157, 0.185],
          [bx + dx, 0.195, bz + length, 0.125, 0.126],
          [bx + dx, 0.19, bz + length + 0.13, 0, 0],
        ],
        0,
        fixed,
        9,
      )
      for (let j = 0; j < 4; j++) {
        const t = 0.32 + j * 0.132
        brass(reduced ? 2 : 4, reduced ? 4 : 6, (u, q, add, k) => {
          if (reduced) k *= 2
          const f = toe(t + (u - 0.5) * 0.18)
          const a = (q - 0.5) * 2.85
          add(
            f.at(a, 0.045 * sin(PI * u)),
            tint(slate, bronze, j * 0.2),
            0,
            [0.22, 0.74, 1.36, 0.91, 0.32][k],
          )
        })
      }
      spur(
        v(bx + dx * 0.86, 0.21, bz + length - 0.114),
        v(dx * 0.6, 0.23, 0.59),
        v(0, -0.445, -0.091),
        0.153,
        0,
        true,
        0.77,
      )
    }
  }

  for (const side of [-1, 1]) {
    // The upper arm folds rearward into the elbow. Hind legs fold the
    // opposite way, with a high knee, swept-back hock and long metatarsus.
    const limb = (points) =>
      form(
        points.map(([x, ...p]) => [side * x, ...p]),
        1,
        (t) => clamp((t - 0.2) * 1.5),
      )
    const arm = limb([
      [1.81, 0.17, 1.96, 0.21, 0.29],
      [1.83, 0.5, 1.86, 0.408, 0.505],
      [1.9, 0.84, 1.65, 0.36, 0.394],
      [1.96, 1.24, 1.33, 0.46, 0.57],
      [1.97, 1.62, 0.96, 0.527, 0.605],
      [1.82, 1.89, 0.89, 0.51, 0.69],
      [1.65, 2.32, 1.03, 0.61, 0.737],
      [1.44, 2.79, 1.08, 0.67, 0.717],
      [1.22, 3.17, 0.82, 0.558, 0.632],
      [1.11, 3.48, 0.62, 0, 0],
    ])
    scales(arm, 16, 15, 0.075, 0.959)
    crest(arm, 4, 0.28, 0.57, (u) => 0.61 + 0.23 * u, true)
    const leg = limb([
      [1.63, 0.19, -2.66, 0.19, 0.28],
      [1.68, 0.54, -2.8, 0.39, 0.48],
      [1.78, 0.91, -3.01, 0.326, 0.386],
      [1.85, 1.15, -3.05, 0.41, 0.5],
      [1.89, 1.32, -2.65, 0.5, 0.78],
      [1.86, 1.53, -2.05, 0.636, 0.927],
      [1.77, 1.84, -1.79, 0.664, 0.813],
      [1.585, 2.32, -1.98, 0.771, 0.982],
      [1.34, 2.76, -2.21, 0.678, 0.93],
      [1.21, 3.13, -2.31, 0.536, 0.602],
      [1.1, 3.31, -2.43, 0, 0],
    ])
    scales(leg, 17, 16, 0.06, 0.963)
    crest(leg, 3, 0.2, 0.4, (u) => 0.45 + 0.19 * u, true)
    for (const l of [arm, leg]) {
      for (let i = 0; i < 6; i++) {
        const t = 0.56 + 0.061 * i,
          a = -side * (1.22 + 0.2 * sin(i * 0.78)),
          f = l(t)
        const h = 0.45 + (0.41 * i) / 5
        spur(
          f.at(a, -0.07),
          v(side * 0.48, 0.34, -0.5).multiplyScalar(h),
          v(side * -0.04, 0.11, -0.34).multiplyScalar(h),
          0.182 * h,
          f.k,
        )
        vent(l, t, a + side * 0.24, 0.068, 0.103)
      }
      const dew = l(0.18)
      spur(
        dew.at(side * 1.78, -0.075),
        v(-side * 0.255, -0.015, -0.22),
        v(side * 0.067, -0.26, -0.049),
        0.118,
        dew.k,
        true,
      )
    }
    foot(side, false)
    foot(side, true)
  }

  buffers.forEach((build) => build())
  buffers.length = 0
  object.dispose = () => skeleton.dispose()

  const headPath = new CatmullRomCurve3([v(), v(), v(), v(), v()], false, 'centripetal')
  const tailPath = new CatmullRomCurve3([], false, 'centripetal')
  headPath.arcLengthDivisions = 48
  tailPath.arcLengthDivisions = 78
  const restTail = Array.from({ length: 14 }, (_, i) => v(0, 2.15, -2.6 - 0.68 * i))
  const restNeck = v(0, 4, 3.65)
  const x = v(),
    y = v(),
    z = v(),
    p = v(),
    ahead = v(),
    behind = v()
  function pose(path, joint, n, length, isTail) {
    for (let i = 0; i <= n; i++) {
      const t = i / n
      path.getPointAt(t, p)
      // Average the tangent over a little less than a vertebra radius
      // to keep tight neck turns from pinching the ventral armour.
      const span = isTail ? 0.054 : 0.145
      path.getPointAt(clamp(t + span), ahead)
      path.getPointAt(clamp(t - span), behind)
      z.subVectors(ahead, behind).normalize()
      if (isTail) z.negate()
      x.crossVectors(up, z).normalize()
      y.crossVectors(z, x)
      const s = isTail ? -length * t : length * t
      p.addScaledVector(z, -s)
      bones[Math.round(joint(isTail ? 1 - t : t))].matrixWorld.makeBasis(x, y, z).setPosition(p)
    }
  }
  function update({ time = 0, breath = 0, neck = restNeck, tail = restTail, alert = 0 } = {}) {
    const dy = 0.077 * breath + 0.042 * alert
    bones[chest(0)].matrixWorld
      .makeScale(1 + 0.024 * breath, 1 + 0.024 * breath, 1)
      .setPosition(0, dy - 0.05 * breath, 0)
    const [a, b, c, d, e] = headPath.points
    a.set(0, 2.36 + dy, 0.67)
    b.set(neck.x * 0.085, 2.52 + dy + 0.11 * (neck.y - 4), 0.76 + (neck.z - 0.76) * 0.31)
    c.set(
      neck.x * 0.35 + 0.07 * sin(time * 1.3),
      2.74 + 0.53 * (neck.y - 2.74) + dy,
      0.76 + (neck.z - 0.76) * 0.51,
    )
    d.set(neck.x * 0.81, neck.y + 0.094 + 0.086 * alert, neck.z - 0.7)
    e.copy(neck)
    headPath.updateArcLengths()
    pose(headPath, cervical, 18, 3.6, false)
    tailPath.points = tail
    tailPath.updateArcLengths()
    pose(tailPath, caudal, 26, 13 * 0.68, true)
    fire.emissiveIntensity = 1.98 + 0.36 * breath + 1.73 * alert
  }
  update()
  return { object, update }
}
