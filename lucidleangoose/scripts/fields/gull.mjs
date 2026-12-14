import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr, sexprToScene } from '../../src/engine/lucid-sexpr.js'
import { gullPose } from '../../src/worlds/gull-pose.js'
import {
  v,
  op,
  scalar,
  color,
  ref,
  union,
  smooth,
  mirror,
  xf,
  egg,
  ball,
  bone,
  sweep,
  web,
  mat,
} from './kit.mjs'

// Adult European herring gull. Length 62 cm and wingspan 151 cm at rest
// in the air. The shoulder, wrist, neck, rump and ankles share pose channels.
const params = {
  plumage: color([0.91, 0.934, 0.92], 'White breast and flight feather edges'),
  mantle: color([0.36, 0.433, 0.535], 'Silver mantle and upper wing'),
  ink: color([0.014, 0.019, 0.028], 'Black primary tips'),
  bill: color([1, 0.546, 0.036], 'Ochre bill'),
  wingSpan: scalar(1, 0.83, 1.16, 'Scale both wings at the shoulder'),
}
const defs = {}
const white = mat('fur', v('plumage'), 0.058),
  silver = mat('fur', v('mantle'), 0.035)
const black = mat('fur', v('ink')),
  gold = mat('horn', v('bill'), 0.032)
const rose = mat('belly', [0.72, 0.305, 0.24]),
  red = mat('plain', [0.83, 0.055, 0.009])
const add = (a, b) => op('add', a, b),
  mul = (a, b) => op('mul', a, b)
const perch = (a, b) => op('mix', a, b, v('fold'))
const bilateral = (name) =>
  op('mix', v('starboard' + name), v('port' + name), add(0.5, mul(0.5, v('sideX'))))
const round = (x) => +x.toFixed(6)

// A smooth run from keel to forehead. The variable radius nape follows
// the head to keep the throat connected when the head tucks backwards.
defs.Breast = union(
  egg([0, 0, -0.008], [0.076, 0.077, 0.181], white, [-3, 0, 0]),
  sweep([0, -0.006, 0.035], [0, -0.003, 0.099], [0, 0.028, 0.154], [0.071, 0.073, 0.046], white),
  sweep([0, 0.004, -0.058], [0, 0.003, -0.135], [0, 0.013, -0.196], [0.07, 0.058, 0.032], white),
)
defs.Neck = sweep(
  [0, 0.014, 0.102],
  perch([0, 0.037, 0.147], [0, 0.078, 0.09]),
  v('neck'),
  [0.059, 0.047, 0.036],
  white,
)
defs.Crown = union(
  egg([0, 0.001, 0.006], [0.044, 0.042, 0.058], white, [-4, 0, 0]),
  egg([0, -0.016, 0.019], [0.04, 0.026, 0.036], white),
)
defs.Body = smooth(0.017, ref('Breast'), ref('Neck'), xf(ref('Crown'), v('neck'), v('headTurn')))
defs.Scapulars = smooth(
  0.009,
  egg([0, 0.042, -0.043], [0.072, 0.042, 0.15], silver, [-5.8, 0, 0]),
  mirror(egg([0.041, 0.037, -0.074], [0.034, 0.031, 0.115], silver, [-9, -6, 0])),
)
defs.Eye = union(
  ball([0.0405, 0.008, 0.027], 0.0083, mat('plain', [0.35, 0.081, 0.039])),
  ball([0.0428, 0.008, 0.028], 0.0071, mat('gem', [0.938, 0.67, 0.19], 0.065)),
  ball([0.046, 0.008, 0.029], 0.0048, mat('gem', [0.002, 0.004, 0.006])),
  ball([0.0496, 0.0102, 0.0305], 0.0017, mat('gem', [0.99, 1, 1], 0.38)),
)
defs.Bill = union(
  smooth(
    0.0026,
    sweep([0, -0.003, 0.039], [0, 0.004, 0.078], [0, -0.001, 0.102], [0.014, 0.009, 0.0095], gold),
    sweep([0, -0.001, 0.101], [0, -0.003, 0.111], [0, -0.012, 0.114], [0.009, 0.006, 0.0025], gold),
    sweep([0, -0.017, 0.035], [0, -0.016, 0.079], [0, -0.014, 0.104], [0.008, 0.008, 0.004], gold),
  ),
  mirror(egg([0.0088, -0.016, 0.092], [0.0025, 0.0046, 0.009], red, [4, -8, 0])),
  mirror(
    egg(
      [0.0106, 0.001, 0.071],
      [0.0018, 0.0018, 0.007],
      mat('plain', [0.088, 0.043, 0.019]),
      [0, -6, 0],
    ),
  ),
  mirror(
    sweep(
      [0.012, -0.012, 0.044],
      [0.011, -0.01, 0.073],
      [0.007, -0.01, 0.106],
      [0.001, 0.001, 0.0008],
      mat('plain', [0.18, 0.074, 0.013]),
    ),
  ),
)
defs.Face = xf(union(ref('Bill'), mirror(ref('Eye'))), v('neck'), v('headTurn'))

// Elliptical vanes overlap in two splayed ranks. Each feather has its
// own axis and a subtly different length. Stagger the vane planes a little
// to keep the white trailing margin visible across the heel of the wing.
defs.Secondaries = smooth(
  0.0016,
  ...Array.from({ length: 10 }, (_, i) => {
    const u = i / 9
    return egg(
      perch(
        [0.035 + 0.304 * u, 0.0006 * i - 0.003, 0.004 * u - 0.057],
        [0.029 + 0.011 * u, 0.004 + 0.003 * u, -0.156 + 0.083 * u],
      ),
      perch([0.03, 0.007, 0.087 + 0.009 * Math.sin(u * 3)], [0.015, 0.008, 0.072 + 0.01 * u]),
      i % 3 === 0 ? white : mat('fur', [0.77, 0.827, 0.872]),
      [4, perch(-13 + u * 21, 3), 0],
    )
  }),
)
defs.Coverts = smooth(
  0.007,
  egg(
    perch([0.153, 0.008, -0.018], [0.018, 0.007, -0.091]),
    perch([0.198, 0.023, 0.101], [0.037, 0.032, 0.171]),
    silver,
    [perch(3, -9), perch(-8, 0), 2],
  ),
  egg(
    perch([0.28, 0.012, 0.025], [0.019, 0.014, -0.066]),
    perch([0.097, 0.019, 0.059], [0.039, 0.034, 0.111]),
    silver,
    [0, -4, 0],
  ),
  egg(
    perch([0.104, -0.003, -0.019], [0.017, -0.009, -0.09]),
    perch([0.157, 0.018, 0.094], [0.035, 0.021, 0.143]),
    white,
    [3, -7, 0],
  ),
  ...Array.from({ length: 7 }, (_, i) =>
    egg(
      perch([0.059 + 0.041 * i, 0.008 + 0.0009 * i, -0.043], [0.033, 0.001 + i * 0.005, -0.119]),
      perch([0.027, 0.007, 0.074], [0.02, 0.009, 0.087]),
      i % 2 === 0 ? silver : mat('fur', [0.404, 0.487, 0.594]),
      [2, perch(-11 + 3 * i, 2), 0],
    ),
  ),
)

// Long primary feathers taper from the bend of the wing. Lay out each
// blade from a root and tip in the wrist plane. A second, inset feather
// marks the characteristic white mirrors on the two outermost primaries.
const tips = [
  [0.398, -0.069],
  [0.384, -0.108],
  [0.35, -0.143],
  [0.307, -0.167],
  [0.256, -0.184],
  [0.211, -0.194],
  [0.16, -0.2],
  [0.113, -0.2],
  [0.066, -0.198],
  [0.019, -0.189],
]
const primaries = [],
  mirrors = []
for (const [i, [x, z]] of tips.entries()) {
  const a = -0.02 - i * 0.003,
    b = 0.022 - 0.009 * i
  const dx = x - a,
    dz = z - b
  const l = Math.hypot(dx, dz),
    angle = (-Math.atan2(dz, dx) * 180) / Math.PI
  const dim = i < 3 ? 0.031 : 0.035
  const g = i * 0.00057
  const axis = perch(round(angle), round((Math.atan2(-dz * 0.21, dx * 0.81) * 180) / Math.PI))
  // Bringing the wrist in also contracts the fan, like a hand closing.
  const at = (u, y) =>
    perch(
      [round(a + u * dx), round(y), round(b + u * dz)],
      [round((a + u * dx) * 0.81), round(y), round((b + u * dz) * 0.21)],
    )
  const length = perch(round(0.5 * l), round(Math.hypot(0.81 * dx, 0.21 * dz) * 0.5))
  const tint = i < 5 ? black : i === 5 ? mat('fur', [0.117, 0.14, 0.18]) : silver
  primaries.push(egg(at(0.5, g), [length, 0.0062, perch(dim, 0.012)], tint, [0, axis, 0]))
  if (i < 5) {
    const w = i < 2 ? 0.021 : 0.007
    const u = i < 2 ? 0.886 : 0.958
    mirrors.push(egg(at(u, g), [w, 0.00615, perch(i < 2 ? 0.014 : 0.009, 0.0055)], white, [0, axis, 0]))
  }
}
defs.Primaries = smooth(0.0017, ...primaries)
defs.Mirrors = smooth(0.0008, ...mirrors)
defs.Wrist = smooth(
  0.006,
  egg(
    perch([0.096, 0.003, -0.023], [0.068, 0.004, -0.002]),
    perch([0.15, 0.018, 0.063], [0.124, 0.016, 0.021]),
    silver,
    [3, perch(19, 0), 0],
  ),
  egg(
    perch([0.068, 0.006, -0.073], [0.035, 0.007, -0.017]),
    perch([0.11, 0.014, 0.066], [0.095, 0.013, 0.02]),
    silver,
    [3, perch(19, 0), 0],
  ),
  egg(
    perch([0.149, 0.002, -0.018], [0.068, 0.004, -0.006]),
    perch([0.101, 0.013, 0.029], [0.088, 0.012, 0.011]),
    silver,
    [3, perch(12, 0), 0],
  ),
)
defs.Wing = union(
  ref('Coverts'),
  ref('Secondaries'),
  xf(
    union(ref('Wrist'), ref('Primaries'), ref('Mirrors')),
    perch([0.319, 0.012, 0.045], [0.034, 0.021, -0.006]),
    bilateral('Hand'),
  ),
)
defs.Wings = mirror(xf(ref('Wing'), [0.042, 0.024, 0.047], bilateral('Wing'), v('wingSpan')))

defs.Fan = smooth(
  0.002,
  ...Array.from({ length: 9 }, (_, i) => {
    const d = i - 4
    return egg(
      [d * 0.008, -0.001 * Math.abs(d), -0.084],
      [0.017, 0.006, 0.09 - 0.00037 * d * d],
      white,
      [0, mul(-d, add(4, mul(4, v('fan')))), 0],
    )
  }),
)
defs.Tail = xf(ref('Fan'), [0, 0.011, -0.135], v('tailTurn'))
// The toes all terminate at y = −.19 m when standing. Rotate both shanks
// back through the hip and gather the toes for a flush in-flight silhouette.
defs.Shin = smooth(
  0.003,
  bone([0, 0, 0], [0, -0.046, -0.018], 0.012, 0.0065, rose),
  bone([0, -0.046, -0.018], [0, -0.129, 0.006], 0.0065, 0.0049, rose),
)
const ankle = [0, -0.129, 0.006]
const toes = [
  [-0.019, -0.006, 0.042],
  [0, -0.006, 0.051],
  [0.023, -0.006, 0.041],
]
defs.Palm = smooth(
  0.0014,
  ...toes.map((q) => bone([0, -0.001, 0], q, 0.0046, 0.0028, rose)),
  ...toes.slice(1).map((q, i) => web([0, -0.001, 0], toes[i], q, 0.0019, rose)),
)
defs.Feet = mirror(
  xf(union(ref('Shin'), xf(ref('Palm'), ankle, v('toeTurn'))), [0.03, -0.052, -0.049], v('legs')),
)

const doc = JSON.parse(
  JSON.stringify({
    title: 'Herring gull',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'gull',
    description:
      'A silver-backed Thames gull. Fold tucks the wings against the mantle. The port and starboard wrists have independent angles.',
    camera: { distance: 1.48, theta: 0.55, phi: 1.23, target: [0, 0, 0] },
    params,
    channels: gullPose(),
    defs,
    root: union(ref('Body'), ref('Scapulars'), ref('Face'), ref('Wings'), ref('Tail'), ref('Feet')),
  }),
)
const program = compileField(doc)
const text = sceneToSexpr(doc)
assert.deepEqual(sexprToScene(text), doc)
const dir = new URL('../../public/wildlife/', import.meta.url)
mkdirSync(dir, { recursive: true })
writeFileSync(new URL('gull.sexpr', dir), text + '\n')
writeFileSync(new URL('gull.json', dir), JSON.stringify(doc, null, 2) + '\n')
console.log(doc.title, program.count, 'fields in', program.groups.length, 'regions')
