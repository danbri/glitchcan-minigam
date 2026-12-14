// Red fox, portable Lucid graph. Keep the drawing in metres. Joint signals
// assign offsets in each side's local frame, leaving the templates reusable.
import { v, op, scalar, color, ref, union, smooth, mirror, xf, egg, web, mat, sweep } from './kit.mjs'
import { foxPose } from '../../src/worlds/fox-pose.js'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr, sexprToScene } from '../../src/engine/lucid-sexpr.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const mul = (...args) => op('mul', ...args),
  add = (...args) => op('add', ...args),
  mix = (a, b, u) => op('mix', a, b, u)
const station = (origin, channel) => add(origin, v(channel))
const side = mul(0.5, add(1, v('sideX')))
const paired = (id) => mix(v('right' + id), v('left' + id), side)
const limb = (point, id) => add(point, paired(id))
const fur = (c) => mat('fur', c)
const blend = (a, b) => ({ ...a, endColor: b.color })
const coat = fur(v('coat')),
  chin = fur(v('bib')),
  dark = fur(v('stockings')),
  cream = fur([0.89, 0.69, 0.41])
const copper = fur([0.7, 0.171, 0.038]),
  gold = fur([0.98, 0.356, 0.06]),
  shade = fur([0.373, 0.084, 0.033]),
  tip = fur([0.95, 0.844, 0.69])
const jet = mat('plain', [0.007, 0.004, 0.006]),
  liner = fur([0.034, 0.009, 0.005])
const defs = {}
const rib = station([0, 0.337, 0.125], 'chest'),
  hip = station([0, 0.34, -0.18], 'pelvis')
const humerus = limb([0.066, 0.337, 0.182], 'Shoulder'),
  thigh = limb([0.068, 0.34, -0.186], 'Hip')
const elbow = limb([0.068, 0.216, 0.123], 'Elbow'),
  knee = limb([0.076, 0.233, -0.087], 'Knee')
const wrist = limb([0.059, 0.077, 0.189], 'Wrist'),
  hock = limb([0.062, 0.133, -0.26], 'Hock')
const fore = limb([0.059, 0.017, 0.21], 'ForePaw'),
  rear = limb([0.062, 0.017, -0.215], 'HindPaw')
const foreArc = add(mix(humerus, elbow, 0.49), [0.004, 0, 0.029])
const hindArc = add(mix(thigh, knee, 0.5), [0.006, -0.032, -0.046])
const neck = v('neck')
defs.Collar = union(
  sweep(
    station([0, 0.354, 0.144], 'chest'),
    mix(rib, neck, 0.53),
    neck,
    [0.112, 0.104, 0.073],
    blend(copper, coat),
  ),
  sweep(
    station([0, 0.27, 0.225], 'chest'),
    station([0, 0.377, 0.273], 'chest'),
    add(neck, [0, -0.028, 0.031]),
    [0.022, 0.081, 0.053],
    chin,
  ),
  // The lateral points of the ruff sweep back into shoulder fur.
  mirror(
    sweep(
      add(neck, [0.041, -0.04, 0.008]),
      add(neck, [0.077, -0.054, -0.028]),
      add(neck, [0.089, -0.084, -0.103]),
      [0.043, 0.041, 0.003],
      blend(cream, coat),
    ),
  ),
)
defs.Mantle = smooth(
  0.036,
  egg(rib, [0.1, add(0.116, mul(0.003, v('breathe'))), 0.183], coat),
  sweep(hip, [0, 0.336, -0.03], rib, [0.106, 0.074, 0.099], blend(copper, coat)),
  egg(hip, [0.099, 0.108, 0.135], copper),
  sweep(
    station([0, 0.399, -0.227], 'pelvis'),
    [0, 0.444, -0.018],
    station([0, 0.434, 0.178], 'chest'),
    [0.033, 0.041, 0.029],
    shade,
  ),
  sweep(
    station([0, 0.26, -0.164], 'pelvis'),
    [0, 0.288, -0.016],
    station([0, 0.261, 0.175], 'chest'),
    [0.024, 0.027, 0.054],
    blend(cream, chin),
  ),
  mirror(
    union(
      sweep(humerus, foreArc, elbow, [0.063, 0.052, 0.012], blend(coat, copper)),
      sweep(thigh, hindArc, knee, [0.072, 0.074, 0.023], blend(copper, coat)),
    ),
  ),
  ref('Collar'),
)
defs.Pad = smooth(
  0.004,
  egg([0, 0.002, -0.004], [0.021, 0.019, 0.028], dark),
  egg([0, -0.001, 0.014], [0.009, 0.016, 0.022], dark),
  mirror(egg([0.013, -0.002, 0.011], [0.008, 0.015, 0.019], dark, [0, 5, 0])),
)
defs.Foreleg = union(
  smooth(
    0.016,
    sweep(humerus, foreArc, elbow, [0.057, 0.053, 0.032], blend(coat, copper)),
    sweep(
      elbow,
      mix(elbow, wrist, 0.26),
      mix(elbow, wrist, 0.55),
      [0.031, 0.026, 0.019],
      blend(copper, dark),
    ),
    sweep(mix(elbow, wrist, 0.55), mix(elbow, wrist, 0.72), wrist, [0.019, 0.017, 0.016], dark),
    sweep(wrist, mix(wrist, fore, 0.54), fore, [0.016, 0.013, 0.018], dark),
  ),
  xf(ref('Pad'), fore),
)
defs.Hindleg = union(
  smooth(
    0.02,
    sweep(thigh, hindArc, knee, [0.065, 0.07, 0.046], blend(copper, coat)),
    sweep(
      knee,
      add(mix(knee, hock, 0.43), [0, -0.018, 0]),
      mix(knee, hock, 0.7),
      [0.041, 0.041, 0.021],
      blend(coat, shade),
    ),
    sweep(mix(knee, hock, 0.7), mix(knee, hock, 0.87), hock, [0.021, 0.021, 0.017], blend(shade, dark)),
    sweep(hock, add(mix(hock, rear, 0.5), [0, -0.017, -0.014]), rear, [0.017, 0.015, 0.016], dark),
  ),
  xf(ref('Pad'), rear),
)

// An arc-length chain with C1 joins. The narrower tail root and the
// lightly pointed tip each have their own colour transition.
const tailColors = [shade, copper, coat, copper, shade, tip, chin]
const radius = [0.03, 0.056, 0.073, 0.085, 0.075, 0.054, 0.005]
const point = (i) => v('brush' + i),
  mid = (i) => mix(point(i), point(i + 1), 0.5)
const midR = (i) => (radius[i] + radius[i + 1]) * 0.5
const r = (n) => mul(n, v('fullness'))
defs.Brush = union(
  ...[1, 2, 3, 4, 5].map((i) =>
    sweep(
      i === 1 ? point(0) : mid(i - 1),
      point(i),
      i === 5 ? point(6) : mid(i),
      [r(i === 1 ? radius[0] : midR(i - 1)), r(radius[i]), r(i === 5 ? radius[6] : midR(i))],
      blend(tailColors[i], tailColors[i + 1]),
    ),
  ),
)
// A black-backed pinna with a warm interior and a pale rolled rim.
defs.Ear = union(
  smooth(
    0.006,
    web([-0.039, -0.008, 0.003], [0.04, -0.012, 0.004], [0.014, 0.109, -0.015], 0.009, dark),
    sweep(
      [-0.035, -0.01, 0.008],
      [-0.03, 0.042, 0.01],
      [0.014, 0.108, -0.012],
      [0.013, 0.013, 0.003],
      blend(coat, dark),
    ),
    sweep(
      [0.033, -0.008, 0.003],
      [0.039, 0.044, -0.002],
      [0.014, 0.108, -0.012],
      [0.015, 0.01, 0.003],
      blend(coat, dark),
    ),
  ),
  web(
    [-0.028, 0.009, 0.017],
    [0.029, 0.003, 0.016],
    [0.014, 0.092, -0.002],
    0.005,
    fur([0.385, 0.132, 0.082]),
  ),
  smooth(
    0.004,
    sweep(
      [-0.029, 0.003, 0.019],
      [-0.02, 0.043, 0.016],
      [0.012, 0.092, -0.001],
      [0.008, 0.006, 0.001],
      blend(chin, cream),
    ),
    sweep(
      [0.028, 0.004, 0.016],
      [0.032, 0.04, 0.013],
      [0.014, 0.092, -0.001],
      [0.01, 0.004, 0.002],
      cream,
    ),
    sweep(
      [0, 0.004, 0.019],
      [0.011, 0.022, 0.021],
      [0.013, 0.054, 0.01],
      [0.021, 0.007, 0.001],
      blend(chin, cream),
    ),
  ),
)
const open = (n) => add(0.0003, mul(n, op('sub', 1, v('blink'))))
defs.Eye = union(
  smooth(
    0.003,
    egg([0, 0, 0], [0.022, open(0.012), 0.011], liner),
    sweep(
      [-0.012, -0.007, 0.002],
      [-0.023, -0.015, 0.001],
      [-0.03, -0.021, -0.004],
      [0.006, 0.003, 0.001],
      liner,
    ),
    sweep([0.01, 0.004, 0], [0.019, 0.009, 0], [0.031, 0.018, -0.007], [0.009, 0.005, 0.001], liner),
  ),
  egg([0, 0, 0.004], [0.012, open(0.0104), 0.009], mat('gem', v('iris'), 0.19)),
  egg([0, 0, 0.008], [0.0046, open(0.0098), 0.006], jet),
  egg(
    [mul(-0.003, v('sideX')), open(0.0034), 0.014],
    [0.0028, open(0.0027), 0.001],
    mat('gem', [1, 0.981, 0.92], 1.2),
  ),
  sweep(
    [-0.015, 0.015, -0.004],
    [0.004, 0.023, 0.004],
    [0.025, 0.023, -0.008],
    [0.004, 0.007, 0.002],
    gold,
  ),
)
defs.Muzzle = union(
  sweep(
    [0, -0.009, 0.048],
    [0, -0.016, 0.09],
    [0, -0.027, 0.144],
    [0.053, 0.031, 0.021],
    blend(coat, gold),
  ),
  sweep([0, -0.05, 0.062], [0, -0.056, 0.115], [0, -0.041, 0.138], [0.036, 0.014, 0.016], chin),
  mirror(
    sweep(
      [0.012, -0.035, 0.123],
      [0.034, -0.036, 0.073],
      [0.065, -0.023, 0.03],
      [0.016, 0.025, 0.026],
      blend(chin, tip),
    ),
  ),
)
defs.Mask = smooth(
  0.011,
  egg([0, 0, 0.003], [0.085, 0.076, 0.092], coat),
  egg([0, 0.021, 0.027], [0.068, 0.057, 0.073], gold),
  ref('Muzzle'),
  mirror(
    union(
      sweep(
        [0.048, -0.033, 0.028],
        [0.092, -0.029, 0.024],
        [0.113, -0.046, -0.048],
        [0.04, 0.028, 0.001],
        chin,
      ),
      sweep(
        [0.052, -0.002, 0.033],
        [0.08, 0.008, 0.006],
        [0.111, -0.012, -0.057],
        [0.034, 0.027, 0.001],
        blend(gold, copper),
      ),
      sweep(
        [0.049, -0.047, 0.027],
        [0.073, -0.05, 0.002],
        [0.092, -0.072, -0.034],
        [0.026, 0.021, 0.001],
        blend(chin, cream),
      ),
    ),
  ),
)
defs.Nose = union(
  smooth(
    0.002,
    egg([0, -0.02, 0.15], [0.022, 0.014, 0.013], jet),
    egg([0, -0.028, 0.154], [0.012, 0.011, 0.009], jet),
  ),
  mirror(
    egg(
      [0.012, -0.022, 0.161],
      [0.006, 0.0032, 0.0024],
      mat('plain', [0.002, 0.001, 0.001]),
      [0, 17, 24],
    ),
  ),
  mirror(
    sweep(
      [0.004, -0.044, 0.15],
      [0.024, -0.046, 0.12],
      [0.041, -0.046, 0.082],
      [0.002, 0.002, 0.0008],
      liner,
    ),
  ),
)
defs.Head = union(
  ref('Mask'),
  ref('Nose'),
  mirror(xf(ref('Eye'), [0.044, 0.008, 0.077], [-5, 29, 11])),
  mirror(xf(ref('Ear'), [0.052, 0.051, -0.021], paired('Ear'), v('earLength'))),
)
const doc = JSON.parse(
  JSON.stringify({
    title: 'Red fox',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'fox',
    description:
      'Red fox, metres, +Z forward. Mirror scopes share anatomy while joint, ear and tail channels respond independently.',
    camera: { distance: 1.8, theta: 0.99, phi: 1.42, target: [0, 0.323, -0.035] },
    params: {
      coat: color([0.93, 0.199, 0.034], 'Ginger guard hairs'),
      bib: color([0.983, 0.865, 0.696], 'Throat and cheeks'),
      stockings: color([0.026, 0.015, 0.016], 'Socks and ear backs'),
      iris: color([0.951, 0.406, 0.069], 'Amber iris'),
      fullness: scalar(1, 0.7, 1.3, 'Brush thickness'),
      earLength: scalar(1, 0.75, 1.22, 'Ear length'),
    },
    channels: { sideX: 1, ...foxPose() },
    defs,
    root: union(
      ref('Mantle'),
      ref('Brush'),
      mirror(ref('Foreleg')),
      mirror(ref('Hindleg')),
      xf(ref('Head'), neck, v('headTurn')),
    ),
  }),
)
const program = compileField(doc)
const text = sceneToSexpr(doc)
assert.deepEqual(sexprToScene(text), doc)
const dir = new URL('../../public/wildlife/', import.meta.url)
mkdirSync(dir, { recursive: true })
writeFileSync(new URL('fox.sexpr', dir), text + '\n')
writeFileSync(new URL('fox.json', dir), JSON.stringify(doc, null, 2) + '\n')
console.log(doc.title, program.count, 'fields', program.groups.length, 'groups')
