// Local coordinates place the occiput at the neck, with the rostrum along Z.
// All animation is data. Helpers here only lay out the authored Lucid graph.
import {
  v,
  op,
  scalar,
  color,
  union,
  smooth,
  cut,
  xf,
  mirror,
  ref,
  egg,
  bone,
  mat,
  web,
  brush,
} from './kit.mjs'

const add = (x, y) => op('add', x, y)
const mul = (x, y) => op('mul', x, y)
const sub = (x, y) => op('sub', x, y)
const zero = [0, 0, 0]
const skin = mat('scale', [0.03, 0.054, 0.096])
const plate = mat('scale', v('skullPlate'))
const brass = mat('horn', [0.137, 0.068, 0.046])
const slate = mat('horn', [0.021, 0.024, 0.041])
const weathered = mat('horn', [0.28, 0.173, 0.094])
const pale = mat('horn', [0.56, 0.364, 0.164])
const dentine = mat('horn', [0.612, 0.325, 0.158])
const enamel = mat('horn', [0.82, 0.646, 0.381])
const seam = mat('flesh', [0.038, 0.009, 0.006])
const gum = mat('flesh', [0.124, 0.012, 0.015])
const night = mat('plain', [0.002, 0.001, 0.002])
const magma = mat('gem', [1, 0.122, 0.008], add(0.83, mul(2.1, v('fire'))))
const streak = mat('gem', [1, 0.24, 0.021], add(0.27, mul(v('alert'), 0.61)))

// Each station is [x,y,z,radius]. Union is a list of instructions here.
// The caller puts the entire stroke and its anatomical attachments into
// one bounded smoothUnion. This lets colour and curvature flow over joints.
function stroke(paints, ...stations) {
  return union(
    ...stations.slice(1).map((end, i) => {
      const a = stations[i]
      return bone(a.slice(0, 3), end.slice(0, 3), a[3], end[3], paints[Math.min(i, paints.length - 1)])
    }),
  )
}
const sweep = (paints, ...stations) => smooth(0.025, stroke(paints, ...stations))

function crown(defs) {
  // A broad root grows over the forehead before receding and twisting
  // around the temple. The small inner return of the tip catches rim light.
  defs.GreatHorn = smooth(
    0.0015,
    brush(
      [
        mat('horn', skin.color),
        slate,
        slate,
        mat('horn', [0.047, 0.038, 0.046]),
        brass,
        weathered,
        mat('horn', [0.378, 0.232, 0.128]),
        pale,
      ],
      [-0.21, -0.18, 0.365, 0.196],
      [0.016, 0.024, 0.018, 0.351],
      [0.354, 0.292, -0.29, 0.304],
      [0.652, 0.474, -0.743, 0.254],
      [0.873, 0.635, -1.226, 0.192],
      [0.936, 0.894, -1.635, 0.137],
      [0.891, 1.209, -1.944, 0.09],
      [0.772, 1.528, -2.093, 0.042],
      [0.618, 1.805, -2.177, 0.003],
    ),
  )
  // Shorter blades have their own curvature instead of repeating the horns.
  defs.CrownQuill = brush(
    [plate, slate, brass],
    [0, 0, 0, 0.175],
    [0.035, 0.246, -0.211, 0.125],
    [0.038, 0.401, -0.517, 0.08],
    [0.011, v('rise'), -1.116, 0.004],
  )
  defs.Crown = union(
    mirror(xf(ref('GreatHorn'), [0.53, 0.421, -0.13], [0, mul(-1, v('hornSplay')), 0], v('hornLength'))),
    // A sagittal fin divides into two trailing barbs. Both grow out of the
    // same long midline crest, which fades into the bridge of the nose.
    smooth(
      0.026,
      bone([0, 0.386, 0.865], [0, 0.72, -0.097], 0.046, 0.176, plate),
      xf(ref('CrownQuill', { rise: 0.674 }), [0, 0.704, -0.1]),
      xf(ref('CrownQuill', { rise: 0.852 }), [0.006, 0.532, -0.433], [-5, 0, 0], 1.116),
      web([0, 0.53, 0.259], [0, 0.936, -0.516], [0, 0.731, -1.042], 0.057, skin),
    ),
  )
}

function face(defs) {
  // Sharp lines are restricted to the knife edges of the zygomatic fan.
  // The cheek and both ribs of the fan share a single blended surface.
  defs.TempleSpur = brush(
    [skin, slate, brass],
    [0, 0, 0, 0.18],
    [0.311, -0.041, -0.251, 0.138],
    [0.729, -0.039, -0.723, 0.074],
    [1.19, v('hook'), -1.294, 0.004],
  )
  defs.Temple = union(
    smooth(
      0.039,
      brush(
        [plate, skin],
        [0.418, -0.099, 0.872, 0.046],
        [0.715, 0.016, 0.608, 0.114],
        [0.952, 0.048, 0.235, 0.167],
      ),
      xf(ref('TempleSpur', { hook: 0.286 }), [0.862, 0.071, 0.146]),
      xf(ref('TempleSpur', { hook: -0.16 }), [0.826, -0.093, 0.183], [0, 2, -12], 0.854),
      web([0.751, 0.043, 0.253], [1.588, 0.035, -0.601], [1.346, -0.248, -0.443], 0.054, plate),
    ),
    // Upper blade follows the lift of the brow in one long S curve.
    smooth(
      0.018,
      brush(
        [plate, plate, skin, slate, brass],
        [0.265, 0.227, 0.979, 0.052],
        [0.48, 0.296, 0.813, 0.135],
        [0.787, 0.426, 0.544, 0.147],
        [1.049, 0.536, 0.182, 0.15],
        [1.265, 0.674, -0.23, 0.094],
        [1.487, 0.924, -0.728, 0.004],
      ),
      egg([0.65, 0.386, 0.372], [0.231, 0.171, 0.543], skin, [30, -43, 18]),
      web([0.717, 0.425, 0.571], [1.149, 0.621, 0.045], [0.799, 0.667, -0.358], 0.068, plate),
    ),
    // A thermal slit is mostly tucked under the swept cheekbone.
    sweep(
      [seam, streak, magma],
      [0.827, -0.062, 0.406, 0.011],
      [1.012, -0.071, 0.115, 0.021],
      [1.266, -0.085, -0.198, 0.013],
      [1.512, -0.096, -0.482, 0.003],
    ),
  )
  // These coordinates are relative to the camera-facing plane of an eye.
  // A concave socket, a limbal ring and a luminous iris under a moving lid.
  const blink = v('blink'),
    open = sub(1, blink)
  const gazeX = mul(0.078, v('lookX'))
  const gazeY = mul(mul(0.027, v('lookY')), open)
  const height = add(0.003, mul(0.095, open))
  const iris = mat('gem', v('eyeColor'), add(1.45, mul(v('fire'), 1.6)))
  const ember = mat('gem', [0.803, 0.071, 0.006], add(0.58, mul(v('alert'), 0.38)))
  defs.ViperEye = union(
    cut(
      0.021,
      egg([0, 0.021, -0.063], [0.353, 0.178, 0.122], skin),
      egg([0.012, 0, 0.038], [0.318, 0.127, 0.121], night),
    ),
    egg([0, 0, 0.009], [0.307, 0.134, 0.058], night),
    egg([0, 0, 0.035], [0.255, height, 0.054], ember),
    egg([gazeX, gazeY, 0.047], [0.139, height, 0.054], iris),
    egg([gazeX, gazeY, 0.099], [sub(0.026, mul(0.009, v('fire'))), height, 0.019], night, [
      0,
      0,
      v('counterRoll'),
    ]),
    egg(
      [add(gazeX, 0.023), add(gazeY, mul(0.027, open)), 0.114],
      [0.009, 0.013, 0.005],
      mat('gem', [1, 0.86, 0.63], 2.74),
    ),
    // Close a broad muscular lid over the catchlight as the pupil contracts.
    smooth(
      0.033,
      egg(
        [0.007, sub(0.135, mul(0.136, blink)), add(0.055, mul(0.027, blink))],
        [0.32, add(0.073, mul(0.041, blink)), 0.071],
        skin,
      ),
      bone([-0.292, 0.038, 0.056], [-0.117, sub(0.104, mul(0.169, blink)), 0.096], 0.012, 0.037, skin),
    ),
    sweep(
      [skin, plate, skin],
      [-0.316, 0.002, 0.013, 0.017],
      [-0.155, -0.094, 0.052, 0.037],
      [0.092, -0.106, 0.051, 0.044],
      [0.346, -0.012, 0.014, 0.012],
    ),
  )
  defs.Gaze = union(
    xf(ref('ViperEye', { counterRoll: -21 }), [0.694, 0.162, 0.638], [0, 46, 21]),
    xf(ref('ViperEye', { counterRoll: 21 }), [-0.694, 0.162, 0.638], [0, -46, -21]),
  )
}

function muzzle(defs) {
  // The forehead, arched nose, jaw muscles and occipital joint are one field.
  // The narrow nasal bridge ends behind the cavities. No plates cover them.
  defs.Cranium = smooth(
    0.162,
    egg([0, 0.045, -0.202], [0.94, 0.69, 1.048], skin),
    egg([0, 0.11, 0.328], [0.708, 0.448, 0.743], skin, [16, 0, 0]),
    egg([0, 0.012, 0.886], [0.496, 0.319, 0.799], skin, [11, 0, 0]),
    egg([0, -0.069, 1.318], [0.437, 0.216, 0.446], skin),
    mirror(egg([0.622, -0.077, 0.268], [0.281, 0.235, 0.616], skin, [4, -28, 4])),
    mirror(egg([0.376, 0.422, 0.309], [0.248, 0.208, 0.714], plate, [27, -24, 5])),
  )
  const flare = add(1, add(mul(0.11, v('breath')), mul(0.21, v('fire'))))
  const naris = (shape) => xf(shape, [0.313, 0.032, 1.906], [-27, 43, 15])
  // Carve both flared nostrils directly into the same continuous end of
  // the snout. Set the hot membrane behind the cutting volume's front rim.
  defs.Nostril = naris(egg(zero, [0.142, mul(0.074, flare), 0.171], night))
  defs.Nose = union(
    cut(0.033, egg([0, -0.062, 1.671], [0.479, 0.229, 0.398], skin, [5, 0, 0]), mirror(ref('Nostril'))),
    mirror(
      naris(
        union(
          egg([0.002, -0.006, -0.107], [0.124, mul(0.063, flare), 0.06], night),
          egg([0.012, -0.024, -0.061], [0.073, mul(0.018, flare), 0.019], magma),
        ),
      ),
    ),
  )
  // The single long dorsal ridge curls back above the nares. The lower
  // culmen narrows as it folds down between the front incisors.
  defs.Beak = union(
    ref('Nose'),
    smooth(
      0.017,
      brush(
        [plate, skin, slate, brass, weathered],
        [0, 0.416, 0.701, 0.088],
        [0, 0.219, 1.267, 0.091],
        [0, 0.108, 1.668, 0.145],
        [0, 0.228, 1.785, 0.102],
        [0, 0.378, 1.723, 0.056],
        [0, 0.557, 1.468, 0.003],
      ),
      brush(
        [skin, slate, brass],
        [0, 0.027, 1.801, 0.153],
        [0, -0.118, 1.966, 0.131],
        [0, -0.294, 2.03, 0.078],
        [0, -0.487, 1.978, 0.003],
      ),
    ),
    // A continuous maxillary muscle follows the arcs of the tooth beds.
    mirror(
      smooth(
        0.084,
        stroke(
          [skin, plate, skin, skin],
          [0.807, -0.083, 0.265, 0.175],
          [0.565, -0.093, 0.669, 0.147],
          [0.394, -0.13, 1.095, 0.111],
          [0.389, -0.133, 1.478, 0.095],
          [0.383, -0.121, 1.761, 0.061],
        ),
        stroke(
          [plate, skin, skin],
          [0.264, 0.112, 1.761, 0.048],
          [0.316, 0.115, 1.482, 0.079],
          [0.406, 0.165, 1.066, 0.066],
          [0.463, 0.202, 0.704, 0.112],
        ),
      ),
    ),
  )
}

function teeth(defs) {
  // The same teeth grow from both jaws. Opposing rows are staggered in Z
  // and face inwards by different amounts to keep the long fangs clear.
  defs.Fang = smooth(
    0.005,
    brush(
      [dentine, enamel, enamel],
      [0, 0.017, 0, 0.075],
      [0.007, -0.138, -0.006, 0.058],
      [-0.006, -0.302, -0.042, 0.034],
      [-0.038, -0.444, -0.157, 0.003],
    ),
  )
  defs.Cuspid = bone([0, 0.02, 0], [-0.013, -0.2, -0.058], 0.054, 0.005, enamel)
  // Ordered from the corner of the mouth around to the tip. The upper
  // root line widens above the canines and follows the tip of the beak.
  const upper = [
    [0.627, -0.203, 0.427, 0.84],
    [0.552, -0.216, 0.553, 0.96],
    [0.482, -0.234, 0.694, 0.9, 1],
    [0.437, -0.251, 0.815, 0.8],
    [0.413, -0.263, 0.924, 0.94],
    [0.398, -0.273, 1.032, 0.74],
    [0.389, -0.272, 1.135, 1.03],
    [0.382, -0.269, 1.246, 0.92],
    [0.388, -0.252, 1.351, 0.84],
    [0.397, -0.245, 1.454, 0.98],
    [0.406, -0.245, 1.593, 1.09, 1],
    [0.372, -0.254, 1.716, 0.93],
    [0.313, -0.278, 1.822, 1.04],
    [0.231, -0.301, 1.896, 1.09],
    [0.134, -0.321, 1.938, 0.86],
  ]
  const lower = [
    [0.513, -0.394, 0.498, 0.79],
    [0.424, -0.403, 0.634, 0.82],
    [0.373, -0.414, 0.764, 0.83],
    [0.341, -0.421, 0.887, 0.68],
    [0.32, -0.43, 0.995, 0.574, 1],
    [0.308, -0.445, 1.11, 0.69],
    [0.301, -0.453, 1.219, 0.83],
    [0.295, -0.463, 1.32, 0.67],
    [0.299, -0.466, 1.422, 0.76],
    [0.303, -0.468, 1.528, 0.685, 1],
    [0.296, -0.47, 1.656, 0.87],
    [0.265, -0.47, 1.762, 0.83],
    [0.205, -0.481, 1.854, 0.86],
    [0.128, -0.487, 1.909, 0.72],
    [0.044, -0.489, 1.933, 0.83],
  ]
  for (const [name, stations, roll] of [
    ['UpperTeeth', upper, 0],
    ['LowerTeeth', lower, 180],
  ]) {
    defs[name] = mirror(
      union(
        ...stations.map(([x, y, z, size, long]) =>
          xf(
            ref(long ? 'Fang' : 'Cuspid'),
            [x, y, z],
            [0, z > 1.7 ? 16 : 0, roll],
            long ? mul(size, v('fangLength')) : size,
          ),
        ),
      ),
    )
  }
  defs.UpperGum = mirror(
    smooth(
      0.012,
      brush(
        [gum],
        [0.64, -0.148, 0.364, 0.112],
        [0.479, -0.172, 0.698, 0.109],
        [0.39, -0.211, 1.131, 0.09],
        [0.395, -0.189, 1.588, 0.096],
        [0.313, -0.214, 1.822, 0.092],
        [0.159, -0.264, 1.925, 0.084],
        [0, -0.292, 1.949, 0.062],
      ),
      stroke(
        [seam],
        [0.731, -0.139, 0.328, 0.067],
        [0.55, -0.183, 0.706, 0.064],
        [0.451, -0.241, 1.12, 0.054],
        [0.458, -0.199, 1.583, 0.061],
        [0.362, -0.243, 1.829, 0.046],
        [0.148, -0.291, 1.952, 0.041],
        [0, -0.343, 1.982, 0.027],
      ),
    ),
  )
  defs.LowerGum = mirror(
    smooth(
      0.012,
      brush(
        [gum],
        [0.546, -0.449, 0.412, 0.098],
        [0.374, -0.459, 0.774, 0.08],
        [0.307, -0.504, 1.23, 0.076],
        [0.31, -0.532, 1.668, 0.077],
        [0.218, -0.534, 1.837, 0.081],
        [0, -0.544, 1.921, 0.076],
      ),
      stroke(
        [seam],
        [0.596, -0.464, 0.411, 0.072],
        [0.428, -0.473, 0.774, 0.057],
        [0.372, -0.49, 1.23, 0.057],
        [0.367, -0.511, 1.672, 0.053],
        [0.256, -0.511, 1.863, 0.048],
        [0, -0.536, 1.982, 0.051],
      ),
    ),
  )
}

function mandible(defs) {
  const gape = v('jaw')
  const blade = mat('flesh', [0.293, 0.024, 0.036])
  const flick = mul(0.048, op('sin', mul(4.2, v('time'))))
  defs.ForkedTongue = smooth(
    0.038,
    egg([0, -0.445, 0.612], [0.324, 0.115, 0.558], gum),
    egg([0, -0.441, 0.989], [0.217, 0.077, 0.474], blade, [2, 0, 0]),
    mirror(
      stroke(
        [blade],
        [0.051, -0.45, 1.182, 0.078],
        [0.091, -0.408, 1.472, 0.049],
        [0.136, add(-0.394, flick), 1.732, 0.004],
      ),
    ),
  )
  // The keel under the mandible flows into a single recurved chin barb.
  defs.JawSpur = stroke(
    [skin, slate, brass],
    [0.554, -0.471, 0.496, 0.109],
    [0.761, -0.516, 0.209, 0.128],
    [0.953, -0.665, -0.083, 0.083],
    [1.017, -0.966, -0.471, 0.004],
  )
  defs.Chin = smooth(
    0.054,
    egg([0, -0.44, 0.071], [0.796, 0.234, 0.791], skin),
    egg([0, -0.505, 0.513], [0.575, 0.131, 0.587], skin, [6, 0, 0]),
    egg([0, -0.568, 1.138], [0.375, 0.137, 0.867], skin, [3, 0, 0]),
    egg([0, -0.611, 1.688], [0.353, 0.122, 0.329], plate),
    stroke(
      [plate, skin, slate, brass],
      [0, -0.653, 1.173, 0.045],
      [0, -0.661, 1.625, 0.103],
      [0, -0.664, 1.871, 0.094],
      [0, -0.798, 1.921, 0.055],
      [0, -0.991, 1.813, 0.004],
    ),
  )
  defs.Mandible = union(
    ref('Chin'),
    // Sweep a single taut jawline from the temple under the lower lip.
    mirror(
      smooth(
        0.07,
        ref('JawSpur'),
        stroke(
          [plate, skin, skin, plate, skin],
          [0.703, -0.463, 0.219, 0.122],
          [0.441, -0.518, 0.682, 0.109],
          [0.342, -0.564, 1.022, 0.08],
          [0.335, -0.594, 1.461, 0.08],
          [0.283, -0.606, 1.757, 0.082],
          [0.082, -0.613, 1.918, 0.054],
        ),
      ),
    ),
    ref('ForkedTongue'),
    ref('LowerGum'),
    ref('LowerTeeth'),
  )
  // A hinge drives the bottom jaw. Folds halfway down each cheek stretch
  // with the opening, framing the hot throat without exposing the pivot.
  const furnace = mat('gem', [1, 0.27, 0.018], add(0.38, mul(v('fire'), 4.1)))
  defs.Maw = union(
    smooth(
      0.078,
      egg([0, 0, 0.302], [0.568, add(0.185, mul(gape, 0.257)), 0.284], gum),
      mirror(egg([0.483, 0, 0.297], [0.156, add(0.146, mul(gape, 0.239)), 0.374], seam, [0, -19, 0])),
      mirror(egg([0.44, 0, 0.369], [0.109, add(0.136, mul(gape, 0.193)), 0.321], gum, [0, -17, 0])),
    ),
    smooth(
      0.061,
      egg([0, 0, 0.512], [0.378, add(0.086, mul(gape, 0.231)), 0.144], magma),
      egg([0, 0, 0.619], [0.249, add(0.042, mul(gape, 0.146)), 0.06], furnace),
    ),
  )
  defs.Jaws = union(
    xf(xf(ref('Mandible'), [0, 0.306, 0.058]), [0, -0.306, -0.058], [mul(41.482, gape), 0, 0]),
    xf(ref('Maw'), [0, -0.306, -0.058], [mul(20.741, gape), 0, 0]),
  )
}

export function head() {
  const params = {
    hornLength: scalar(1, 0.6, 1.42, 'Length and girth of the great swept horns.'),
    hornSplay: scalar(0, -11, 26, 'Outward angle of the paired crown horns, in degrees.'),
    fangLength: scalar(1, 0.55, 1.38, 'Growth of the eight recurved canine teeth.'),
    eyeColor: color([1, 0.327, 0.018], 'Luminous iris on both sides of the skull.'),
    skullPlate: color([0.068, 0.108, 0.162], 'Colour of the raised brow, cheek and jaw ridges.'),
  }
  const defs = {}
  crown(defs)
  face(defs)
  muzzle(defs)
  teeth(defs)
  mandible(defs)
  defs.Skull = union(
    ref('Cranium'),
    ref('Crown'),
    mirror(ref('Temple')),
    ref('Gaze'),
    ref('Beak'),
    ref('UpperGum'),
    ref('UpperTeeth'),
    ref('Jaws'),
  )
  return { params, defs, root: xf(ref('Skull'), v('head'), v('headTurn')) }
}
