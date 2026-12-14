import * as T from 'three'
import { random } from '../engine/nature.js'

// Jubilee Park lawn, within ring 36 of the Docklands export. Coordinates
// are local metres so the parent can apply the district scale once.
const y = 3.89,
  tau = 2 * Math.PI
const { cos, sin, abs, hypot } = Math
const damp = (x, z) =>
  0.69 + 0.16 * sin(x * 2.7 + z * 1.54) + 0.08 * cos(x * 3.7 - z * 4.2) + 0.07 * sin(x * 0.77 + z * 2.3)

// Short thatch visible between the taller blades. Tile across the ellipse
// with a soft boundary, so the photographed grass shows through at its rim.
function turf(rand) {
  const n = 256,
    data = new Uint8Array(n * n * 4)
  const base = [10, 17, 6, 255]
  for (let i = 0; i < n * n; i++) data.set(base, 4 * i)
  for (let i = 0; i < 17500; i++) {
    const x = rand() * n,
      z = rand() * n,
      a = rand() * tau,
      h = 2 + rand() * 8
    const light = rand() ** 2,
      dx = cos(a),
      dz = sin(a)
    for (let j = 0; j < h; j++) {
      const idx = 4 * ((((x + dx * j + n) | 0) % n) + n * (((z + dz * j + n) | 0) % n))
      const green = 6 + light * (23 + (30 * j) / h)
      data[idx] = green * (0.46 + 0.42 * rand())
      data[idx + 1] = green
      data[idx + 2] = green * 0.28
    }
  }
  const map = new T.DataTexture(data, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.needsUpdate = true
  const g = new T.PlaneGeometry(34, 24, 34, 24).rotateX(-Math.PI / 2).translate(105, y + 0.001, 192)
  const colors = []
  for (let i = 0; i < g.attributes.position.count; i++) {
    const x = g.attributes.position.getX(i) - 105,
      z = g.attributes.position.getZ(i) - 192
    const pattern = damp(x, z),
      edge = 1 - T.MathUtils.smoothstep(hypot(x / 17, z / 12), 0.63, 1)
    colors.push(0.38 + 0.64 * pattern, 0.4 + 0.69 * pattern, 0.61 + 0.42 * pattern, 0.69 * edge)
    g.attributes.uv.setXY(i, 0.43 * x - 0.24 * z, 0.24 * x + 0.43 * z)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  const mesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ map, transparent: true, vertexColors: true, depthWrite: false }),
  )
  mesh.name = 'Meadow · turf'
  mesh.renderOrder = -6
  return mesh
}

function plant(blossom) {
  const points = [],
    colors = []
  const tri = (a, b, c, base, tip = base) => {
    points.push(...a, ...b, ...c)
    colors.push(...base, ...base, ...tip)
  }
  if (blossom) {
    const stem = [0.11, 0.23, 0.04],
      heart = [0.99, 0.41, 0.024],
      petal = [1, 0.955, 0.84]
    tri([-0.019, 0, 0], [0.019, 0, 0], [0.13, 1, 0], stem)
    tri([0, 0, -0.019], [0, 0, 0.019], [0.13, 1, 0], stem)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      const p = (r, h, off) => [0.13 + r * cos(a + off), h, r * sin(a + off)]
      tri(p(0.08, 0.96, -0.6), p(0.08, 0.96, 0.6), p(0, 1.07, 0), heart)
      tri(p(0.06, 0.95, 0), p(0.26, 1.06, -0.34), p(0.26, 1.06, 0.34), petal)
    }
  } else {
    // A loose spray of five blades, darker at the root.
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        x = cos(a) * 0.31,
        z = sin(a) * 0.31
      tri(
        [x - 0.084 * sin(a), -0.07, z + 0.084 * cos(a)],
        [x + 0.084 * sin(a), -0.07, z - 0.084 * cos(a)],
        [x * (1.4 + 0.39 * i) + 0.19, 1 - 0.11 * i, z * (1.4 + 0.39 * i)],
        [0.19, 0.24, 0.13],
        [1, 0.96, 0.74],
      )
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return g
}

export function meadow() {
  const root = new T.Group()
  root.name = 'Jubilee Park · summer clearing'
  const rand = random(52227)
  root.add(turf(rand))
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const grass = new T.InstancedMesh(plant(false), mat, 10000)
  const daisies = new T.InstancedMesh(plant(true), mat, 380)
  const stone = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ roughness: 1 }),
    44,
  )
  grass.name = 'Meadow · fescue'
  daisies.name = 'Meadow · daisies and buttercups'
  stone.name = 'Meadow · rockery'
  root.add(grass, daisies, stone)
  const matrix = new T.Matrix4(),
    scale = new T.Vector3(),
    color = new T.Color()
  function place(mesh, i, x, z, w, h, hex, b = 1) {
    matrix
      .makeRotationY(rand() * tau)
      .scale(scale.set(w, h, w * (0.75 + 0.43 * rand())))
      .setPosition(x + 105, y, z + 192)
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, color.setHex(hex).multiplyScalar(b))
  }
  const greens = [0x5f853a, 0x91a94d, 0x74933b, 0x4d803d, 0x87a953, 0x869743]
  for (let i = 0; i < grass.count; i++) {
    // More detail along the animal track. A pressed-down centre strip
    // leaves clear contact at the paws, with taller plants on either side.
    const a = rand() * tau,
      dist = (rand() - 0.5) * (i < 7800 ? 4.3 : 10.6)
    const x = (10 + dist) * cos(a),
      z = (6 + 0.88 * dist) * sin(a)
    const h =
      (0.031 + 0.054 * rand()) *
      (0.36 + 0.64 * T.MathUtils.smoothstep(abs(dist), 0.15, 1.25)) *
      (abs(dist) > 3 ? 1.86 : 1)
    place(
      grass,
      i,
      x,
      z,
      0.055 + rand() * 0.06,
      h,
      greens[Math.floor(rand() * greens.length)],
      damp(x, z) * (0.53 + 0.83 * rand()),
    )
  }
  let flowers = 0
  while (flowers < daisies.count) {
    const a = rand() * tau,
      dist = (rand() > 0.5 ? 1 : -1) * (0.91 + rand() * 2.4)
    const x = (10 + dist) * cos(a),
      z = (6 + 0.88 * dist) * sin(a)
    const hue = rand() < 0.24 ? 0xffb31e : 0xfffdeb
    for (let j = 0; j < 8 && flowers < daisies.count; j++) {
      place(
        daisies,
        flowers++,
        x + 0.8 * (rand() - 0.5),
        z + 0.64 * (rand() - 0.5),
        0.049 + 0.035 * rand(),
        0.059 + 0.039 * rand(),
        hue,
        0.52 + 0.44 * rand(),
      )
    }
  }
  // Low, intermittent boulders outside camera orbits on the fox trail.
  for (let i = 0; i < stone.count; i++) {
    const a = Math.floor(i / 4) * 2.4 + rand() * 0.07
    const x = 15 * cos(a) + rand() * 0.65,
      z = 10 * sin(a) + rand() * 0.65
    place(stone, i, x, z, 0.21 + rand() * 0.63, 0.12 + rand() * 0.28, 0x878278, 0.55 + rand() * 0.78)
  }
  return root
}
