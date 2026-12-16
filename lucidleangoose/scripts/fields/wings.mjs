// Each wing is one hand. The joint locations are shared between the finger
// and both adjacent sails so the membrane stays attached as the hand opens.
import { Quaternion, Vector3 } from 'three'
import { v, op, scalar, color, ref, union, smooth, mirror, xf, mat, egg, bone, web } from './kit.mjs'

const plus = (a, b) => op('add', a, b)
const times = (a, b) => op('mul', a, b)
const blend = (a, b, t) => op('mix', a, b, t)
const vec = (a, b, t = 1) => a.map((x, i) => +(x + t * b[i]).toFixed(4))
import { SQUIBB_SHOULDER } from '../../src/worlds/squibb-body.js'
// the wing hangs from the second girdle's shoulder (moved back 0.2 m on 2026-12-16: docs/squibb-anatomy-20261215.md
// section 9); its points below are authored about the old shoulder (z 0.35) and carried with it
const AUTHORED = [1.07, 3.1, 0.35]
const shoulder = [...SQUIBB_SHOULDER]
const local = (p) => vec(p, AUTHORED, -1)
const wrist = local([3.52, 7.17, 0.05])
const elbow = local([2.41, 4.2, -1.38])
const rays = [
  [
    [5.13, 7.11, -0.29],
    [7.1, 6.07, -1.04],
    [8.1, 4.38, -1.48],
    [8.22, 3.67, -1.65],
  ],
  [
    [4.96, 6.39, -0.63],
    [6.64, 4.6, -1.74],
    [7.51, 2.43, -2.4],
    [7.56, 1.72, -2.63],
  ],
  [
    [4.53, 5.75, -0.82],
    [5.72, 3.62, -2.01],
    [5.96, 1.88, -3.19],
    [5.91, 1.28, -3.66],
  ],
  [
    [3.88, 5.31, -1.14],
    [4.26, 3.73, -2.38],
    [4.09, 2.08, -3.78],
    [3.77, 1.36, -4.24],
  ],
  [
    [2.91, 5.79, -0.54],
    [2.41, 4.2, -1.38],
    [1.53, 3.15, -2.03],
    [0.71, 2.34, -2.68],
  ],
].map((digit) => digit.map(local))

// Tuck the outer fingers aft while keeping the two long wing bones,
// the wrist and the inner membrane pinned at their authored lengths.
const tucked = [
  [
    [4.16, 6.59, -1.42],
    [4.79, 5.91, -3.67],
    [5.04, 4.48, -5.36],
    [4.98, 3.49, -6.41],
  ],
  [
    [4.07, 6.17, -1.58],
    [4.34, 4.93, -3.79],
    [4.24, 3.28, -5.03],
    [4.05, 2.18, -5.59],
  ],
  [
    [3.82, 5.71, -1.42],
    [3.89, 4.31, -3.19],
    [3.67, 2.98, -4.01],
    [3.48, 1.64, -4.76],
  ],
  [
    [3.46, 5.27, -1.16],
    [3.32, 3.88, -2.38],
    [2.77, 2.61, -3.26],
    [2.59, 1.72, -3.62],
  ],
].map((digit) => digit.map(local))

const indigo = mat('scale', [0.027, 0.042, 0.075])
const slate = mat('scale', [0.044, 0.069, 0.108])
const gold = mat('horn', [0.219, 0.106, 0.047])
const pearl = mat('horn', [0.72, 0.55, 0.36])
const tip = mat('horn', [0.425, 0.262, 0.151])

// Cut each hinge back on both sides. This rounds the whole outline instead
// of hiding abrupt bends under beads. The skin and spar share these exact
// seven intervals through the entire opening motion.
const path = ([a, b, c, d]) => [
  wrist,
  blend(wrist, a, 0.78),
  blend(a, b, 0.17),
  blend(a, b, 0.72),
  blend(b, c, 0.23),
  blend(b, c, 0.75),
  blend(c, d, 0.29),
  d,
]
// The inside selvedge runs down the forearm and along the flank, so the
// elbow itself stays on this outline instead of being rounded away.
const [fore, , hip, root] = rays[4]
const mid = (a, b, t) => vec(a, vec(b, a, -1), t)
const inner = [
  wrist,
  mid(wrist, fore, 0.67),
  fore,
  elbow,
  mid(elbow, hip, 0.45),
  hip,
  mid(hip, root, 0.52),
  root,
]
const stations = (key) => [wrist, ...Array.from({ length: 7 }, (_, j) => v(key + (j + 1)))]

function sail(defs) {
  const a = stations('a'),
    b = stations('b')
  // The middle of each bay bows back in a gust. The scalloped edge curves
  // into the same fold, independent of the angle between its two supports.
  const fold = (i, z) => plus(blend(a[i], b[i], 0.5), [0, 0, times(z, v('sag'))])
  const hem = (x, t) => blend(blend(a[7], b[7], x), blend(a[4], b[4], x), times(t, v('hollow')))
  defs.WingBay = ref('SailFold', {
    crown: fold(3, 0.63),
    waist: fold(4, 1),
    lip1: hem(0.116, 0.435),
    lip2: hem(0.294, 0.834),
    lip3: hem(0.5, 1),
    lip4: hem(0.695, 0.805),
    lip5: hem(0.895, 0.396),
  })
  const p = v('crown'),
    q = v('waist'),
    lip = v('lip3')
  const pigment = mat('wing', v('sailColor'), 0.095)
  const panel = (l, m, n) => web(l, m, n, 0.027, pigment)
  const fan = (pivot, ...edge) => edge.slice(1).map((point, i) => panel(pivot, edge[i], point))
  // The leading triangle and subsequent strips always share whole edges.
  // Keep each local blend short so grazing rays can skip neighbouring ribs.
  const tegument = (i, j) =>
    union(
      smooth(0.018, ...fan(p, i[2], i[3], i[4], q)),
      smooth(0.016, ...fan(q, i[4], i[5], i[6], i[7], ...j, lip)),
    )
  const vein = mat('wing', times(v('sailColor'), [0.56, 0.38, 0.43]), 0.032)
  defs.SailFold = union(
    smooth(
      0.018,
      panel(wrist, a[1], b[1]),
      panel(a[1], a[2], b[1]),
      panel(b[1], a[2], b[2]),
      panel(a[2], p, b[2]),
    ),
    tegument(a, [v('lip1'), v('lip2')]),
    tegument(b, [v('lip5'), v('lip4')]),
    // A raised tendon under tension, faint at the trailing edge.
    smooth(
      0.012,
      bone(blend(a[2], b[2], 0.48), p, 0.037, 0.037, vein),
      bone(p, q, 0.037, 0.034, vein),
      bone(q, lip, 0.034, 0.021, vein),
    ),
  )
}

// Two local blends overlap on a shared straight span. Their union has the
// same tangent along the join without evaluating the entire finger per ray.
function digit(defs) {
  const pts = stations('d')
  const r = [0.148, 0.103, 0.088, 0.072, 0.061, 0.046, 0.038, 0.03].map((x) => times(x, v('girth')))
  const paint = [slate, slate, indigo, indigo, indigo, indigo, gold]
  const span = (i) => bone(pts[i], pts[i + 1], r[i], r[i + 1], paint[i])
  const joint = times(0.028, v('girth'))
  defs.WingDigit = union(
    smooth(joint, span(0), span(1), span(2), span(3)),
    smooth(joint, span(3), span(4), span(5), span(6)),
    xf(ref('WingClaw'), pts[7], [4, 0, v('curl')], v('girth')),
  )
  defs.WingClaw = smooth(
    0.014,
    bone([0, 0, 0], [-0.028, -0.136, -0.015], 0.034, 0.031, gold),
    bone([-0.028, -0.136, -0.015], [-0.093, -0.249, 0.012], 0.031, 0.021, tip),
    bone([-0.093, -0.249, 0.012], [-0.218, -0.319, 0.093], 0.021, 0.004, pearl),
  )
  defs.WingBarb = smooth(
    0.027,
    bone([0, 0, 0], [0.104, 0.22, -0.036], 0.101, 0.068, slate),
    bone([0.104, 0.22, -0.036], [0.244, 0.343, -0.119], 0.068, 0.036, indigo),
    bone([0.244, 0.343, -0.119], [0.426, 0.423, -0.248], 0.036, 0.004, gold),
  )
}

// A single continuous wrist with a recurved thumb and a swept opposing spur.
function thumb(defs) {
  const palm = [0, 0, 0]
  const claw = (points, radii, materials) =>
    points.slice(1).map((p, i) => bone(points[i], p, radii[i], radii[i + 1], materials[i]))
  defs.WingThumb = union(
    smooth(
      0.071,
      egg([-0.02, -0.07, 0.005], [0.319, 0.391, 0.291], slate, [15, 14, -19]),
      ...claw(
        [
          palm,
          [-0.121, 0.322, 0.105],
          [-0.348, 0.562, 0.312],
          [-0.611, 0.677, 0.584],
          [-0.832, 0.64, 0.84],
          [-0.964, 0.485, 1.06],
          [-0.98, 0.298, 1.224],
        ],
        [0.232, 0.174, 0.129, 0.089, 0.052, 0.026, 0.004],
        [slate, indigo, gold, tip, tip, pearl],
      ),
    ),
    smooth(
      0.052,
      ...claw(
        [
          palm,
          [0.054, 0.338, -0.232],
          [0.231, 0.62, -0.438],
          [0.497, 0.805, -0.684],
          [0.803, 0.871, -0.924],
        ],
        [0.207, 0.139, 0.092, 0.043, 0.004],
        [indigo, slate, indigo, gold],
      ),
    ),
  )
}

// Open the fan into a lifting surface. A flight stroke rotates the arm
// outwards 56° in its neutral pose. Counter-rotate the hand and twist it
// about its leading edge. Bake Rodrigues coefficients into plain Lucid
// vectors, so each finger swings in an arc instead of shrinking halfway.
const zAxis = new Vector3(0, 0, 1),
  xAxis = new Vector3(1, 0, 0)
const rotate = (axis, angle) => new Quaternion().setFromAxisAngle(axis, (angle * Math.PI) / 180)
const deployment = rotate(zAxis, 56).multiply(rotate(xAxis, 52)).multiply(rotate(zAxis, 24))
const arc = 2 * Math.acos(deployment.w)
const axis = new Vector3(deployment.x, deployment.y, deployment.z).normalize()
const tuple = (p) => p.toArray().map((x) => +x.toFixed(5))
function deploy(rest, start, travel) {
  const r = new Vector3().fromArray(rest).sub(new Vector3().fromArray(wrist))
  const cross = new Vector3().crossVectors(axis, r)
  const towards = new Vector3().crossVectors(axis, cross)
  return op(
    'add',
    blend(start, rest, v('airfoil')),
    times(tuple(cross), v('arcSin')),
    times(tuple(towards), v('arcBend')),
    times(travel * travel, v('tipLag')),
  )
}
function fan(defs) {
  const parts = [],
    args = {}
  const point = (i, j) => v('ray' + i + '_' + j)
  const edge = (i, prefix) =>
    Object.fromEntries(Array.from({ length: 7 }, (_, j) => [prefix + (j + 1), point(i, j + 1)]))
  for (let i = 0; i < 5; i++) {
    const controls = rays[i].map((rest, j) => {
      if (i === 4) return rest
      const travel = [0.22, 0.54, 0.86, 1][j]
      const delta = [
        [0.81, 2.2, 1.9],
        [1.28, 1.73, 1.42],
        [1.16, 1.06, 1.08],
        [0.68, 0.54, 0.52],
      ][i]
      const open = blend(vec(rest, delta, -0.31 * travel), vec(rest, delta, 0.69 * travel), v('spread'))
      return deploy(rest, blend(open, tucked[i][j], v('foldWings')), travel)
    })
    ;(i === 4 ? inner : path(controls)).forEach((p, j) => {
      if (j) args[point(i, j).var] = p
    })
    if (i === 4) break
    parts.push(
      ref('WingDigit', {
        ...edge(i, 'd'),
        girth: [1.48, 1.07, 0.97, 0.91][i],
        curl: [4, -2, -6, -12][i],
      }),
    )
    parts.push(
      ref('WingBay', {
        ...edge(i, 'a'),
        ...edge(i + 1, 'b'),
        hollow: [0.327, 0.462, 0.394, 0.341][i],
        sag: plus(
          -0.192,
          // the free ripple on its own clock only on the ground: in the air the billow follows the beat (wind)
          plus(times(0.092, v('wind')), times(times(0.064, op('sub', 1, v('airfoil'))), op('sin', plus(i * 1.23, times(3.04, v('time')))))),
        ),
      }),
    )
  }
  // Alternating sizes on the leading edge, raked toward the wing tip.
  for (const [j, u, angle, size] of [
    [0, 0.45, -9, 0.64],
    [0, 0.84, -16, 0.91],
    [1, 0.62, -26, 0.61],
    [2, 0.27, -34, 0.99],
    [2, 0.79, -43, 0.73],
    [3, 0.57, -52, 0.51],
    [4, 0.31, -64, 0.35],
  ]) {
    parts.push(
      xf(ref('WingBarb'), blend(j ? point(0, j) : wrist, point(0, j + 1), u), [0, 6, angle], size),
    )
  }
  defs.WingFan = union(...parts)
  return ref('WingFan', args)
}

export function wings() {
  const params = {
    wingSpan: scalar(0.979, 0.73, 1.09, 'Uniform length of each wing from its shoulder pivot.'),
    sailColor: color(
      [0.349, 0.042, 0.024],
      'Pigment of the translucent membrane between all four pairs of digits.',
    ),
    wingFlutter: scalar(
      3,
      0,
      9,
      'Independent gust response in degrees. Zero locks the mirrored wings together.',
    ),
    strokeAngle: scalar(8, 0, 17, 'Rotation in degrees per unit of wing beat.'),
    thumbLength: scalar(1, 0.76, 1.34, 'Length of the paired talons above the wrists.'),
  }
  const defs = {}
  digit(defs)
  thumb(defs)
  sail(defs)
  const fist = fan(defs)
  const muscle = local([1.84, 3.79, -0.312])
  const shoulderBase = [0, 0, 0]
  const tendon = bone(elbow, fore, 0.197, 0.133, indigo)
  const turn = [
    plus(times(1.82, v('wind')), times(3.7, v('beat'))),
    times(-5.4, v('spread')),
    plus(
      times(v('strokeAngle'), v('beat')),
      times(
        v('wingFlutter'),
        times(v('wind'), op('sin', plus(times(2.42, v('time')), times(0.93, v('sideX'))))),
      ),
    ),
  ]
  const flex = (child) =>
    xf(
      xf(
        child,
        elbow.map((x) => -x),
      ),
      elbow,
      times(
        op('sub', 1, v('airfoil')),
        blend(turn, [-4.6, 0, times(v('wingRock'), v('sideX'))], v('foldWings')),
      ),
    )
  const talon = xf(ref('WingThumb'), wrist, null, v('thumbLength'))
  const skin = mat('wing', times([0.58, 0.53, 0.68], v('sailColor')))
  // Carry one span through the elbow blend on both sides of the pivot.
  // Arm and elbow move independently but join along the same tendon.
  defs.WingForearm = union(
    smooth(
      0.081,
      tendon,
      bone(fore, inner[1], 0.133, 0.147, indigo),
      bone(inner[1], wrist, 0.147, 0.208, slate),
      bone(elbow, hip, 0.131, 0.085, indigo),
      bone(hip, root, 0.085, 0.049, indigo),
    ),
    talon,
    ...[
      [elbow, fore, 0.24, 0.95],
      [elbow, fore, 0.63, 0.76],
      [fore, wrist, 0.06, 1.21],
      [fore, wrist, 0.47, 0.99],
      [fore, wrist, 0.78, 0.62],
    ].map(([a, b, u, scale]) => xf(ref('WingBarb'), mid(a, b, u), [12, -12, 64], scale)),
    smooth(
      0.024,
      web(muscle, elbow, inner[4], 0.039, skin),
      web(muscle, inner[4], hip, 0.039, skin),
      web(muscle, hip, inner[6], 0.039, skin),
      web(muscle, inner[6], root, 0.039, skin),
      web(shoulderBase, muscle, root, 0.039, skin),
    ),
    fist,
  )
  const biceps = mid(shoulderBase, muscle, 0.68)
  const ulna = mid(muscle, elbow, 0.46)
  const spur = vec(elbow, [0.087, 0.308, -0.46])
  const bilateral = (name) =>
    blend(v('right' + name), v('left' + name), plus(0.5, times(0.5, v('sideX'))))
  const sweep = times(arc, v('airfoil'))
  defs.WingArm = union(
    smooth(
      0.142,
      bone(shoulderBase, biceps, 0.39, 0.341, slate),
      bone(biceps, muscle, 0.341, 0.334, slate),
      bone(muscle, ulna, 0.334, 0.254, indigo),
      bone(ulna, elbow, 0.254, 0.197, indigo),
      flex(tendon),
      bone(elbow, spur, 0.143, 0.079, indigo),
      bone(spur, vec(elbow, [0.179, 0.461, -1.011]), 0.079, 0.005, tip),
    ),
    ...[0.06, 0.44, 0.76].map((u, i) =>
      xf(ref('WingBarb'), mid(muscle, elbow, u), [6, 12, 28], 1.2 - 0.12 * i),
    ),
    flex(
      ref('WingForearm', {
        arcSin: op('sin', sweep),
        arcBend: op('sub', 1, op('cos', sweep)),
        tipLag: bilateral('WingLag'),
      }),
    ),
  )
  defs.Wings = mirror(
    xf(
      ref('WingArm'),
      plus(
        [shoulder[0], plus(shoulder[1], times(0.061, v('breath'))), shoulder[2]],
        bilateral('Shoulder'),
      ),
      blend(
        [times(2.36, v('beat')), times(2.8, v('wind')), times(2.1, v('spread'))],
        bilateral('Stroke'),
        v('airfoil'),
      ),
      v('wingSpan'),
    ),
  )
  return { defs, params, root: ref('Wings') }
}
