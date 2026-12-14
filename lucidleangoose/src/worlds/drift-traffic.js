// The pressure hull, wing skins and engine exhaust deliberately use three
// different render paths. A flight transform carries all three in metres.
import * as T from 'three'
import { createLucid } from '../engine/lucid.js'
import { createSplats } from '../engine/splats.js'
import { bone, color, egg, mat, mirror, ref, smooth, union, v } from '../../scripts/fields/kit.mjs'

const engineX = 2.48
const nozzleZ = 2.42

function shuttle(survey) {
  const enamel = mat('plain', v('enamel'))
  const trim = mat('plain', v('trim'))
  const carbon = mat('gem', [0.045, 0.065, 0.105])
  const glass = mat('gem', [0.018, 0.22, 0.31], 0.28)
  const jet = mat('plain', [0.21, 0.92, 1], 2)
  return createLucid({
    version: '2.0',
    fieldVersion: 1,
    title: survey ? 'Sounding drone' : 'Kraken launch',
    camera: { distance: 13, theta: 2.55, phi: 1.33, target: [0, 0, 0] },
    params: {
      enamel: color(survey ? [0.96, 0.28, 0.03] : [0.86, 0.885, 0.92]),
      trim: color(survey ? [0.72, 0.78, 0.85] : [1, 0.18, 0.015]),
    },
    defs: {
      Hull: smooth(
        0.32,
        egg([0, 0, -0.14], [1.23, 0.9, 3.45], enamel),
        egg([0, -0.29, -1.61], [1.08, 0.7, 2.32], enamel),
        egg([0, -0.55, 0.41], [0.96, 0.59, 2.12], carbon),
      ),
      Canopy: egg([0, 0.46, -1.53], [0.92, 0.78, 1.7], glass, [-13, 0, 0]),
      Nacelle: union(
        bone([engineX, 0, -1.24], [engineX, 0, 1.56], 0.44, 0.64, trim),
        bone([engineX, 0, 1.66], [engineX, 0, nozzleZ - 0.25], 0.59, 0.46, carbon),
        egg([engineX, 0, nozzleZ], [0.42, 0.42, 0.31], jet),
      ),
    },
    root: union(ref('Hull'), ref('Canopy'), mirror(ref('Nacelle'))),
  })
}

// Single opaque draw per ship. Sweep the airfoil section through the engine
// pylon and up into a canted tip. Surface normals follow the mirrored winding.
function wings(survey) {
  const vertices = [],
    colors = []
  const section = (x, y, leading, trailing, width) => [
    [x, y, leading],
    [x, y + width, 0.68 * leading + 0.32 * trailing],
    [x, y, trailing],
    [x, y - width * 0.58, 0.68 * leading + 0.32 * trailing],
  ]
  for (const side of [-1, 1]) {
    const sections = [
      section(0.68 * side, -0.11, -2.19, 2.24, 0.46),
      section(engineX * side, 0, -0.96, 2.05, 0.32),
      section(4.1 * side, 0.14, 0.49, 2.29, 0.17),
      section(4.45 * side, 1.09, 1.65, 2.5, 0),
    ]
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1],
        b = sections[i]
      const tint = new T.Color(i === 3 ? (survey ? '#d4ecff' : '#ff701b') : '#394660')
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        const pair = [a[j], a[k], b[j], b[j], a[k], b[k]]
        for (const p of side < 0 ? pair.reverse() : pair) {
          vertices.push(...p)
          colors.push(tint.r, tint.g, tint.b)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
}

function trails() {
  const data = []
  for (const side of [-1, 1]) {
    const x = engineX * side
    // Magpie order: centre, orientation, standard deviations, sRGB and alpha.
    data.push(x, 0, 0.32, 0, 0, 0, 1, 0.92, 0.92, 0.82, 0.13, 0.65, 1, 0.52)
    for (let j = 0; j < 9; j++) {
      const u = j / 9
      const r = 0.34 * (1 - 0.8 * u)
      data.push(
        x,
        0,
        0.31 + u * 4.25,
        0,
        0,
        0,
        1,
        r,
        r,
        0.42,
        0.32 - u * 0.26,
        0.89 - 0.56 * u,
        1,
        1 - u,
      )
    }
  }
  const cloud = createSplats(data)
  cloud.material.blending = T.AdditiveBlending
  cloud.position.z = nozzleZ
  return cloud
}

export function addDriftTraffic(world, site) {
  const root = world.add('driftTraffic', new T.Group(), null, null)
  function fit(id, survey) {
    const parent = id + 'Flight'
    const flight = world.add(parent, new T.Group(), 'driftTraffic', null)
    world.add(id + 'Shuttle', shuttle(survey), parent, 'Shuttles')
    world.add(id + 'Wings', wings(survey), parent, 'Flight surfaces')
    const jets = world.add(id + 'Trails', trails(), parent, 'Engine trails')
    if (survey) flight.scale.setScalar(0.64)
    return { flight, jets }
  }
  const lead = fit('harbour', false),
    scout = fit('survey', true)
  function move({ x, z, altitude = 25 }) {
    root.position.set(x, altitude - 25, z)
  }
  function pose(t) {
    // Fly behind and then in front of the same tower every 16 seconds.
    // Tuck in on the return turn to clear the neighbouring launch gantry.
    const a = (t * Math.PI) / 8
    const s = Math.sin(a),
      c = Math.cos(a)
    const corner = s < 0 && c > 0 ? 2 * s * c : 0
    const r = 23 - 4.5 * corner ** 2
    const dr = -18 * corner * (c * c - s * s)
    const dy = 3.1 * c + 2 * Math.cos(2 * a)
    lead.flight.position.set(r * s, 25 + 3.1 * s + Math.sin(2 * a), r * c)
    lead.flight.rotation.set(
      Math.atan2(dy, Math.hypot(r, dr)),
      a - Math.PI / 2 - Math.atan2(dr, r),
      0.27 + 0.085 * s,
      'YXZ',
    )
    // A smaller sounding drone flies a separate oval over open water.
    const b = t * 0.29 - 0.77
    scout.flight.position.set(39 * Math.sin(b), 39 + 4 * Math.sin(b), -37 + 12 * Math.cos(b))
    scout.flight.rotation.set(
      0.055 * Math.cos(b),
      Math.atan2(-39 * Math.cos(b), 12 * Math.sin(b)),
      0.36,
      'YXZ',
    )
    lead.jets.scale.z = 1 + 0.12 * c + 0.05 * Math.sin(t * 17)
    scout.jets.scale.z = 0.94 + 0.11 * Math.sin(t * 11)
  }
  move(site)
  pose(0)
  return { root, move, pose }
}
