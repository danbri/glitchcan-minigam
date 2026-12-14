import {
  Bone,
  BufferGeometry,
  DetachedBindMode,
  Float32BufferAttribute,
  Matrix4,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Uint16BufferAttribute,
  Vector3,
} from 'three'
import { whaleSkin } from './whaleSkin.js'

// Rest coordinates are in metres. +X runs forward, +Y dorsal, +Z starboard.
// Station profiles are interpolated independently so the rostrum can be
// broad and shallow while the caudal peduncle is compressed laterally.
const { abs, min, max, sin, cos, PI, exp, sqrt, floor } = Math
const stations = [
  // longitudinal position, midline, half height, half width
  [-7.1, -0.26, 0.01, 0.01],
  [-6.87, -0.24, 0.146, 0.28],
  [-6.41, -0.19, 0.264, 0.25],
  [-5.72, -0.082, 0.39, 0.24],
  [-4.75, 0.088, 0.56, 0.36],
  [-3.26, 0.22, 0.823, 0.653],
  [-2.68, 0.207, 0.934, 0.786],
  [-1.73, 0.08, 1.134, 1.018],
  [-0.15, -0.036, 1.477, 1.393],
  [1.36, -0.008, 1.703, 1.629],
  [2.4, 0.071, 1.69, 1.583],
  [3.17, 0.059, 1.55, 1.491],
  [3.69, 0.039, 1.409, 1.409],
  [4.35, 0.008, 1.105, 1.309],
  [5.2, -0.034, 0.848, 1.17],
  [6.01, -0.061, 0.639, 1.006],
  [6.61, -0.059, 0.492, 0.737],
  [6.89, -0.037, 0.368, 0.498],
  [7.033, -0.03, 0.209, 0.231],
  [7.1, -0.03, 0, 0],
]
const clamp = (x) => max(0, min(x, 1))
const pulse = (x) => exp(-x * x)
function profile(x) {
  let i = 1
  while (i < stations.length - 1 && stations[i][0] < x) i++
  const pre = stations[max(0, i - 2)],
    a = stations[i - 1],
    b = stations[i],
    post = stations[min(stations.length - 1, i + 1)]
  const t = clamp((x - a[0]) / (b[0] - a[0]))
  const h = (b[0] - a[0]) * t * (1 - t)
  const axis = (k) =>
    a[k] +
    (b[k] - a[k]) * t * t * (3 - 2 * t) +
    h * (((1 - t) * (b[k] - pre[k])) / (b[0] - pre[0]) - (t * (post[k] - a[k])) / (post[0] - a[0]))
  return [axis(1), axis(2), axis(3)]
}
const jawAngle = (x) => 1.715 - 0.278 * Math.tanh((x - 4.49) * 1.21) + 0.121 * pulse((x - 6.95) * 3)
function surface(x, a, p = new Vector3(), section = profile(x)) {
  const [y, h, w] = section
  const c = cos(a),
    s = sin(a),
    angle = abs(a)
  const d = (angle - jawAngle(x)) * h
  const lip = (0.055 * pulse((d - 0.117) / 0.087) - 0.058 * pulse(d / 0.057)) * clamp((x - 3.02) * 3)
  const bridge = 0.077 * pulse(a / 0.14) * clamp((x - 3.27) * 2)
  const keel = 0.075 * pulse((angle - PI) * 5) * pulse((x + 4.9) * 0.59)
  const ridge = 0.11 * pulse((x + 3.04) * 1.5) * pulse(a * 2.5)
  const socket = 0.063 * pulse((x - 3.136) * 5.2) * pulse((angle - 1.753) * 12)
  const bump = (lip + bridge + keel + ridge - socket) * clamp(h * 5)
  return p.set(x, y + c * (h + bump), s * (w + bump))
}

// Linear blend weights between adjacent bones. The middle of the trunk and
// the skull share one rigid transform, with independent chains for both fins.
const spine = (x) => clamp((0.32 - x) / 7.1) * 6
const finWeights = (side, u) =>
  u < 0.22
    ? [0, side > 0 ? 7 : 10, clamp(u / 0.22)]
    : weights((side > 0 ? 7 : 10) + ((u - 0.22) / 0.78) * 2)
function weights(s) {
  const a = floor(s)
  return [a, Math.ceil(s), s - a]
}
function rig() {
  const root = new Bone()
  const bones = [root]
  function chain(positions) {
    let parent = root,
      origin = new Vector3()
    for (const coord of positions) {
      const bone = new Bone()
      const joint = new Vector3(...coord)
      bone.position.copy(joint).sub(origin)
      parent.add(bone)
      bones.push(bone)
      origin = joint
      parent = bone
    }
  }
  chain(
    Array.from({ length: 6 }, (_, i) => {
      const x = -0.26 - i * 1.173
      return [x, profile(x)[0], 0]
    }),
  )
  for (const side of [1, -1])
    chain([
      [1.81, -0.6, side * 1.4],
      [0.7, -1.13, side * 3.1],
      [-0.5, -1.11, side * 4.67],
    ])
  root.updateMatrixWorld()
  return new Skeleton(bones)
}

function geometry() {
  const positions = [],
    traits = [],
    indices = [],
    skinIndices = [],
    skinWeights = []
  const geo = new BufferGeometry()
  const p = new Vector3()
  function vertex(part, a, b, c, [lo, hi, t]) {
    positions.push(p.x, p.y, p.z)
    traits.push(part, a, b, c)
    skinIndices.push(lo, hi, 0, 0)
    skinWeights.push(1 - t, t, 0, 0)
  }
  // Each sweep is periodic around the section. End caps collapse to a
  // single vertex or terminate well inside another closed surface.
  function sweep(rows, sides, reverse, emit) {
    let last, wasCap
    for (let i = 0; i <= rows; i++) {
      const cap = i === 0 || i === rows
      const row = positions.length / 3
      for (let j = 0; j < (cap ? 1 : sides); j++) emit(i / rows, PI * ((2 * j) / sides - 1))
      if (i)
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides
          const a = last + j,
            b = last + (wasCap ? 0 : k),
            c = row + (cap ? 0 : j),
            d = row + k
          if (!wasCap) indices.push(a, reverse ? c : b, reverse ? b : c)
          if (!cap) indices.push(c, reverse ? d : b, reverse ? b : d)
        }
      last = row
      wasCap = cap
    }
  }
  let lastX, section
  sweep(96, 68, false, (u, a) => {
    const x = -7.1 + 14.2 * (1 - (1 - u) ** 1.36)
    if (x !== lastX) {
      section = profile(x)
      lastX = x
    }
    surface(x, a, p, section)
    const mouth = jawAngle(x)
    vertex(
      0,
      abs(a),
      (abs(a) - mouth) * section[1],
      (PI - abs(a)) / (PI - mouth - 0.115),
      weights(spine(x)),
    )
  })
  // Foil sections with a thick leading edge. The pectorals have asymmetric
  // knuckles, pale scalloped margins and a slight twist towards the tips.
  for (const side of [-1, 1]) {
    sweep(58, 16, side > 0, (u, a) => {
      const t = sin(a),
        v = cos(a)
      const width = 0.72 * (0.91 - 0.27 * u + 0.21 * sin(PI * u)) * sqrt(max(0, 1 - u ** 4))
      const edge = 0.09 * sin(62 * u + 1.2 * sin(13 * u)) * clamp(t) * sin(PI * u) ** 0.5
      const thickness = 0.304 * (1 - 0.68 * u) * sqrt(max(0, 1 - u * u)) * (1 + 0.29 * t)
      p.set(
        1.91 - 3.25 * u ** 1.235 + width * t + edge,
        -0.61 - 1.95 * u + 1.73 * u * u + 0.29 * t * width + v * thickness,
        side * (1.085 + 4.29 * u - 0.24 * u ** 4),
      )
      vertex(1, u, t, v, finWeights(side, u))
    })
    sweep(39, 14, side > 0, (u, a) => {
      const t = sin(a),
        v = cos(a)
      const notch = 0.39 * pulse(u * 13)
      const width = (0.92 + 0.23 * sin(PI * u) - 0.22 * u) * sqrt(max(0, 1 - u * u))
      const ragged = 0.044 * sin(95 * u) * clamp(-t) * sin(PI * u)
      p.set(
        -6.79 - 1.34 * u ** 1.824 + width * t + notch * clamp(-t) + ragged,
        -0.25 + 0.335 * u * u + 0.123 * sin(PI * u) + v * width * (0.204 + 0.07 * t),
        side * (-0.061 + 2.856 * u),
      )
      vertex(2, u, t, v, weights(6))
    })
  }
  // The dorsal fin rises from the hump and hooks backwards.
  sweep(16, 14, true, (u, a) => {
    const width = 0.698 * (1 - u) ** 1.16
    p.set(-3.065 - 0.57 * u ** 1.7 + width * cos(a), 0.725 + 0.881 * u, width * 0.39 * sin(a))
    vertex(3, u, sin(a), cos(a), weights(spine(p.x)))
  })

  // Small raised features use the same material and skinning draw as the trunk.
  function oval(part, center, rx, ry, rz, detail = 6) {
    sweep(detail - 2, detail, false, (u, a) => {
      const ring = sin(PI * u)
      p.set(center.x - rx * cos(PI * u), center.y + ry * ring * cos(a), center.z + rz * ring * sin(a))
      vertex(part, u, cos(a), sin(a), weights(0))
    })
  }
  let seed = 788
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const side of [1, -1]) {
    const eye = surface(3.125, side * 1.754)
    oval(4, eye, 0.191, 0.119, 0.104, 14)
    eye.z += side * 0.065
    oval(5, eye, 0.105, 0.075, 0.071, 14)
    eye.z += side * 0.06
    oval(6, eye, 0.065, 0.053, 0.021, 12)
    const glint = eye.clone().add(new Vector3(0.021, 0.022, side * 0.018))
    oval(7, glint, 0.018, 0.014, 0.009)
    // Both nostrils bend along the rostrum instead of cutting through it.
    sweep(10, 12, false, (u, a) => {
      const ring = sin(PI * u)
      const lat = side * (0.105 - 0.055 * u) + 0.039 * ring * sin(a)
      surface(3.54 - 0.212 * cos(PI * u), lat, p)
      p.y += 0.018 * ring * cos(a)
      vertex(4, u, cos(a), sin(a), weights(0))
    })
    for (const [first, n, lat] of [
      [3.81, 11, 0.39],
      [4.41, 11, 1.055],
      [5.18, 11, 1.82],
    ]) {
      for (let j = 0; j < n; j++) {
        const x = first + ((6.88 - first) * (j + rand() * 0.55)) / n
        const a = side * (lat + 0.13 * (rand() - 0.5))
        const center = surface(x, a)
        const r = (0.055 + rand() * 0.067) * (1 - 0.37 * clamp(x - 6.0))
        oval(8, center, r * 1.07, r * 0.8, r * 0.9)
        center.y += cos(a) * r * 0.82
        center.z += sin(a) * r * 0.91
        if (rand() > 0.28) oval(9, center, r * 0.32, r * 0.27, r * 0.25, 6)
      }
    }
    // Small barnacle colonies cluster along the outside of the chin.
    for (const x0 of [5.61, 6.21, 6.7]) {
      for (let i = 0; i < 12; i++) {
        const x = x0 + rand() * 0.265,
          a = side * (1.83 + rand() * 0.4),
          r = 0.018 + rand() * 0.034
        oval(9, surface(x, a), r * 1.2, r, r, 6)
      }
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = 4.01 + i * 0.294
    const center = surface(x, 0)
    oval(8, center, 0.118, 0.073, 0.108)
  }
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('trait', new Float32BufferAttribute(traits, 4))
  geo.setAttribute('skinIndex', new Uint16BufferAttribute(skinIndices, 4))
  geo.setAttribute('skinWeight', new Float32BufferAttribute(skinWeights, 4))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function createWhale({ sun = [0.42, 0.225, -1], sky } = {}) {
  const skeleton = rig()
  const mesh = new SkinnedMesh(geometry(), whaleSkin(sun, sky))
  mesh.name = 'Humpback'
  mesh.bindMode = DetachedBindMode
  mesh.bind(skeleton, new Matrix4())
  mesh.boundingSphere = new Sphere(new Vector3(), 9.8)
  mesh.dispose = () => skeleton.dispose()

  const matrices = skeleton.bones.map(() => new Matrix4())
  const aux = new Vector3()
  mesh.localPoint = (x, a, out = new Vector3()) => {
    const [lo, hi, t] = weights(spine(x))
    surface(x, a, out)
    aux.copy(out).applyMatrix4(matrices[hi])
    return out.applyMatrix4(matrices[lo]).lerp(aux, t)
  }

  mesh.animate = (time, phase = 0, stroke = null) => {
    const bones = skeleton.bones
    // A diminishing travelling stroke through the peduncle. The flukes
    // counterrotate and both flippers fold back as the animal re-enters.
    const beat = 2.61 * time
    for (let i = 1; i <= 6; i++) {
      const angle = 0.054 * sin(beat - 0.55 * i) * (0.52 + 0.16 * i) - 0.044 * phase - 0.02
      bones[i].rotation.z = i === 6 ? -0.27 * sin(beat - 2.6) : angle
      bones[i].rotation.y = 0.008 * sin(beat * 0.73 - 0.21 * i)
    }
    for (const side of [1, -1]) {
      const i = side > 0 ? 7 : 10
      bones[i].rotation.x = side * (0.19 * sin(beat * 0.58 + side * 0.46) + 0.17 * phase)
      bones[i].rotation.y = -side * (0.21 * phase + 0.067 * sin(beat * 0.88))
      bones[i + 1].rotation.x = side * (0.093 * sin(beat * 0.72 - 1.46))
      bones[i + 2].rotation.x = side * (0.087 * sin(beat * 0.72 - 2.56))
    }
    if (stroke) {
      const { time: t, blend, lift, roll } = stroke
      const beat = t * 2.12 + 0.52 * sin(t * 1.03)
      // The muscular wave runs down the caudal peduncle. The blade
      // feathers against it, then unfolds broadside on a sounding dive.
      for (let i = 1; i <= 6; i++) {
        const joint = bones[i].rotation
        const pulse = sin(beat - 0.51 * i)
        const flex = i === 6 ? -0.35 * sin(beat - 2.46) : (0.026 + 0.014 * i) * pulse
        const goal = flex * (1 - 0.87 * lift) - lift * (i === 6 ? 0.34 : 0.036)
        joint.z += blend * (goal - joint.z)
        joint.y += blend * (0.015 * sin(0.71 * beat - 0.38 * i) - joint.y)
      }
      for (const side of [1, -1]) {
        const i = side > 0 ? 7 : 10
        const stretch = Math.max(0, -roll - 0.4)
        const a = bones[i].rotation
        a.x +=
          blend *
          (side * (0.068 + 0.136 * sin(0.51 * beat + side * 0.45) + 0.155 * lift - 0.18 * stretch) - a.x)
        a.y += blend * (-side * (0.105 + 0.11 * lift + 0.07 * cos(0.46 * beat)) - a.y)
        for (let j = 1; j <= 2; j++) {
          const fin = bones[i + j].rotation
          fin.x += blend * (side * 0.139 * sin(beat * 0.58 - 1.36 * j + side * 0.4) - fin.x)
        }
      }
    }
    bones[0].updateMatrixWorld(true)
    matrices.forEach((m, i) => m.multiplyMatrices(bones[i].matrixWorld, skeleton.boneInverses[i]))
  }
  mesh.animate(0)
  return mesh
}
