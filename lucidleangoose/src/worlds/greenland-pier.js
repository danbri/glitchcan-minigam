// Greenland (Surrey Quays) Pier. Fit to an anonymous CC0 1824 × 1368 view
// using the outlines of Newfoundland, Landmark Pinnacle, One Canada Square
// and the South Quay towers. The long lens puts their crowns on similar
// sight lines despite the several hundred metres between them in plan.
import * as T from 'three'

const up = new T.Vector3(0, 1, 0)
const red = [1.5, 0.018, 0.009]
const white = [1.12, 1.18, 1.28]

// The survey coordinates use the same EPSG:27700 origin as london.js.
// X increases eastward and Z southward. Place the eye just off the quay
// on the water side of the map's simplified Greenland Dock entrance.
function origin(data) {
  return [537550 - data.origin.E0, data.origin.N0 - 180300]
}

export function pierView(data) {
  const [dx, dz] = origin(data)
  const eye = new T.Vector3(-881.7 + dx, 4, 1136.9 + dz)
  const bearing = 0.61249,
    elevation = 0.12944
  const axis = new T.Vector3(Math.sin(bearing), Math.tan(elevation), -Math.cos(bearing))
  const target = eye.clone().addScaledVector(axis, 1300)
  return {
    label: 'Greenland Pier',
    camera: eye.multiplyScalar(0.1).toArray(),
    target: target.multiplyScalar(0.1).toArray(),
    fov: 17.37,
    portraitZoom: 24.8,
    min: 2,
    max: 249,
    near: 0.06,
    ground: 0.16,
  }
}

// Temporary construction and navigation lights are illustrative inferences
// from the photograph. Keep them separate from the dated map extract.
// All dimensions below are metres. There is one instanced draw for solids
// and an additive point batch for glows, depth-tested against the district.
export function pierLights(data) {
  const root = new T.Group()
  const [dx, dz] = origin(data)
  const matrices = [],
    colours = [],
    positions = [],
    lights = []
  const identity = new T.Quaternion()
  const quayRotation = new T.Quaternion().setFromAxisAngle(up, -0.148)
  const site = new T.Vector3(-343 + dx, 0, 409 + dz)
  function local(x, y, z) {
    return new T.Vector3(x, y, z).applyQuaternion(quayRotation).add(site)
  }
  function box(p, w, h, d, colour, rotation = quayRotation) {
    matrices.push(new T.Matrix4().compose(p, rotation, new T.Vector3(w, h, d)))
    colours.push(new T.Color(colour))
  }
  function lamp(p, colour = red) {
    positions.push(p.x, p.y, p.z)
    lights.push(...colour)
  }
  function rod(a, b, size, colour) {
    const v = b.clone().sub(a)
    const length = v.length()
    box(
      a.clone().lerp(b, 0.5),
      size,
      length,
      size,
      colour,
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
    )
  }

  // Incomplete concrete lift core. Show the sequence of shuttering lifts,
  // the recessed service openings and the overhang of the climbing form.
  box(local(0, 76, 0), 15.8, 145.5, 11.4, 0x1c1918)
  box(local(0, 92, 5.71), 15.78, 112.5, 0.09, 0x302b27)
  for (let i = 0; i < 34; i++) {
    const y = 38 + i * 3.24
    box(local(0, y, 0), 16, 0.15, 11.62, 0x111013)
    for (const x of [-4.9, 2.95]) box(local(x, y + 1.35, 5.81), 1.46, 2.25, 0.2, 0x100f10)
    if (i % 4 === 1) {
      box(local(-8.21, y - 0.28, 0), 0.98, 0.36, 10.8, 0x151314)
      if (i % 12 === 5) lamp(local(-8.73, y + 0.28, 2.7), [0.58, 0.51, 0.39])
    }
  }
  box(local(0, 146.5, 0), 16.5, 2.75, 12.4, 0x292321)
  box(local(0, 148.2, 0), 17.2, 0.62, 13, 0x110e0e)
  box(local(0, 148.8, 0), 16.8, 0.58, 12.7, 0x43362c)
  for (let x = -8; x < 9; x += 1.6) box(local(x, 149.17, 6.35), 0.11, 1.87, 0.13, 0x1d1715)

  // The two luffing jibs stand at different heights. Independent 3D
  // lattice members and tension stays keep their parallax while orbiting.
  function crane(x, z, height, reach, rise, yaw, steel) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const pos = (u, h, v = 0) => local(x + u * c - v * s, height + h, z + u * s + v * c)
    const cable = 0x16151a
    for (const side of [-1, 1]) {
      for (const face of [-1, 1])
        rod(pos(side * 0.77, 5 - height, face * 0.77), pos(side * 0.77, 0, face * 0.77), 0.17, steel)
      for (let j = 0; j < Math.floor((height - 6) / 2.4); j++) {
        const y = -j * 2.4
        const a = j % 2 === 0 ? 0.77 : -0.77
        rod(pos(a, y, side * 0.77), pos(-a, y - 2.4, side * 0.77), 0.12, steel)
        rod(pos(side * 0.77, y, a), pos(side * 0.77, y - 2.4, -a), 0.12, steel)
      }
    }
    box(pos(0, 0), 4.1, 1.5, 3.6, 0x2e2926)
    box(pos(0.5, 1.4, 1.2), 1.2, 1.85, 1.05, 0x49413b)
    lamp(pos(0.5, 1.9, 2.1), white)
    lamp(pos(-1, -26, 1.24))
    const jib = (u, dv = 0, dh = 0) =>
      pos(1.22 + reach * u + dh * (1 - 0.76 * u), 0.1 + rise * u, dv * (1 - 0.76 * u))
    for (const side of [-1, 1]) {
      rod(jib(0, side * 0.59, 0.51), jib(1, side * 0.59, 0.51), 0.156, steel)
      rod(pos(-1, 0, side * 0.76), pos(-3.35, 10.1, side * 0.39), 0.22, steel)
      rod(pos(0.4, 0, side * 0.76), pos(-3.35, 10.1, side * 0.39), 0.17, steel)
      rod(pos(-3.35, 10.1, side * 0.39), jib(1, side * 0.14), 0.064, cable)
      for (let j = 0; j < 17; j++) {
        const a = (j % 2) * 2 - 1
        rod(jib(j / 17, side * 0.58, a * 0.51), jib((j + 1) / 17, side * 0.58, -a * 0.51), 0.11, steel)
      }
    }
    rod(jib(0, 0, -0.51), jib(1, 0, -0.51), 0.21, steel)
    rod(jib(1), jib(1).addScaledVector(up, -22), 0.059, cable)
    box(pos(-2.3, 0.3), 2.3, 1.8, 2.1, 0x292528)
    lamp(pos(-3.35, 10.42))
    lamp(jib(1).addScaledVector(up, 0.33))
  }
  crane(-5.3, 8.7, 157, 3, 36, 0.25, 0x554847)
  crane(-0.3, 10, 128, 9.35, 37.5, 0.69, 0x211c21)

  // A second tier of aviation lights on Landmark Pinnacle sits far below
  // its roof. Other crown beacons already come from the mapped perimeter.
  for (const [x, y, z] of [
    [-420.2, 176, 229.3],
    [-422.8, 177, 278.6],
    [-397.4, 176, 280.1],
  ]) {
    lamp(new T.Vector3(x + dx, y, z + dz))
  }
  lamp(new T.Vector3(-22.1 + dx, 215, 21.6 + dz), [0.17, 0.94, 0.39])
  lamp(new T.Vector3(1.5 + dx, 239.1, -2.5 + dz), white)

  // A marker by the pier gives the foreground its own sense of scale.
  const post = (h) => new T.Vector3(-782.8 + dx, h, 1035.4 + dz)
  box(post(2.74), 0.39, 6.65, 0.39, 0x0b0b0e, identity)
  box(post(5.76), 0.63, 0.16, 0.63, 0x161518, identity)
  box(post(5.02), 0.17, 3.75, 0.17, 0x101015, identity)
  box(post(4.14), 0.41, 0.24, 0.41, 0xdf3321, identity)
  lamp(post(4.22).add(new T.Vector3(-0.24, 0, 0.24)))
  lamp(post(6.99))
  const material = new T.MeshBasicMaterial()
  material.userData.nightLit = true
  const solids = new T.InstancedMesh(new T.BoxGeometry(), material, matrices.length)
  matrices.forEach((m, i) => {
    solids.setMatrixAt(i, m)
    solids.setColorAt(i, colours[i])
  })
  solids.name = 'South Quay · crane assembly and pier marker'
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(lights, 3))
  const glows = new T.Points(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      blending: T.AdditiveBlending,
    }),
  )
  glows.name = 'South Quay · work lights and beacons'
  glows.userData.nightLights = true
  root.add(solids, glows)
  return root
}
