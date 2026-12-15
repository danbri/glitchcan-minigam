// The jellyfish (src/worlds/jellyfish.js): a field whose every primitive is placed by its soft body. The bell
// is one smooth shell of revolution (primitive bell), the 24 tentacles four regions of 18 sweeps, the oral arms
// four regions (one an arm) of a sweep spine and a ruffled membrane curtain; finishes jelly, gel and frill (materials.js) are translucent.
// The scene carries the body as its physics section (physics.soft), so the S-expression alone describes it.
//   node scripts/fields/jellyfish.mjs
// Writes public/wildlife/jellyfish.json and jellyfish.sexpr. Docs: docs/gpu-soft-physics-20261215.md.
import { v, union, smooth, mat, color, scalar, ref } from './kit.mjs'
import { jellyfishPhysics, jellyChannels, ARM_RUFFLE } from '../../src/worlds/jellyfish.js'
import { compileSoft } from '../../../lucid/core/physics/soft-model.js'
import { SoftXpbd } from '../../src/engine/characters/xpbd.js'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr, sexprToScene } from '../../src/engine/lucid-sexpr.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const physics = jellyfishPhysics()
const cpu = new SoftXpbd(compileSoft(physics, { tier: 'cpu' }))
const round = (x) => (Array.isArray(x) ? x.map(round) : typeof x === 'number' ? +x.toFixed(4) : x)
const channels = Object.fromEntries(Object.entries(jellyChannels(cpu)).map(([k, x]) => [k, round(x)]))
channels.softReach = 0
// On the GPU path, until the first readback (src/worlds/jellyfish.js), the channels keep the rest pose; the bell
// can drift within its leash (6 m) and the tentacles trail 3 m, so each primitive's bounds grow by 10 m x
// softReach (1 then; 0.15 once the readbacks move the channels).
const REACH = 10
const reach = { expr: 'mul', args: [REACH, v('softReach')] }
const bellPaint = mat('jelly', v('bell'), v('glow'))
const armPaint = mat('frill', v('arms'), v('glow'))
const tentPaint = mat('gel', v('tentacles'), v('glow'))
// tentacle radius (m) at a fraction u of its length: 14 mm at the root to 4 mm at the tip
const tr = (u) => +(0.014 - 0.01 * u).toFixed(4)
const prim = (e) => {
  const c = (k) => v(e.shape + '_' + k)
  if (e.kind === 'bell')
    return { type: 'bell', id: e.shape, params: { apex: c('a'), b: c('b'), c: c('c'), d: c('d'), radii: [0.07, 0.045, 0.012], bulge: 1.05, reach }, material: bellPaint }
  if (e.kind === 'membrane') {
    // a panel on the spine (…a) is full at its corner c, one on the frill edge (…b) along its a-b edge
    const ruffle = (e.shape.endsWith('a') ? 1 : -1) * ARM_RUFFLE.amplitude
    return { type: 'membrane', id: e.shape, params: { a: c('a'), b: c('b'), c: c('c'), thickness: e.r[0], ruffle, folds: ARM_RUFFLE.folds, reach }, material: armPaint }
  }
  const spine = /^arm\d\.s(\d)$/.exec(e.shape)
  if (spine) {
    // the arm's spine: 35 mm at the mouth to 12 mm at the tip
    const k = +spine[1],
      ar = (u) => +(0.035 - 0.023 * u).toFixed(4)
    return { type: 'sweep', id: e.shape, params: { start: c('a'), control: c('b'), end: c('c'), radii: [ar(Math.max(0, k - 0.5) / 2.5), ar(k / 2.5), ar(Math.min(2.5, k + 0.5) / 2.5)], reach }, material: armPaint }
  }
  const k = +e.shape.split('.')[1]
  return { type: 'sweep', id: e.shape, params: { start: c('a'), control: c('b'), end: c('c'), radii: [tr(Math.max(0, k - 0.5) / 2.5), tr(k / 2.5), tr(Math.min(2.5, k + 0.5) / 2.5)], reach }, material: tentPaint }
}
const skin = physics.skin
const pick = (re) => skin.filter((e) => re.test(e.shape)).map(prim)
// Author order is draw order and the gel blends over what is drawn before it: the arms and the tentacles
// (under and inside the bell) first, the bell last.
const defs = {
  ...Object.fromEntries([0, 1, 2, 3].map((j) => [`Arm${j}`, smooth(0.03, ...pick(new RegExp(`^arm${j}\\.`)))])),
  ...Object.fromEntries([0, 1, 2, 3].map((q) => [`Tentacles${q}`, smooth(0.015, ...pick(new RegExp(`^t(${[0, 1, 2, 3, 4, 5].map((i) => q * 6 + i).join('|')})\\.`)))])),
  Bell: pick(/^bell$/)[0],
}
const doc = JSON.parse(
  JSON.stringify({
    title: 'Jellyfish',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'jellyfish',
    description:
      'A boneless hydrostat: a mesoglea bell that keeps its volume, a ring muscle that contracts in pulses, the cavity under the bell that ejects a jet, tentacles and oral arms in the water. Reference: the compass jellyfish (Chrysaora hysoscella), 8 times life size. Every primitive is placed by the soft body of the physics section (src/worlds/jellyfish.js). Metres, +Y up, water surface at y = 0.',
    camera: { distance: 9, theta: 0.6, phi: 1.25, target: [0, -1.2, 0] },
    params: {
      bell: color([0.93, 0.86, 0.78], 'Bell'),
      arms: color([0.9, 0.72, 0.66], 'Oral arms'),
      tentacles: color([0.86, 0.66, 0.55], 'Tentacles'),
      glow: scalar(1, 0, 2, 'Glow at night (bioluminescence)'),
    },
    channels,
    physics: {
      notes:
        'soft: the whole body (lucid/core/physics/soft-model.js). bodies[0] is a generator for a medusa bell: radius, height and mesoglea thickness (m); resolution for the GPU tier, cpu for the CPU tier; ring muscle fmax (N per segment at 16 segments) pulsed at hz with duty; steer: how much the leash (m) biases the muscle segments; tentacles and oral arms (count, length m, mass kg, drag area m^2). tissues: density kg/m^3, compliance m/N, hz and zeta (damping rate 2 zeta 2 pi hz per second), cd (drag coefficient). medium: gravity, water density, the ceiling (surface). skin: which points place each primitive (bell: apex a and margin points b, c, d a quarter turn apart; sweep a, b, c; membrane a, b, c) and its thickness (m). channels: suffixes _a, _b, _c, _d the points of a primitive (m); softReach grows the bounds on the GPU path.',
      soft: physics,
      channels: { suffixes: { _a: 'corner or end A (m)', _b: 'corner or end B (m)', _c: 'corner C (m)', _d: 'point D (m)', softReach: 'bounds growth factor for GPU-moved parts' } },
    },
    defs,
    root: union(...Object.keys(defs).map((id) => ref(id))),
  }),
)
const program = compileField(doc)
const text = sceneToSexpr(doc)
assert.deepEqual(sexprToScene(text), doc)
const dir = new URL('../../public/wildlife/', import.meta.url)
writeFileSync(new URL('jellyfish.json', dir), JSON.stringify(doc, null, 2) + '\n')
writeFileSync(new URL('jellyfish.sexpr', dir), text + '\n')
console.log('Jellyfish', program.count, 'primitives', program.groups.length, 'regions')
