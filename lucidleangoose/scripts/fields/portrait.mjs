// Plates of the two adult sitters. A single head frame carries the facial
// planes, soft cheek, features and hair. Distances are in units of stature.
import { Euler, Quaternion, Ray, Vector3 } from 'three'
import { compileField } from '../../src/engine/field-program.js'
import { intersectField } from '../../src/engine/field-sample.js'
import { bone, egg, mat, sweep, smooth, xf } from './kit.mjs'

const hair = mat('plain', [0.094, 0.047, 0.025])
const shade = mat('plain', [0.22, 0.114, 0.077])
const line = mat('plain', [0.063, 0.037, 0.026])
const lip = mat('plain', [0.36, 0.12, 0.094])
const light = mat('plain', [0.88, 0.7, 0.47])

// Locate a mark on the actual blended contour during authoring.
export function frontOf(root, channels = {}) {
  const program = compileField({ version: '2.0', fieldVersion: 1, root, channels })
  const forward = new Vector3(0, 0, 1)
  return (x, y) => {
    const hit = intersectField(program, new Ray(new Vector3(x, y, 0.3), new Vector3(0, 0, -1)), { epsilon: 1e-6 })
    if (!hit) throw Error('Missing surface at ' + x + ', ' + y)
    const q = new Quaternion().setFromUnitVectors(forward, hit.normal)
    const angle = new Euler().setFromQuaternion(q, 'YXZ')
    return { point: hit.point.toArray(), turn: [angle.x, angle.y, angle.z].map((x) => (x * 180) / Math.PI) }
  }
}

export function portrait({ profile, turn, pivot, body, bonePaint, fat, bare, pads, skeleton, add }) {
  const { jaw, nose, hairStyle, brow, headScale = 1 } = profile
  if (!Number.isFinite(headScale) || headScale <= 0) throw new RangeError('Expected a positive head scale')
  const q = new Quaternion().setFromEuler(new Euler(...turn.map((v) => (v * Math.PI) / 180), 'YXZ'))
  const local = (u, v, w) =>
    new Vector3(u, v, w)
      .multiplyScalar(headScale)
      .applyQuaternion(q)
      .add(new Vector3(...pivot))
      .toArray()
  const region = (label, k, shapes) => add(label, xf(smooth(k, ...shapes), pivot, turn, headScale))
  const skull = [
    egg([0, 0.012, -0.009], [0.04, 0.049, 0.051], bonePaint, [8, 0, 0]),
    egg([0, -0.008, 0.016], [0.035, 0.037, 0.031], bonePaint),
    egg([0, -0.029, 0.018], [0.029 * jaw, 0.023, 0.024], bonePaint, [-8, 0, 0]),
    egg([0, -0.048, 0.029], [0.015 * jaw, 0.009, 0.0105], bonePaint),
    bone([0, 0.006, 0.043], [0, -0.018, 0.045 + nose], 0.0037, 0.0039, bonePaint),
  ]
  const face = [],
    details = [],
    eyes = [],
    cheeks = []
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z]
    skull.push(
      bone(p(0.03, -0.013, -0.002), p(0.026 * jaw, -0.033, 0.002), 0.004, 0.005, bonePaint),
      bone(p(0.026 * jaw, -0.033, 0.002), p(0.008, -0.05, 0.03), 0.005, 0.005, bonePaint),
      egg(p(0.021, -0.012, 0.028), [0.014, 0.011, 0.014], bonePaint, [0, s * 18, 0]),
      bone(p(0.005, 0.005, 0.043), p(0.025, 0.006, 0.03), brow * 0.82, 0.003, bonePaint),
    )
    if (skeleton) {
      details.push(
        egg(p(0.017, -0.004, 0.042), [0.011, 0.009, 0.006], shade, [0, s * 22, 0]),
        egg(p(0.002, -0.02, 0.05), [0.0038, 0.007, 0.004], shade),
        bone([0, -0.035, 0.043], p(0.014, -0.035, 0.039), 0.001, 0.001, shade),
      )
      continue
    }
    face.push(
      egg(p(0.04, -0.009, -0.004), [0.0054, 0.011, 0.007], body, [-15, 0, 0]),
      egg(p(0.005, -0.019, 0.046), [0.0041, 0.003, 0.0046], body),
      egg(p(0.015, -0.023, 0.025), [0.016 * jaw, 0.022, 0.015], body),
    )
    cheeks.push(egg(p(0.019, -0.019, 0.024), [0.014, 0.015, 0.017], fat, [0, s * 18, 0]))
  }
  if (!skeleton) {
    face.push(
      egg([0, -0.032, 0.033], [0.017, 0.011, 0.011], body),
      egg([0, -0.018, 0.045 + nose], [0.0047, 0.0035, 0.004], body),
    )
  }
  const planes = [...skull, ...face, ...(bare ? cheeks : [])]
  region('Skull', 0.006, planes)
  if (!skeleton) {
    const place = frontOf(smooth(0.006, ...planes))
    for (const s of [-1, 1]) {
      // Fit each quadratic to the two corners and a measured middle
      // point on the face. Offsets are from the local surface.
      function arc(group, a, mid, b, widths, pigment) {
        function locate([x, y, dz]) {
          const p = place(s * x, y).point
          p[2] += dz
          return p
        }
        const start = locate(a),
          end = locate(b)
        const control = locate(mid).map((x, i) => 2 * x - 0.5 * (start[i] + end[i]))
        group.push(sweep(start, control, end, widths, pigment))
      }
      const eye = place(s * 0.016, -0.004)
      const [x, y, z] = eye.point
      eyes.push(
        egg([x, y, z - 0.0015], [0.0092, 0.0038, 0.0035], light, [0, s * 23, 0]),
        egg([x, y, z + 0.0018], [0.0028, 0.0028, 0.0009], shade, [0, s * 21, 0]),
        egg([x, y, z + 0.0026], [0.0015, 0.0016, 0.00045], line, [0, s * 21, 0]),
      )
      arc(eyes, [0.007, -0.0047, 0], [0.016, -0.0012, 0.0014], [0.025, -0.003, 0], [0.00025, 0.00135, 0.00034], line)
      arc(eyes, [0.008, -0.0048, 0], [0.016, -0.0073, 0.0006], [0.025, -0.0032, 0], [0.00035, 0.0013, 0.00048], body)
      arc(details, [0.006, 0.005, 0], [0.018, 0.008, 0.0003], [0.029, 0.004, 0], [0.00075, brow * 0.48, 0.00025], hair)
      const nostril = place(0.0044 * s, -0.0203)
      details.push(egg(nostril.point, [0.00155, 0.00065, 0.00045], shade, nostril.turn))
      const corner = -0.0308 + s * 0.0006
      arc(details, [0, -0.0304, 0.0001], [0.005, -0.03, 0.00055], [0.0135, corner, 0], [0.001, 0.0024, 0.0003], lip)
      arc(details, [0, -0.0343, 0], [0.006, -0.0341, 0.0004], [0.0135, corner, 0], [0.0016, 0.0024, 0.0003], lip)
      arc(
        details,
        [0, -0.0321, 0.0014],
        [0.006, -0.0321, 0.0012],
        [0.0135, corner, 0.0002],
        [0.00045, 0.00063, 0.00032],
        line,
      )
    }
    region('Eyes', 0.00028, eyes)
  }
  if (pads && !bare) region('Cheeks', 0.003, cheeks)
  region('Features', 0.00025, details)
  if (bare) {
    const locks = [
      egg([0, 0.024, -0.016], [0.043, 0.0455, 0.052], hair, [7, 0, 0]),
      egg([0, -0.005, -0.035], [0.039, 0.039, 0.031], hair),
    ]
    if (hairStyle === 'knot') {
      // Part just left of centre, sweep over the temples, gather at the nape.
      locks.push(egg([-0.004, -0.014, -0.064], [0.035, 0.031, 0.033], hair, [0, 0, -12]))
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) {
          locks.push(
            sweep(
              [0.008, 0.037 + 0.005 * j, 0.039 - 0.008 * j],
              [s * (0.048 + 0.003 * j), 0.054 - 0.003 * j, 0.042 - 0.011 * j],
              [s * (0.036 + 0.002 * j), 0.003 - 0.005 * j, 0.011 - 0.006 * j],
              [0.006, 0.012, 0.0075],
              hair,
            ),
          )
          locks.push(
            sweep(
              [s * 0.039, 0.009, -0.002 - 0.005 * j],
              [s * (0.052 - 0.001 * j), -0.032 - 0.004 * j, -0.022],
              [s * 0.009, -0.023 - 0.003 * j, -0.067],
              [0.007, 0.014, 0.011],
              hair,
            ),
          )
        }
      locks.push(
        sweep([-0.034, 0.02, 0.025], [-0.048, -0.004, 0.024], [-0.031, -0.028, 0.018], [0.004, 0.003, 0.0006], hair),
        sweep([0.035, 0.011, 0.022], [0.045, -0.01, 0.016], [0.034, -0.023, 0.013], [0.004, 0.0026, 0.00045], hair),
      )
    } else {
      for (let j = -5; j <= 5; j++) {
        const h = 0.036 - j * j * 0.00062 + 0.0035 * Math.sin(j * 2.4)
        locks.push(
          egg(
            [j * 0.0074, h, 0.036 - j * j * 0.00099],
            [0.009, 0.011 + 0.003 * Math.cos(j * 2), 0.012],
            hair,
            [10, 0, -27],
          ),
        )
      }
      for (const s of [-1, 1]) {
        locks.push(bone([s * 0.036, 0.021, 0.01], [s * 0.038, -0.011, 0.004], 0.007, 0.003, hair))
        for (let j = 0; j < 3; j++)
          locks.push(egg([s * (0.034 - j * 0.008), 0.028 + j * 0.009, -0.005], [0.012, 0.014, 0.028], hair))
      }
    }
    region('Hair', 0.0016, locks)
    const strands = []
    if (hairStyle === 'knot') {
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const d = i * 0.003
          strands.push(
            sweep(
              [0.008, 0.033 + d, 0.041 - d * 0.43],
              [s * (0.041 + d * 0.36), 0.046 + d, 0.049 - d * 0.56],
              [s * (0.033 + d), 0.007 - d * 0.3, 0.019 - d * 0.5],
              [0.0007, 0.0029, 0.0009],
              hair,
            ),
          )
        }
    } else {
      for (let i = -5; i <= 5; i++) {
        const x = i * 0.0066,
          z = 0.042 - i * i * 0.00083,
          y = 0.031 - i * i * 0.00054
        strands.push(
          sweep(
            [x - 0.005, y - 0.005 + 0.003 * Math.sin(i * 2), z - 0.001],
            [x - 0.001, y + 0.007, z + 0.01],
            [x + 0.007, y + 0.011, z - 0.003],
            [0.0016, 0.0054, 0.0036],
            hair,
          ),
        )
      }
    }
    region('Locks', 0.001, strands)
  }
  return local
}
