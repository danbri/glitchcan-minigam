// Crumble, a walking furnace in a shell of toasted marshmallow.
// This authoring script emits the portable Lucid templates and their rest pose.
import { v, op, scalar, color, ref, union, smooth, mirror, xf, egg, mat, sweep } from './kit.mjs'
import { crumblePose } from '../../src/worlds/crumble-pose.js'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr, sexprToScene } from '../../src/engine/lucid-sexpr.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const add = (...x) => op('add', ...x),
  mul = (...x) => op('mul', ...x),
  mix = (a, b, u) => op('mix', a, b, u)
const side = v('sideX'),
  choose = (a, b) => mix(b, a, mul(0.5, add(1, side)))
const paired = (id) => choose(v('left' + id), v('right' + id))
// Stay in the reflected frame inside the limb, while leaving the anchors
// useful as actor-local metre coordinates to the physics and FX layers.
const joint = (id) => mul(paired(id), [side, 1, 1])
const biscuit = (c) => mat('toasted', c)
const cream = biscuit(v('vanilla')),
  golden = biscuit([0.95, 0.53, 0.226]),
  toast = biscuit(v('toast'))
const white = biscuit([1, 0.94, 0.795]),
  burn = biscuit([0.152, 0.031, 0.009]),
  ash = biscuit(v('charcoal'))
const hot = (c, a) => mat('gem', c, mul(v('flame'), v('heat'), a))
const lava = hot([1, 0.083, 0.002], 0.86),
  honey = hot(v('caramel'), 1.5),
  light = hot([1, 0.69, 0.166], 2.4)
const gradient = (a, b) => ({ ...a, endColor: b.color })
const defs = {}

// The vanilla shell is pulled over the furnace. The exposed tips of the
// same drips can be varied independently by each call site.
defs.Drip = union(
  sweep(
    [0, 0.24, -0.21],
    [0.072, -0.3, 0.1],
    [0, mul(-0.8, v('length')), 0.012],
    [0.32, 0.115, 0.154],
    gradient(cream, golden),
  ),
  egg([0, mul(-0.81, v('length')), 0], [0.193, 0.274, 0.2], golden),
)
const drip = (p, n, s = 1) =>
  xf(ref('Drip', { length: add(n, mul(v('melt'), v('stretch'))) }), p, null, s)
defs.Shell = smooth(
  0.86,
  egg([0, 0.17, -0.36], [3.18, 4.37, 2.59], cream, [7, 0, -6]),
  egg([0, 2, -0.26], [3.58, 2.54, 2.78], white, [-11, 0, -7]),
  sweep(
    [-2.44, 2.77, -0.57],
    [-0.38, 4.04, -1.86],
    [2.33, 3.14, -0.48],
    [1.45, 1.97, 1.39],
    gradient(golden, cream),
  ),
  egg([0, -2.39, -0.36], [3.04, 2.97, 2.53], golden, [-7, 0, 7]),
  egg([0, -3.12, 0.27], [2.92, 2.23, 2.51], cream, [-12, 0, -7]),
  egg([0, -1.94, 0.69], [2.67, 1.37, 1.93], cream, [-9, 0, 8]),
)
defs.Crucible = union(
  // Caramel rises in tapering eddies, each nested within the darker crust.
  egg([0, 0.18, 2.13], [2.17, 2.65, 0.87], burn, [0, 0, -9]),
  egg([0.07, 0.1, 2.39], [1.84, 2.29, 0.76], lava, [0, 0, -14]),
  smooth(
    0.33,
    sweep(
      [0.08, -1.24, 2.81],
      [-1.03, 0.03, 2.93],
      [0.31, 1.93, 2.82],
      [0.42, 1.01, 0.095],
      gradient(honey, lava),
    ),
    sweep(
      [0.17, -1.51, 2.77],
      [1.28, -0.63, 3.02],
      [0.91, 0.91, 2.88],
      [0.3, 0.78, 0.094],
      gradient(lava, honey),
    ),
  ),
  sweep(
    [0.09, -0.98, 3.26],
    [-0.36, -0.57, 3.65],
    [-0.15, 0.66, 3.52],
    [0.26, 0.49, 0.041],
    gradient(light, honey),
  ),
)
defs.Melt = smooth(
  0.33,
  sweep(
    [-2.48, 2.66, 1.23],
    [-1.63, 1.45, 3.35],
    [0.53, 2.39, 2.68],
    [1.09, 0.82, 0.31],
    gradient(white, cream),
  ),
  sweep(
    [-0.36, 2.27, 2.6],
    [1.63, 1.29, 3.01],
    [2.34, 2.56, 1.45],
    [0.37, 0.69, 1.07],
    gradient(cream, white),
  ),
  mirror(
    sweep(
      [2.06, 1.81, 1.98],
      [2.24, 0.11, 2.82],
      [1.07, -2.16, 2.37],
      [0.76, 0.39, 0.59],
      gradient(cream, toast),
    ),
  ),
  sweep(
    [-2.36, -0.88, 1.4],
    [-0.43, -3.95, 3.05],
    [2.44, -0.69, 1.54],
    [0.61, 0.86, 0.62],
    gradient(cream, golden),
  ),
  drip([-1.19, 1.92, 2.99], 1.78, 1.06),
  drip([0.43, 2.17, 3.11], 1.14, 0.93),
  drip([1.58, 1.78, 2.74], 1.58, 0.89),
  drip([0.83, -1.95, 2.56], 1.26, 1.22),
)
// The seam left by the fire is offset from the spine.
defs.Crust = smooth(
  0.19,
  sweep(
    [-2.32, 2.52, -1.64],
    [0.34, 3.8, -4.08],
    [2.11, 1.76, -2.04],
    [0.45, 0.83, 0.44],
    gradient(golden, burn),
  ),
  sweep(
    [1.41, 2.63, -2.38],
    [1.5, 0.19, -3.29],
    [-1.87, -1.73, -1.97],
    [0.62, 0.37, 0.16],
    gradient(toast, cream),
  ),
  sweep(
    [-0.68, 2.93, -2.92],
    [-1.06, 0.32, -3.23],
    [-1.86, 0.23, -2.1],
    [0.42, 0.18, 0.22],
    gradient(golden, toast),
  ),
)
defs.Furnace = union(ref('Shell'), ref('Crucible'), ref('Melt'), ref('Crust'))
defs.Belly = smooth(
  0.53,
  egg(v('pelvis'), [2.59, 2.13, 2.19], golden),
  egg(add(v('pelvis'), [0.04, 0.19, 0.3]), [2.95, 1.49, 2.4], cream, [8, 0, -12]),
  sweep(
    add(v('pelvis'), [-2.34, 0.33, 0.64]),
    add(v('pelvis'), [0.74, -1.53, 3.67]),
    add(v('pelvis'), [2.01, 0.71, 1.09]),
    [0.56, 0.87, 0.72],
    gradient(toast, cream),
  ),
  egg(add(v('pelvis'), [0, 1.24, 0.21]), [2.99, 1.41, 2.69], cream, [0, 0, 12]),
  sweep(
    add(v('pelvis'), [0, 0.06, -0.26]),
    mix(v('pelvis'), v('chest'), 0.47),
    v('chest'),
    [1.95, 1.74, 2.31],
    gradient(toast, cream),
  ),
)

// Hard caramel pushed out through the crown. Their shared profile, lean and
// scale are editable independently. An ember burns in each broken tip.
defs.Spire = smooth(
  0.19,
  sweep([0, 0, 0], v('curve'), v('point'), [0.78, 0.55, 0.109], gradient(toast, ash)),
  egg([0, 0.04, 0], [0.84, 0.51, 0.8], burn),
  sweep(
    [-0.3, 0.04, 0.48],
    [-0.29, 0.62, 0.46],
    add(v('point'), [-0.055, -0.23, 0.1]),
    [0.164, 0.075, 0.028],
    gradient(burn, lava),
  ),
)
defs.Crown = smooth(
  0.52,
  egg([0, 0.31, -0.28], [2.56, 2.39, 2.39], cream),
  egg([0, -1.41, -0.84], [2.71, 2.04, 2.39], golden, [-14, 0, -7]),
  egg([0.08, 1.33, 0.05], [2.58, 1.64, 2.38], golden, [6, 0, -9]),
  sweep(
    [-1.84, 1.72, 0.42],
    [-1.26, 2.62, 0.77],
    [1.91, 1.77, 0.14],
    [0.76, 0.98, 0.77],
    gradient(cream, toast),
  ),
  mirror(
    sweep(
      [1.96, 0.36, -0.28],
      [2.66, -1.15, 0.77],
      [1.3, -1.72, 1.12],
      [0.98, 0.73, 0.77],
      gradient(golden, cream),
    ),
  ),
)
defs.Scorch = union(
  smooth(
    0.08,
    egg([0.84, 2.39, 1.13], [0.86, 0.25, 0.71], toast, [33, 10, -21]),
    egg([1.42, 2.19, 1.36], [0.43, 0.19, 0.47], ash, [39, 0, -21]),
    egg([0.16, 2.4, 1.35], [0.28, 0.15, 0.35], toast, [37, 12, 0]),
    egg([0.93, 2.48, 1.15], [0.23, 0.26, 0.42], ash, [52, 10, -18]),
  ),
  egg([-2.43, 0.85, 0.69], [0.29, 0.48, 0.4], toast, [-11, 17, 20]),
)
defs.Socket = union(
  egg([1.13, 0.17, 1.98], [1.26, 0.94, 0.5], ash, [-6, 22, 13]),
  egg([1.16, 0.16, 2.32], [0.75, mul(0.484, v('blink')), 0.256], lava, [0, 23, 15]),
  egg([1.13, 0.15, 2.456], [0.38, mul(0.441, v('blink')), 0.191], light, [0, 22, 15]),
  smooth(
    0.27,
    sweep(
      [0.21, 0.46, 2.48],
      [1.43, 0.77, 2.81],
      [2.37, 1.13, 1.29],
      [0.33, 0.65, 0.56],
      gradient(toast, cream),
    ),
    sweep(
      [0.63, 0.81, 2.28],
      [1.76, 1.41, 2.3],
      [2.22, 1.38, 0.83],
      [0.49, 0.63, 0.77],
      gradient(golden, cream),
    ),
  ),
  sweep(
    [0.57, -0.47, 2.13],
    [1.66, -0.82, 2.29],
    [2.47, 0.17, 1.01],
    [0.21, 0.27, 0.45],
    gradient(burn, golden),
  ),
)
defs.Jaw = union(
  egg([0, -1.17, 1.76], [1.95, add(0.64, mul(0.59, v('jaw'))), 0.62], ash, [9, 0, 0]),
  egg([0, -1.2, 2.17], [1.47, add(0.23, mul(0.37, v('jaw'))), 0.25], lava),
  smooth(
    0.25,
    sweep(
      [-1.76, -1.28, 1.53],
      [0, add(-1.63, mul(-1.75, v('jaw'))), 2.42],
      [1.73, -1.27, 1.63],
      [0.38, 0.67, 0.38],
      gradient(golden, toast),
    ),
    drip([-0.68, -0.85, 2.38], 0.75, 0.64),
    drip([1.05, -0.81, 2.26], 0.53, 0.71),
  ),
)
defs.Head = union(
  ref('Crown'),
  ref('Scorch'),
  ref('Jaw'),
  mirror(xf(ref('Socket'), [0, paired('Brow'), 0])),
  mirror(
    xf(
      ref('Spire', {
        curve: [1.02, 0.7, -0.18],
        point: choose([0.87, 2.14, -0.45], [1.23, 1.54, -0.63]),
      }),
      [1.73, 2.07, -0.42],
      null,
      mul(v('hornSize'), choose(1, 0.82)),
    ),
  ),
)

// The same limb templates drive both sides. Ref arguments keep all moving
// joint coordinates available when opening a template in the graph editor.
const start = v('rootJoint'),
  bend = v('bendJoint'),
  end = v('endJoint')
const midway = (a, b, off) => add(mix(a, b, 0.5), off)
defs.Arm = smooth(
  0.61,
  sweep(
    start,
    midway(start, bend, [0.09, 0.44, 0.17]),
    bend,
    [1.58, 1.37, 0.97],
    gradient(cream, golden),
  ),
  sweep(bend, midway(bend, end, [0.04, 0.13, 0.21]), end, [1.05, 1.64, 0.91], gradient(golden, cream)),
  egg(start, [1.71, 1.91, 1.94], white),
  egg(add(mix(bend, end, 0.44), [0.04, -0.14, 0.09]), [1.23, 1.43, 1.34], golden, [0, 0, 19]),
  egg(add(mix(start, bend, 0.31), [-0.18, 0.16, 0.02]), [1.51, 1.1, 1.62], cream, [14, 0, -20]),
  egg(add(start, [0.31, 0.96, 0.47]), [1.17, 1.27, 1.26], golden, [17, 17, 0]),
)
defs.Digit = sweep(
  [0, -0.49, 0.52],
  [0, -1.39, 0.82],
  [0, -1.5, 0.1],
  [0.35, 0.59, 0.38],
  gradient(cream, toast),
)
defs.Fist = smooth(
  0.23,
  egg([0, -0.38, 0.05], [1.19, 1.17, 1.18], cream),
  xf(ref('Digit'), [-0.62, 0.03, 0]),
  xf(ref('Digit'), [0, 0, 0.03], null, 1.1),
  xf(ref('Digit'), [0.62, 0.13, -0.08]),
  sweep(
    [-0.71, -0.08, 0.04],
    [-1.26, -0.74, 0.28],
    [-0.74, -1.11, 0.73],
    [0.47, 0.38, 0.36],
    gradient(golden, toast),
  ),
)
defs.Leg = smooth(
  0.51,
  sweep(
    start,
    midway(start, bend, [0.04, 0.28, -0.55]),
    bend,
    [1.36, 1.68, 1.18],
    gradient(golden, cream),
  ),
  sweep(bend, midway(bend, end, [0.15, -0.36, -0.45]), end, [1.23, 1.68, 1.02], gradient(cream, toast)),
  egg(add(bend, [0.09, 0.47, 0.07]), [1.43, 1.15, 1.53], cream, [9, 2, 14]),
  egg(add(mix(bend, end, 0.38), [0.06, 0.07, 0.12]), [1.51, 1.12, 1.57], golden, [9, 2, -18]),
  egg(add(mix(start, bend, 0.23), [0.05, 0.07, 0.08]), [1.62, 1.63, 1.59], cream, [6, -13, 15]),
)
defs.Pad = smooth(
  0.23,
  egg([0, 1.14, -0.11], [1.43, 1.14, 2.11], golden),
  egg([0, 1.69, -0.22], [1.38, 0.94, 1.68], cream),
  egg([-0.76, 0.79, 1.42], [0.64, 0.75, 1.02], cream),
  egg([0.075, 0.82, 1.51], [0.57, 0.78, 1.12], cream),
  egg([0.86, 0.74, 1.29], [0.56, 0.71, 0.96], golden),
)
const chain = (id, a, b, c) => ref(id, { rootJoint: joint(a), bendJoint: joint(b), endJoint: joint(c) })
const doc = JSON.parse(
  JSON.stringify({
    title: 'Crumble',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'crumble',
    description:
      'A walking marshmallow furnace. Metres, +Z forward. Ref templates share anatomy while each side responds independently.',
    camera: { distance: 43, theta: 0.36, phi: 1.58, target: [0, 12.9, 0.35] },
    params: {
      vanilla: color([1, 0.862, 0.647], 'Whipped marshmallow'),
      toast: color([0.612, 0.193, 0.035], 'Toasted edges'),
      charcoal: color([0.037, 0.009, 0.006], 'Charred crust'),
      caramel: color([1, 0.337, 0.01], 'Liquid caramel'),
      hornSize: scalar(1, 0.68, 1.5, 'Burnt sugar horns'),
      stretch: scalar(1, 0, 2, 'Melting drips'),
      heat: scalar(1, 0, 2.5, 'Ember intensity'),
    },
    channels: { sideX: 1, ...crumblePose() },
    defs,
    root: union(
      ref('Belly'),
      xf(ref('Furnace'), v('chest'), v('chestTurn')),
      xf(ref('Head'), v('head'), v('headTurn')),
      mirror(
        union(
          chain('Arm', 'Shoulder', 'Elbow', 'Wrist'),
          xf(ref('Fist'), joint('Wrist'), mul(paired('FistTurn'), [1, side, side])),
        ),
      ),
      mirror(union(chain('Leg', 'Hip', 'Knee', 'Ankle'), xf(ref('Pad'), joint('Foot')))),
    ),
  }),
)
const program = compileField(doc)
const text = sceneToSexpr(doc)
assert.deepEqual(sexprToScene(text), doc)
const dir = new URL('../../public/wildlife/', import.meta.url)
mkdirSync(dir, { recursive: true })
writeFileSync(new URL('crumble.sexpr', dir), text + '\n')
writeFileSync(new URL('crumble.json', dir), JSON.stringify(doc, null, 2) + '\n')
console.log(doc.title, program.count, 'fields', program.groups.length, 'groups')
