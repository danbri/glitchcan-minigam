// Authoring pass only. All geometry, template calls and live joint expressions
// below are exported as ordinary nodes in the scene document.
import { v, op, scalar, color, ref, union, smooth, mirror, xf, egg, web, bone, mat } from './kit.mjs'

const mul = (a, b) => op('mul', a, b)
const add = (a, b) => op('add', a, b)
const mix = (a, b, u) => op('mix', a, b, u)
const round = (x) => Math.round(x * 10000) / 10000
const xyz = (...p) => p.map(round)
const row = (count, fn) => Array.from({ length: count }, (_, i) => fn(i))

export function body() {
  const params = {
    bodyHide: color([0.03, 0.054, 0.096], 'Skin beneath the armour'),
    bodyPlate: color([0.081, 0.13, 0.19], 'Overlapping armour on the neck, spine and limbs'),
    throatBrass: color([0.236, 0.114, 0.053], 'Throat and belly plates'),
    crestHeight: scalar(1, 0.28, 1.65, 'Swept spines on the back and neck'),
    talonReach: scalar(1, 0.55, 1.55, 'Length of the hooked claws on all four paws'),
    tailBarbs: scalar(1, 0.25, 1.7, 'Height of the serrated tail ridge'),
    ventHeat: scalar(1, 0, 2, 'Light leaking beneath the neck plates'),
  }
  const defs = {}
  const hide = mat('scale', v('bodyHide')),
    plate = mat('scale', v('bodyPlate'))
  const brass = mat('belly', v('throatBrass')),
    black = mat('horn', [0.036, 0.044, 0.053])
  const bronze = mat('horn', [0.465, 0.262, 0.109]),
    ivory = mat('horn', [0.79, 0.605, 0.37])
  const deep = mat('scale', [0.048, 0.081, 0.126])
  const ember = mat(
    'gem',
    [0.93, 0.134, 0.023],
    mul(v('ventHeat'), add(0.26, add(mul(1.4, v('alert')), mul(2.6, v('fire'))))),
  )

  // A recurved blade. The edge tapers from a flattened web into a hard
  // point. Sweep changes the profile without moving the buried root.
  const tip = [0, add(0.83, mul(0.22, v('sweep'))), mul(-1.17, v('sweep'))]
  const bend = [0, 0.704, mul(-0.495, v('sweep'))]
  defs.DorsalSpur = smooth(
    0.044,
    bone([0, 0, 0], [0, 0.41, -0.15], 0.211, 0.14, deep),
    bone([0, 0.41, -0.15], bend, 0.142, 0.084, black),
    web([0, 0.07, 0.035], [0, 0.02, -0.71], bend, 0.061, black),
    bone(bend, tip, 0.087, 0.003, bronze),
  )
  const spur = (p, angles, size, sweep = 1) => xf(ref('DorsalSpur', { sweep }), p, angles, size)

  // Narrow the waist behind the barrel of the chest. The roots of the
  // shoulder blades pass under the wing roots, down toward the elbows.
  const lung = (shape) =>
    xf(
      shape,
      [0, add(mul(0.027, v('breath')), mul(0.047, v('alert'))), 0],
      null,
      add(1, mul(0.023, v('breath'))),
    )
  defs.Ribcage = union(
    egg(add([0, 2.19, -2.16], v('pelvisShift')), [1.36, 1.04, 1.45], hide, [8, 0, 0]),
    egg(
      add([0, 2.36, -1.05], mix(v('pelvisShift'), v('chestShift'), 0.48)),
      [1.14, 0.94, 2.04],
      hide,
      [-5, 0, 0],
    ),
    egg(add([0, 2.335, 0.47], v('chestShift')), [1.57, 1.44, 1.995], hide, [5, 0, 0]),
    mirror(bone([0.85, 3.03, -0.87], [1.38, 2.86, 0.925], 0.323, 0.512, deep)),
    egg(add([0, 1.54, 0.48], v('chestShift')), [0.967, 0.684, 1.71], brass, [1, 0, 0]),
  )
  defs.Thorax = smooth(
    0.387,
    lung(ref('Ribcage')),
    bone(add([0, 2.19, -2.06], v('pelvisShift')), v('tail1'), 1.068, 0.876, hide),
    bone(add([0, 2.39, 0.4], v('chestShift')), add([0, 2.63, 1.46], v('chestShift')), 1.383, 1.15, hide),
  )
  // Each chevron grows out of the back, sweeps over the ribs, and ends
  // in a thin free trailing edge. Keep generous gaps of exposed hide.
  defs.RibScales = union(
    smooth(
      0.078,
      web([0.07, 0.02, 0.25], [0.12, 0.06, -0.59], [0.66, -0.175, -0.04], 0.1, deep),
      web([0.66, -0.175, -0.04], [0.12, 0.06, -0.59], [0.87, -0.247, -0.86], 0.062, plate),
      bone([0.12, -0.002, 0.057], [0.87, -0.244, -0.89], 0.124, 0.021, plate),
    ),
    bone([0.64, -0.143, -0.57], [0.963, 0.113, -1.143], 0.109, 0.003, black),
  )
  defs.Mantle = lung(
    union(
      ...[
        [-2.74, 3.127, 0.672],
        [-2.18, 3.28, 0.79],
        [-1.58, 3.342, 0.724],
        [-0.99, 3.426, 0.792],
        [-0.38, 3.621, 1.04],
        [0.265, 3.742, 1.27],
        [0.904, 3.746, 1.135],
      ].map(([z, y, size], i) =>
        xf(
          union(
            spur([0, y - 0.124, z], [i < 4 ? 9 : 0, 0, 0], mul(v('crestHeight'), size), 1.073),
            mirror(xf(ref('RibScales'), [0, y - 0.044, z], [-8, 0, -3], round(0.787 + 0.231 * size))),
          ),
          mix(v('pelvisShift'), v('chestShift'), round(Math.min(1, i / 5))),
        ),
      ),
    ),
  )
  // Make a continuous catenary from the breast to the base of the skull.
  // Each station responds to the live neck in world coordinates. The
  // mantle turns independently of the throat during a sideways strike.
  const offset = op('sub', v('neck'), [0, 4, 3.65])
  const stations = [
    [[0, 2.413, 0.49], [0, 0, 0], 1.385, -5, 0],
    [[0, 2.485, 1.115], [0.028, 0.04, 0.084], 1.274, -13, 0.074],
    [[0, 2.637, 1.571], [0.085, 0.116, 0.196], 1.137, -27, 0.163],
    [[0, 2.911, 1.958], [0.183, 0.276, 0.344], 1.005, -43, 0.252],
    [[0, 3.261, 2.202], [0.284, 0.467, 0.473], 0.897, -55, 0.376],
    [[0, 3.626, 2.438], [0.42, 0.677, 0.603], 0.786, -53, 0.494],
    [[0, 3.882, 2.663], [0.567, 0.844, 0.727], 0.701, -36, 0.627],
    [[0, 4.018, 2.978], [0.724, 0.959, 0.842], 0.641, -14, 0.786],
    [[0, 4.051, 3.305], [0.871, 1, 0.935], 0.617, 1, 0.89],
    [[0, 4, 3.65], [1, 1, 1], 0.635, 6, 1],
  ].map(([p, weight, r, pitch, yaw], i) => ({
    pos:
      i === 9 ? v('neck') : add(add(p, mul(offset, weight)), mul(v('chestShift'), round(1 - weight[1]))),
    rot: add([pitch, 0, 0], mul(v('headTurn'), xyz(0.42 * yaw, yaw, 0.44 * yaw))),
    r,
  }))
  const arc = (a, b, paint, delta = 0) =>
    bone(
      stations[a].pos,
      stations[b].pos,
      round(stations[a].r + delta),
      round(stations[b].r + delta),
      paint,
    )
  defs.CervicalColumn = union(
    arc(0, 2, hide),
    arc(2, 3, hide),
    arc(3, 4, hide),
    arc(4, 5, hide),
    arc(5, 6, hide),
    arc(6, 7, hide),
    arc(7, 9, hide),
  )
  // Copper gular shield tucked into the chest. The underjaw curves forward
  // as the neck straightens. Hide the end joints deep in the cranium.
  const keel = (i, d) => add(stations[i].pos, d)
  const throat = [
    [[0, 1.54, 0.11], 0.667],
    [[0, 1.567, 1.251], 0.693],
    [keel(3, [0, -0.485, 0.318]), 0.678],
    [keel(5, [0, -0.322, 0.366]), 0.575],
    [keel(7, [0, -0.316, 0.062]), 0.453],
    [v('neck'), 0.473],
  ]
  defs.ThroatPlate = union(
    ...throat.slice(1).map(([p, r], i) => bone(throat[i][0], p, throat[i][1], r, brass)),
  )
  // A single lance-shaped scale replaces a ring of nodules. These
  // overlap like shingles; the dorsal and lateral ridges stand proud.
  defs.LanceScale = smooth(
    0.052,
    web([0.864, -0.351, 0.196], [0.908, 0.226, 0.251], [1.286, 0.187, -0.691], 0.089, deep),
    web([0.908, 0.226, 0.251], [0.679, 0.619, 0.071], [1.286, 0.187, -0.691], 0.074, plate),
    bone([0.931, 0.027, 0.147], [1.316, 0.198, -0.741], 0.139, 0.018, plate),
    bone([0.882, -0.234, 0.15], [1.249, 0.072, -0.563], 0.067, 0.019, black),
  )
  defs.NeckFan = union(
    spur([0, 0.871, -0.052], [-4, 0, 0], mul(v('crestHeight'), v('fanRise')), 0.926),
    mirror(
      union(
        ref('LanceScale'),
        xf(ref('LanceScale'), [0, 0, -0.063], [-4, 0, 39], 0.984),
        smooth(
          0.043,
          bone([0.85, 0.226, 0.024], [1.332, 0.373, -0.536], 0.162, 0.082, black),
          bone([1.332, 0.373, -0.536], [1.628, 0.419, -1.143], 0.084, 0.003, bronze),
        ),
        bone([0.958, -0.246, 0.055], [1.177, -0.087, -0.313], 0.039, 0.009, ember),
      ),
    ),
  )
  defs.Neck = union(
    smooth(0.244, ref('CervicalColumn'), ref('ThroatPlate')),
    ...stations
      .slice(1, -1)
      .map(({ pos, rot, r }, i) =>
        xf(
          ref('NeckFan', { fanRise: [0.771, 0.682, 0.703, 0.852, 1.026, 1.252, 1.168, 0.783][i] }),
          pos,
          rot,
          r,
        ),
      ),
  )

  // Elongate the middle digits, with a splayed stance under load.
  // The talon is a recurved sweep. Its root stays in the terminal
  // phalanx, and the tip touches the ground at all reach settings.
  const claw = (y, z) => [0, y, mul(z, v('reach'))]
  defs.Talon = smooth(
    0.029,
    bone(claw(0.205, 0), claw(0.276, 0.169), 0.148, 0.112, bronze),
    bone(claw(0.276, 0.169), claw(0.237, 0.358), 0.112, 0.081, ivory),
    bone(claw(0.237, 0.358), claw(0.145, 0.501), 0.081, 0.047, ivory),
    bone(claw(0.145, 0.501), claw(0.014, 0.598), 0.047, 0.002, ivory),
  )
  defs.Toe = union(
    smooth(
      0.087,
      bone([0, 0.294, -0.074], [0, 0.276, mul(0.61, v('length'))], 0.235, 0.205, hide),
      bone([0, 0.276, mul(0.61, v('length'))], [0, 0.192, v('length')], 0.199, 0.172, deep),
      egg([0, 0.373, mul(0.56, v('length'))], [0.134, 0.117, 0.317], plate, [17, 0, 0]),
    ),
    xf(ref('Talon', { reach: v('talonReach') }), [0, 0, v('length')]),
  )
  // The pad is part of the load-bearing limb field. The extensors fan
  // continuously out of the wrist instead of floating atop the toes.
  defs.FootPad = union(
    egg([0, 0.335, 0.056], [0.61, 0.351, 0.685], hide, [8, 0, 0]),
    mirror(bone([0.121, 0.547, -0.03], [0.32, 0.357, 0.589], 0.177, 0.118, deep)),
  )
  defs.Paw = union(
    ...row(4, (i) => {
      const s = i - 1.5
      return xf(
        ref('Toe', { length: [0.615, 0.839, 0.889, 0.673][i] }),
        xyz(0.25 * s, 0, 0.15 - 0.043 * Math.abs(s)),
        [0, 1 + 16 * s, 0],
      )
    }),
  )
  // Paired oblique ridges over the scapula. The smooth attachment is
  // buried in the muscle and the dark leading hook flares backwards.
  defs.ShoulderGuard = smooth(
    0.092,
    web([-0.55, 0.46, 0.16], [0.164, 0.19, 0.53], [0.517, -0.404, -0.182], 0.137, plate),
    web([0.517, -0.404, -0.182], [0.517, 0.107, -0.851], [-0.55, 0.46, 0.16], 0.099, deep),
    bone([-0.216, 0.323, 0.437], [0.525, -0.083, -0.032], 0.198, 0.116, plate),
    bone([0.525, -0.083, -0.032], [0.743, 0.167, -0.961], 0.119, 0.015, black),
  )
  // Bind each reflected limb to its own contact and joint channels.
  // The surface, armour and tendons use the same deformed joint chain.
  const limb = (name, joints) =>
    mirror(
      ref(
        name,
        Object.fromEntries(
          joints.map((j) => [j, mix(v('right' + j), v('left' + j), add(0.5, mul(0.5, v('sideX'))))]),
        ),
      ),
    )
  const span =
    (a, b) =>
    (p, w = 0) =>
      add(p, w === 0 ? v(a) : w === 1 ? v(b) : mix(v(a), v(b), w))
  const arm = span('Shoulder', 'Elbow')
  const forearm = span('Elbow', 'Wrist')
  const thigh = span('Hip', 'Knee')
  const calf = span('Knee', 'Hock')
  const rear = span('Hock', 'HindPaw')
  const foreFoot = add([1.91, 0, 2.07], v('ForePaw'))
  const hindFoot = add([1.643, 0, -2.389], v('HindPaw'))
  const hindTurn = add([0, 8, 0], v('HindTurn'))
  defs.Foreleg = union(
    // Humerus runs *back* to the elbow. The radius then rakes forward
    // and inward, transferring weight through a compressed carpus.
    smooth(
      0.225,
      bone(arm([1.19, 3.017, 0.814], 0), arm([1.934, 1.862, 0.324], 1), 0.607, 0.479, hide),
      egg(arm([1.702, 2.405, 0.96], 0.4), [0.602, 1.018, 0.667], deep, [23, -12, 32]),
      bone(arm([1.523, 2.59, 1.254], 0.28), arm([2.028, 1.842, 0.708], 0.87), 0.431, 0.397, hide),
      bone(forearm([1.987, 1.82, 0.489], 0), forearm([2.027, 1.447, 1.106], 0.356), 0.467, 0.42, hide),
      bone(forearm([2.027, 1.447, 1.106], 0.356), forearm([1.907, 0.542, 1.952], 1), 0.422, 0.343, hide),
      xf(ref('FootPad'), foreFoot, v('ForeTurn')),
    ),
    xf(ref('Paw'), foreFoot, v('ForeTurn')),
    xf(ref('ShoulderGuard'), arm([1.711, 2.986, 1.053], 0.07), [1, 7, 11], 1.142),
    xf(ref('ShoulderGuard'), arm([1.912, 2.588, 1.025], 0.33), [-4, 10, -4], 1.059),
    xf(ref('ShoulderGuard'), arm([2.035, 2.14, 0.884], 0.61), [-14, 10, -17], 0.824),
    // Pronounced olecranon, raised outer crest and two radial tendons.
    spur(arm([2.151, 1.945, 0.196], 1), [-47, -15, -22], 0.966, 1.111),
    smooth(
      0.077,
      web(
        forearm([2.253, 1.903, 0.515], 0),
        forearm([2.371, 1.497, 1.194], 0.35),
        forearm([2.127, 0.691, 1.823], 0.89),
        0.107,
        deep,
      ),
      bone(forearm([2.259, 1.942, 0.316], 0), forearm([2.428, 1.547, 0.915], 0.23), 0.153, 0.114, plate),
      bone(
        forearm([2.428, 1.547, 0.915], 0.23),
        forearm([2.157, 0.621, 1.866], 0.92),
        0.111,
        0.044,
        plate,
      ),
    ),
    smooth(
      0.081,
      bone(
        forearm([1.988, 1.955, 1.003], 0.17),
        forearm([2.043, 1.643, 1.397], 0.42),
        0.241,
        0.182,
        deep,
      ),
      bone(
        forearm([2.043, 1.643, 1.397], 0.42),
        forearm([1.823, 0.611, 2.081], 0.944),
        0.182,
        0.073,
        plate,
      ),
    ),
    smooth(
      0.055,
      bone(
        forearm([1.671, 0.824, 1.687], 0.88),
        forearm([1.442, 0.742, 1.515], 0.88),
        0.117,
        0.087,
        bronze,
      ),
      bone(
        forearm([1.442, 0.742, 1.515], 0.88),
        forearm([1.441, 0.473, 1.391], 0.88),
        0.09,
        0.003,
        ivory,
      ),
    ),
  )
  defs.Hindleg = union(
    // The femur drives forward to the stifle. Expose a deep negative
    // notch behind the hock so the crouch reads even in silhouette.
    smooth(
      0.262,
      egg(thigh([1.407, 2.314, -2.057], 0.264), [0.892, 1.255, 0.931], hide, [-22, 0, 24]),
      bone(thigh([1.251, 2.617, -2.235], 0), thigh([1.861, 1.514, -1.282], 1), 0.777, 0.54, deep),
      bone(calf([1.784, 1.46, -1.39], 0), calf([1.961, 0.958, -3.273], 1), 0.583, 0.349, hide),
      bone(calf([1.961, 0.958, -3.273], 1), rear([1.627, 0.432, -2.481], 1), 0.35, 0.358, hide),
      xf(ref('FootPad'), hindFoot, hindTurn, 0.917),
    ),
    xf(ref('Paw'), hindFoot, hindTurn, 0.917),
    xf(ref('ShoulderGuard'), thigh([1.713, 2.875, -1.918], 0.086), [3, 0, 14], 1.053),
    xf(ref('ShoulderGuard'), thigh([1.911, 2.457, -1.738], 0.325), [10, 9, 2], 1.034),
    smooth(
      0.193,
      bone(thigh([1.967, 2.479, -2.187], 0.26), thigh([2.202, 1.603, -1.367], 0.94), 0.369, 0.215, deep),
      bone(thigh([2.202, 1.603, -1.367], 0.94), calf([2.166, 1.308, -1.625], 0.17), 0.215, 0.168, plate),
      bone(calf([2.166, 1.308, -1.625], 0.17), calf([2.25, 1.037, -3.211], 0.92), 0.168, 0.073, deep),
    ),
    spur(calf([2.036, 1.147, -3.327], 1), [-34, -9, -21], 0.797, 0.89),
  )

  // Tail thickness follows the Verlet chain's floor constraint. The line
  // of the crest and the lance point track each segment's moving tangent.
  const girth = (i) => round(0.085 + 0.922 * Math.pow(1 - i / 13, 1.337))
  const along = (u, h) => add(mix(v('joint'), v('nextJoint'), u), [0, h, 0])
  const ridge = (u, rise) =>
    along(u, add(mul(0.82, v('girth')), mul(rise, mul(v('tailBarbs'), v('rise')))))
  defs.TailLink = bone(v('joint'), v('nextJoint'), v('girth'), v('endGirth'), hide)
  defs.TailBlade = smooth(
    0.037,
    bone(ridge(-0.38, -0.024), ridge(0.66, 0.001), v('baseWidth'), mul(0.816, v('baseWidth')), deep),
    web(ridge(-0.266, 0), ridge(1.035, 0), ridge(0.487, 0.755), mul(0.44, v('baseWidth')), plate),
    bone(ridge(-0.19, 0), ridge(0.487, 0.755), v('baseWidth'), mul(0.521, v('baseWidth')), black),
    bone(ridge(0.487, 0.755), ridge(1.27, 1.014), mul(0.534, v('baseWidth')), 0.004, bronze),
  )
  const link = (i) => ({
    joint: v('tail' + i),
    nextJoint: v('tail' + (i + 1)),
    girth: girth(i),
    endGirth: girth(i + 1),
  })
  const point = (t, dy) => add(mix(v('tail12'), v('tail13'), t), [0, dy, 0])
  defs.Stinger = union(
    smooth(
      0.067,
      bone(point(0.15, 0), point(1.07, 0.04), 0.117, 0.134, deep),
      bone(point(1.07, 0.04), point(1.945, 0.287), 0.136, 0.089, black),
      bone(point(1.945, 0.287), point(2.68, 0.736), 0.088, 0.003, bronze),
      web(point(0.72, 0.039), point(1.945, 0.287), point(1.45, 0.492), 0.053, plate),
    ),
    smooth(
      0.028,
      bone(point(1.091, 0.122), point(0.719, 0.495), 0.093, 0.046, black),
      bone(point(0.719, 0.495), point(0.147, 0.696), 0.047, 0.003, bronze),
    ),
  )
  defs.Tail = union(
    smooth(0.111, ...row(6, (i) => ref('TailLink', link(i)))),
    smooth(0.064, ...row(7, (i) => ref('TailLink', link(i + 6)))),
    ...row(12, (i) =>
      ref('TailBlade', {
        ...link(i),
        rise: round(0.184 + 0.466 * girth(i) + 0.153 * Math.sin(i * 0.675)),
        baseWidth: round(0.04 + 0.147 * girth(i)),
      }),
    ),
    ref('Stinger'),
  )
  defs.Carapace = union(
    ref('Thorax'),
    ref('Mantle'),
    ref('Neck'),
    limb('Foreleg', ['Shoulder', 'Elbow', 'Wrist', 'ForePaw', 'ForeTurn']),
    limb('Hindleg', ['Hip', 'Knee', 'Hock', 'HindPaw', 'HindTurn']),
    ref('Tail'),
  )
  return { params, defs, root: ref('Carapace') }
}
