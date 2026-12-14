// Bramble. The author's script lays out Lucid nodes. Every moving part,
// including the speech articulators, lives in the exported expression graph.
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
  ball,
  bone,
  mat,
  sweep,
  brush,
} from './kit.mjs'

const plus = (...args) => op('add', ...args)
const mul = (...args) => op('mul', ...args)
const less = (a, b) => op('sub', a, b)
const bias = (base, amount, name) => plus(base, mul(amount, v(name)))
const fur = (tint) => mat('fur', tint)
const ash = fur(v('coat'))
const umber = fur([0.203, 0.153, 0.117])
const flax = fur([0.672, 0.547, 0.399])
const cream = fur(v('muzzleColor'))
const ink = fur([0.038, 0.023, 0.021])
const mane = fur(v('maneColor'))
const glint = mat('gem', [1, 0.95, 0.821], 1.8)
const black = mat('plain', [0.006, 0.003, 0.007])
const warmBlack = mat('plain', [0.038, 0.01, 0.013])
const darkLip = mat('flesh', [0.153, 0.084, 0.061])
const lip = fur([0.578, 0.398, 0.299])
const white = mat('plain', [0.991, 0.863, 0.709])
const russet = mat('belly', v('kerchief'))
const coral = mat('belly', [0.88, 0.184, 0.069])
const gold = mat('horn', [0.92, 0.568, 0.139])
// A ribbon of interlocking conical fields. Smooth across all segments so
// the highlight can travel continuously around the bend.
function segments(paint, ...points) {
  return points.slice(1).map(([x, y, z, r], i) => {
    const [a, b, c, q] = points[i]
    return bone([a, b, c], [x, y, z], q, r, paint)
  })
}
const arc = (paint, ...points) => smooth(0.058, ...segments(paint, ...points))

function ears(defs) {
  // A concave auricle with a softly rolled edge and a recessed warm inner pad.
  defs.Auricle = union(
    cut(
      0.079,
      egg([0, 1.105, -0.09], [0.39, 1.235, 0.236], ash),
      egg([0, 1.232, 0.071], [0.296, 0.957, 0.247], umber),
    ),
    smooth(
      0.103,
      egg([0, 1.226, -0.186], [0.275, 0.945, 0.083], fur([0.599, 0.275, 0.225])),
      egg([0, 0.624, -0.149], [0.213, 0.387, 0.094], fur([0.403, 0.164, 0.143])),
    ),
  )
  defs.LongEars = union(
    ...[-1, 1].map((side) => {
      const turn = v(side === 1 ? 'earLeft' : 'earRight')
      return xf(
        ref('Auricle'),
        [side * 0.555, 0.686, -0.257],
        [
          plus(-9, mul(turn, 12)),
          mul(side, plus(12, mul(turn, 23))),
          mul(-side, plus(side > 0 ? 22 : 16, mul(turn, 18))),
        ],
        v('earLength'),
      )
    }),
  )
}

function eyes(defs) {
  const open = less(1, v('blink'))
  const h = (radius) => plus(0.004, mul(radius, open))
  const gx = plus(mul(v('side'), -0.084), mul(v('lookX'), 0.081))
  const gy = mul(0.061, v('lookY'), open)
  const lift = plus(bias(0.321, 0.165, 'brow'), mul(0.039, v('side'), v('brow')))
  const lashY = (y) => plus(-0.021, mul(open, y))
  const lashZ = (z) => plus(z, mul(0.045, v('blink')))
  const t = v('side')
  // Both eyes turn towards the focus. The side argument only affects
  // convergence, so the two catchlights stay on the same side.
  defs.HazelEye = union(
    egg([0, -0.032, -0.01], [0.388, h(0.401), 0.238], ink),
    egg([0, -0.021, 0.023], [0.371, h(0.387), 0.238], white),
    egg([gx, gy, 0.178], [0.279, h(0.324), 0.137], black),
    egg([gx, gy, 0.2], [0.25, h(0.299), 0.124], mat('gem', v('irisColor'))),
    egg(
      [gx, plus(gy, mul(-0.114, open)), 0.253],
      [0.184, h(0.159), 0.063],
      mat('gem', [0.59, 0.278, 0.066]),
    ),
    egg(
      [gx, plus(gy, mul(0.026, open)), 0.241],
      [0.183, h(0.236), 0.101],
      mat('gem', [0.008, 0.004, 0.01]),
    ),
    egg([less(gx, 0.068), plus(gy, mul(open, 0.109)), 0.329], [0.064, h(0.069), 0.025], glint),
    egg([plus(gx, 0.054), plus(gy, mul(open, 0.159)), 0.321], [0.019, h(0.022), 0.014], glint),
    egg([plus(gx, 0.103), less(gy, mul(open, 0.103)), 0.328], [0.021, h(0.017), 0.016], glint),
    // Lash follows the upper elliptical margin. Its height and curvature
    // collapse with the cornea so even a full blink keeps a soft arc.
    smooth(
      0.096,
      egg([0, bias(0.296, -0.15, 'blink'), bias(-0.202, 0.39, 'blink')], [0.407, 0.207, 0.167], ash, [
        0,
        0,
        mul(-5, t),
      ]),
      egg([0, bias(0.265, -0.159, 'blink'), bias(-0.095, 0.319, 'blink')], [0.373, 0.133, 0.101], flax),
    ),
    egg([0, bias(-0.396, 0.214, 'blink'), bias(-0.001, 0.142, 'blink')], [0.384, 0.181, 0.171], flax, [
      0,
      0,
      mul(7, t),
    ]),
    smooth(
      0.018,
      ...segments(
        ink,
        [mul(-0.316, t), lashY(0.18), lashZ(0.117), 0.012],
        [mul(-0.174, t), lashY(0.322), lashZ(0.172), 0.023],
        [0, lashY(0.364), lashZ(0.183), 0.029],
        [mul(0.184, t), lashY(0.324), lashZ(0.169), 0.031],
        [mul(0.342, t), lashY(0.177), lashZ(0.112), 0.026],
        [mul(0.441, t), lashY(0.209), lashZ(0.082), 0.006],
      ),
    ),
    xf(ref('Arch'), [0, plus(lift, 0.04), 0.074], [0, 0, mul(t, bias(-6, -13, 'brow'))]),
  )
  defs.Arch = smooth(
    0.012,
    sweep(
      [-0.314, -0.066, -0.065],
      [-0.198, 0.061, 0.001],
      [0, 0.05, 0.012],
      [0.009, 0.048, 0.061],
      mane,
    ),
    sweep([0, 0.05, 0.012], [0.198, 0.039, 0.023], [0.322, -0.065, -0.103], [0.061, 0.068, 0.009], mane),
  )
  defs.Eyes = union(
    ...[-1, 1].map((side) =>
      xf(ref('HazelEye', { side }), [side * 0.519, 0.241, 0.905], [-3, side * 23, 0]),
    ),
  )
}

function muzzle(defs) {
  // Only the nostril openings and pigment flecks sit on the surface.
  // Both whisker pads are part of the continuous facial field.
  defs.WhiskerPad = egg([0.253, -0.746, 1.808], [0.51, 0.387, 0.46], cream, [7, 11, -3])
  defs.Naris = smooth(
    0.039,
    egg([0, 0, 0], [0.159, 0.099, 0.049], darkLip),
    egg([-0.019, 0.003, 0.021], [0.126, 0.072, 0.036], warmBlack, [0, 0, 6]),
    egg([-0.097, -0.022, 0.015], [0.078, 0.049, 0.033], black, [0, 0, 34]),
  )
  defs.Nose = mirror(
    union(
      xf(ref('Naris'), [0.473, -0.616, 2.223], [-16, 29, 24], bias(1, 0.062, 'breath')),
      ...[
        [0.241, -0.949, 2.266, 0.015],
        [0.346, -0.887, 2.273, 0.018],
        [0.459, -0.915, 2.222, 0.014],
        [0.535, -0.837, 2.216, 0.016],
      ].map(([x, y, z, r]) => ball([x, y, z], r, umber)),
    ),
  )
}

function mouth(defs) {
  // An independently driven aperture, jaw hinge, labial width, protrusion,
  // lip seal and corner elevation let several phonetic gestures overlap.
  const opened = mul(v('jaw'), less(1, v('press')))
  const pursed = v('round')
  const reach = mul(0.121, pursed)
  const width = plus(0.898, mul(0.102, v('wide')), mul(0.03, v('smile')), mul(-0.455, pursed))
  const x = (k) => mul(k, width)
  const lift = plus(mul(0.176, v('smile')), mul(0.043, v('wide')))
  const topY = plus(-1.117, mul(-0.031, v('press')), mul(-0.045, pursed))
  const lowerY = plus(-1.238, mul(-0.455, opened), mul(0.074, v('press')), mul(0.028, pursed))
  const corner = plus(-1.092, lift, mul(-0.043, opened))
  const lowerZ = plus(2.099, reach, mul(-0.122, opened))
  const toothY = plus(-1.033, mul(-0.084, opened), mul(0.095, pursed), mul(0.111, v('press')))
  defs.Incisor = egg([0, 0, 0], [0.137, 0.131, 0.082], white)
  defs.Grin = mirror(xf(ref('Incisor'), [x(0.139), toothY, plus(2.059, mul(-0.12, pursed))], [0, 7, 1]))
  // The lip seal is a pair of tapered crescents sunk into the muzzle.
  defs.UpperLip = smooth(
    0.002,
    mirror(
      brush(
        [lip],
        [0, plus(topY, 0.019), plus(2.14, reach), 0.042],
        [x(0.215), plus(topY, 0.019), plus(2.14, reach), 0.042],
        [x(0.463), plus(topY, mul(0.42, lift)), plus(2.033, reach), 0.046],
        [x(0.632), plus(topY, mul(0.68, lift)), 1.864, 0.036],
        [x(0.733), corner, 1.628, 0.012],
      ),
    ),
  )
  defs.LowerLip = smooth(
    0.002,
    mirror(
      brush(
        [lip],
        [0, lowerY, lowerZ, 0.059],
        [x(0.221), lowerY, lowerZ, 0.059],
        [x(0.469), op('mix', lowerY, corner, 0.221), less(lowerZ, 0.126), 0.054],
        [x(0.659), op('mix', lowerY, corner, 0.621), 1.802, 0.041],
        [x(0.731), corner, 1.626, 0.014],
      ),
    ),
  )
  defs.Chin = smooth(
    0.177,
    xf(
      egg([0, -0.604, 0.789], [0.586, 0.325, 0.943], flax, [21, 0, 0]),
      [0, -0.552, 0.283],
      [mul(16.6, opened), 0, 0],
    ),
    mirror(
      egg(
        [x(0.47), op('mix', corner, lowerY, 0.438), 1.311],
        [plus(0.089, x(0.176)), plus(0.29, mul(0.171, opened)), 0.457],
        cream,
        [20, 12, 0],
      ),
    ),
    mirror(
      bone(
        [x(0.608), corner, 1.592],
        [x(0.452), less(lowerY, 0.074), less(lowerZ, 0.299)],
        0.154,
        0.186,
        flax,
      ),
    ),
    egg(
      [0, less(lowerY, 0.155), less(lowerZ, 0.366)],
      [plus(0.307, x(0.313)), 0.194, 0.406],
      cream,
      [7, 0, 0],
    ),
  )
  defs.Palate = union(
    smooth(
      0.054,
      egg(
        [0, op('mix', topY, lowerY, 0.525), plus(1.715, mul(-0.064, opened), reach)],
        [x(0.659), plus(0.103, mul(0.232, opened)), 0.311],
        warmBlack,
      ),
      egg(
        [0, op('mix', topY, lowerY, 0.494), plus(1.771, mul(-0.065, opened), reach)],
        [x(0.544), plus(0.084, mul(0.237, opened)), 0.27],
        black,
      ),
    ),
    egg(
      [0, plus(lowerY, mul(0.093, opened)), less(lowerZ, 0.119)],
      [x(0.36), plus(0.035, mul(0.085, opened)), 0.14],
      mat('flesh', [0.502, 0.129, 0.128]),
      [-12, 0, 0],
    ),
  )
  defs.Speech = union(ref('Palate'), ref('Chin'), ref('Grin'), ref('UpperLip'), ref('LowerLip'))
}

function locks(defs) {
  // Asymmetric forelock with a contrasting sun-faded tip.
  defs.Cowlick = smooth(
    0.045,
    brush(
      [mane, mane, mane, umber, flax],
      [0, 0, 0, 0.197],
      [0.061, 0.149, 0.145, 0.19],
      [0.166, 0.211, 0.377, 0.159],
      [0.279, 0.15, 0.553, 0.098],
      [0.368, 0.034, 0.678, 0.049],
      [0.468, -0.118, 0.789, 0.012],
    ),
    brush(
      [ink, mane, umber],
      [0.143, 0.233, 0.153, 0.114],
      [0.232, 0.278, 0.326, 0.083],
      [0.353, 0.221, 0.469, 0.044],
      [0.494, 0.128, 0.57, 0.009],
    ),
  )
  defs.Forelock = union(
    egg([0, 0.876, 0.162], [0.512, 0.321, 0.711], mane, [7, 0, 0]),
    xf(ref('Cowlick'), [-0.297, 0.876, 0.286], [13, 12, -16], 0.91),
    xf(ref('Cowlick'), [0.03, 0.917, 0.231], [2, 19, -15], 0.86),
    xf(ref('Cowlick'), [-0.13, 1.018, 0.074], [14, 1, -19], 1.14),
    xf(ref('Cowlick'), [-0.176, 0.976, -0.264], [-22, -18, -22], 1.024),
    xf(ref('Cowlick'), [0.097, 1.001, -0.255], [-22, 13, 6], 0.922),
    arc(mane, [-0.28, 0.986, 0.063, 0.15], [-0.424, 1.153, 0.292, 0.104], [-0.469, 1.316, 0.417, 0.007]),
    arc(
      ink,
      [-0.204, 1.184, 0.217, 0.076],
      [-0.412, 1.337, 0.211, 0.053],
      [-0.638, 1.298, 0.361, 0.006],
    ),
  )
  defs.Mane = union(
    egg([0, 0.341, -0.841], [0.373, 0.77, 0.364], mane, [29, 0, 0]),
    ...Array.from({ length: 9 }, (_, i) => {
      const z = -0.597 - 0.162 * Math.min(i, 4),
        y = 0.857 - i * 0.267
      return arc(
        i % 2 ? mane : ink,
        [0.049 * Math.sin(i), y - 0.162, z + 0.292, 0.237],
        [0, y - 0.037, z - 0.054, 0.185],
        [0.086 * Math.sin(2 * i), y + 0.196, z - 0.298, 0.039],
        [0.119 * Math.sin(i), y + 0.249, z - 0.431, 0.006],
      )
    }),
  )
}

function portrait(defs) {
  // One continuous field from the skull through both orbits and cheek
  // bones to the nose. The coat changes gradually along this same surface.
  defs.Cheek = egg([0.637, -0.264, 0.519], [0.42, 0.524, 0.517], ash, [12, 3, -12])
  defs.Bridge = smooth(
    0.259,
    egg([0, 0.028, 0.052], [1.028, 1.022, 0.961], ash),
    mirror(ref('Cheek')),
    egg([0, -0.275, 0.675], [0.789, 0.643, 0.632], ash, [20, 0, 0]),
    egg([0, -0.342, 0.968], [0.557, 0.437, 0.856], ash, [29, 0, 0]),
    mirror(xf(egg([0, -0.033, -0.126], [0.467, 0.512, 0.25], flax), [0.519, 0.241, 0.905], [-3, 23, 0])),
    egg([0, -0.572, 1.376], [0.657, 0.468, 0.566], flax, [23, 0, 0]),
    egg([0, -0.724, 1.827], [0.702, 0.379, 0.455], cream, [5, 0, 0]),
    mirror(ref('WhiskerPad')),
  )
  defs.Bramble = union(
    ref('Bridge'),
    ref('Eyes'),
    ref('Nose'),
    ref('Speech'),
    ref('LongEars'),
    ref('Forelock'),
    ref('Mane'),
  )
}

function bust(defs) {
  defs.Daisy = union(
    ...Array.from({ length: 7 }, (_, i) => {
      const t = (i * 2 * Math.PI) / 7
      return egg([0.094 * Math.sin(t), 0.094 * Math.cos(t), 0], [0.051, 0.093, 0.034], gold, [
        0,
        0,
        (-i * 360) / 7,
      ])
    }),
    ball([0, 0, 0.027], 0.069, brassButton()),
  )
  function brassButton() {
    return mat('gem', [0.418, 0.169, 0.016])
  }
  defs.Neckerchief = union(
    smooth(
      0.086,
      egg([0, 1.198, -0.214], [0.974, 0.409, 1.113], russet, [14, 0, 6]),
      egg([0, 1.335, -0.207], [0.926, 0.302, 1.104], russet, [14, 0, -7]),
      egg([0, 1.562, -0.216], [0.97, 0.207, 1.062], russet, [13, 0, 5]),
      egg([0, 1.53, -0.199], [0.986, 0.088, 1.082], coral, [13, 0, 5]),
    ),
    smooth(
      0.11,
      egg([-0.601, 0.959, 0.683], [0.409, 0.253, 0.239], russet, [7, -37, 21]),
      egg([-0.896, 0.832, 0.458], [0.416, 0.192, 0.174], coral, [29, -26, 13]),
      egg([-0.491, 0.552, 0.751], [0.213, 0.516, 0.135], russet, [8, -33, 17]),
    ),
    xf(ref('Daisy'), [-0.697, 1.029, 0.901], [-4, -35, 7], 1.18),
  )
  defs.Shoulders = union(
    smooth(
      0.239,
      egg([0, 0.328, -0.298], [1.346, 0.749, 1.104], ash),
      egg([0, 1.127, -0.423], [0.891, 1.456, 0.961], ash, [6, 0, 0]),
      egg([0, 2.423, -0.367], [0.749, 1.458, 0.829], ash, [11, 0, 0]),
      egg([0, 2.145, 0.165], [0.507, 0.892, 0.464], flax, [12, 0, 0]),
      mirror(egg([0.903, 0.138, -0.311], [0.596, 0.696, 0.817], ash, [8, 5, 35])),
      mirror(egg([0.644, 1.94, -0.369], [0.118, 0.481, 0.196], ash, [17, 2, 26])),
    ),
    ref('Neckerchief'),
  )
}
export function donkey() {
  const params = {
    coat: color([0.298, 0.266, 0.242], 'Warm ash-grey guard hairs.'),
    muzzleColor: color([0.808, 0.697, 0.512], 'Cream fur on the muzzle and chin.'),
    maneColor: color([0.073, 0.043, 0.033], 'Mane, forelock and ear tips.'),
    irisColor: color([0.357, 0.145, 0.032], 'Hazel iris ring.'),
    kerchief: color([0.562, 0.057, 0.028], 'Dyed neckerchief fabric.'),
    earLength: scalar(1, 0.75, 1.14, 'Size of the paired ears.'),
  }
  const defs = {}
  ears(defs)
  eyes(defs)
  muzzle(defs)
  mouth(defs)
  locks(defs)
  portrait(defs)
  bust(defs)
  return {
    defs,
    params,
    root: union(
      xf(ref('Shoulders'), [0, mul(0.031, v('breath')), 0]),
      xf(ref('Bramble'), [0, bias(3.8, 0.019, 'breath'), 0], v('headTurn')),
    ),
  }
}
