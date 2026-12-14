// A handful of catalogue files mix full lengths with Lucid's half-extents,
// or cut away their own hull. Keep the actual files and importer intact.
// Gallery companions use the same Lucid vocabulary and can be exported.
const variable = (key) => ({ var: key })
const mul = (...args) => ({ expr: 'mul', args })
const add = (...args) => ({ expr: 'add', args })
const neg = (value) => ({ expr: 'neg', args: [value] })
const changes = {
  'ablation/whale-parametric-v3': 'Join the flippers, blend the shoulders, shape the flukes and soften the head texture.',
  'ships/cobra-mk3': 'Reposition the wing and bevel cutters to leave a connected hull.',
  'combined/cobra-vs-invaders': 'Use the same adjusted hull as the individual ship.',
  'ships/elite-wireframe': 'Join the hull struts at their endpoints.',
  'tut/constraints':
    'Match the arm segments to the joint spacing and lift the elbow above the work surface.',
  'objects/table': 'Use the specified leg height as a full length, up to the table top.',
}
export const adjustment = (entry) => changes[entry?.slug]
export function fitted(entry, original) {
  if (!adjustment(entry)) return original
  const doc = structuredClone(original)
  doc.meridianAdjustment = adjustment(entry)
  if (entry.slug === 'ablation/whale-parametric-v3') {
    adjustHumpback(doc)
  } else if (entry.slug === 'objects/table') {
    doc.defs.leg.params.h = mul(0.5, variable('legHeight'))
    doc.root.children[0].transform.translate[1] = mul(0.5, variable('legHeight'))
  } else if (entry.slug === 'tut/constraints') {
    doc.defs.armSegment.params.h = mul(0.5, variable('armLength'))
    const shoulder = doc.root.children[2]
    shoulder.transform.rotate[2] = neg(variable('shoulderAngle'))
    shoulder.child.children[2].transform.rotate[2] = variable('elbowAngle')
  } else if (entry.slug === 'ships/elite-wireframe') {
    // Each segment extends out along the local Y axis from its midpoint.
    const lines = doc.root.child.child.children
    const nose = [0, 0, 1.1],
      wing = [0.9, 0, 0.16],
      rear = [0.9, 0, -0.8]
    const front = [0, 0.2, 0.7],
      back = [0, 0.2, 0]
    function connect(i, a, b) {
      const [dx, dy, dz] = b.map((n, j) => n - a[j])
      const span = Math.hypot(dx, dy, dz)
      lines[i].params.h = span / 2
      lines[i].transform = {
        translate: a.map((x, j) => (x + b[j]) / 2),
        rotate: [
          (-Math.atan2(Math.hypot(dx, dz), dy) * 180) / Math.PI,
          dx === 0 && dz >= 0 ? 0 : (-Math.atan2(dx, dz) * 180) / Math.PI,
          0,
        ],
      }
    }
    connect(0, nose, wing)
    connect(1, wing, rear)
    connect(2, rear, [0, 0, -0.8])
    connect(3, [0, 0, -0.8], nose)
    connect(4, nose, front)
    connect(5, front, back)
    connect(6, back, [0, 0, -0.25])
    connect(7, [0, 0.2, 0.5], [0.23, 0, 0.5])
    connect(8, [0.5, 0, -0.8], [0.5, 0, -0.85])
  } else {
    const solo = entry.slug === 'ships/cobra-mk3'
    const hull = solo ? doc.root.child : doc.defs.cobraHull
    const [, wing, top, base, slot] = hull.children[0].children
    const offset = (x, n) => (solo ? add(x, mul(n, variable('explode'))) : x)
    wing.child.transform = { translate: [offset(0.807, 2.5), 0, 0.08], rotate: [0, 23.5, 0] }
    top.transform = { translate: [0, offset(0.49, 2), 0], rotate: [-14, 0, 0] }
    base.transform = { translate: [0, offset(-0.39, -2), 0], rotate: [6, 0, 0] }
    slot.params.size = [0.37, 0.25, 0.25]
    slot.transform = { translate: [0, 0, offset(-0.84, -2)], rotate: [-6, 0, 0] }
    if (solo) doc.root.transform.rotate[0] = -15
  }
  return doc
}

// Keep the rig and build each pectoral in a single shoulder-local frame.
// Rotating the shoulder then moves the entire paddle, including its underside.
function adjustHumpback(doc) {
  const [body, head, tail, , underside, dorsal, belly] = doc.root.children
  const v = variable
  const length = v('flipperLength')
  const width = v('flipperWidthAbsolute')
  const thick = mul(width, v('flipperThickness'))
  const girth = v('girthAtBlowhole')
  const blend = (k, ...children) => ({ type: 'smoothUnion', k, children })
  const oval = (radii, translate, color) => ({
    type: 'ellipsoid',
    params: { radii, color },
    transform: { translate },
  })
  const skin = v('bodyColor')
  const paddle = blend(
    0.21,
    oval([mul(0.66, length), mul(2.05, thick), mul(0.81, width)], [mul(0.55, length), 0, 0], skin),
    oval(
      [mul(0.62, length), mul(1.28, thick), mul(0.65, width)],
      [mul(1.26, length), 0, mul(-0.19, width)],
      skin,
    ),
  )
  const lining = oval(
    [mul(0.81, length), mul(1.19, thick), mul(0.6, width)],
    [length, mul(-0.82, thick), mul(-0.12, width)],
    underside.params.color,
  )
  const flippers = {
    type: 'mirror',
    axis: 'x',
    child: {
      ...blend(0.085, paddle, lining),
      transform: {
        translate: [mul(0.66, girth), -0.28, 3.15],
        rotate: [6, neg(v('flipperSweepAngle')), 16],
      },
    },
  }
  const [torso, hip] = body.child.children
  torso.params.radii[2] = mul(0.64, v('bodyLength'))
  torso.transform.translate[2] = 1.25
  hip.params.radii[2] = 4.05
  hip.transform.translate[2] = -4.85
  body.child.k = 1.12
  const [skull, nose] = head.child.child.children
  skull.params.radii[2] = 3.95
  nose.params.radii[0] = mul(0.76, girth, v('headWidth'))
  nose.params.radii[1] = mul(0.32, girth)
  head.child.amount = mul(0.13, v('tubercleSize'))
  head.child.scale = mul(0.18, v('tubercleCount'))
  const jaw = oval(
    [mul(0.88, girth, v('headWidth')), mul(0.36, girth), 3.67],
    [0, -0.42, 8.27],
    v('ventralColor'),
  )
  const eyes = {
    type: 'mirror',
    axis: 'x',
    child: oval(
      [0.134, 0.13, 0.16],
      [mul(1.045, girth, v('headWidth')), -0.02, 6.1],
      [0.004, 0.009, 0.012],
    ),
  }
  // Carve the trailing edge and centre notch in the same moving frame.
  const span = v('tailFlukeSpan')
  const blade = oval([mul(0.96, span), v('tailFlukeThickness'), 1.27], [mul(0.47, span), 0, -1.25], skin)
  blade.transform.rotate = [0, neg(v('tailForkAngle')), -5]
  const trailing = oval([mul(0.79, span), 1.6, 1.88], [mul(0.61, span), 0, -3.86], skin)
  const notch = oval([0.31, 1.7, v('tailForkDepth')], [0, 0, -1.93], skin)
  tail.child.children[0].params.radii[2] = 1.21
  tail.child.children[1] = {
    type: 'mirror',
    axis: 'x',
    transform: { translate: [0, -0.1, -10.3], rotate: [v('swimCycle_flukeAngle'), 0, 0] },
    child: { type: 'smoothSubtract', k: 0.085, children: [blade, trailing, notch] },
  }
  dorsal.child.transform.translate[1] = mul(0.86, girth, v('bodyAspectRatio'))
  dorsal.child.params.radii = [0.23, mul(1.4, v('dorsalProminence')), 0.37]
  dorsal.child.transform.rotate[0] = add(30, v('dorsalCurvature'))
  const trunk = blend(0.98, body, head)
  const back = blend(0.34, trunk, dorsal, flippers, tail)
  const whale = blend(0.095, back, jaw, belly)
  doc.root = {
    type: 'union',
    children: [whale, eyes],
    transform: { rotate: [v('spineCurvature'), v('bodyYaw'), v('bodyRoll')] },
  }
}
