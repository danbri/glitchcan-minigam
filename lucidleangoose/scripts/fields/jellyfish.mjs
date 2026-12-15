// The jellyfish (src/worlds/jellyfish.js): a field whose every primitive is placed by its soft body. The bell
// is 24 membranes in one smooth region, the tentacles two regions of 16 tapers, the oral arms one region.
// The scene carries the body as its physics section (physics.soft), so the S-expression alone describes it.
//   node scripts/fields/jellyfish.mjs
// Writes public/wildlife/jellyfish.json and jellyfish.sexpr. Docs: docs/gpu-soft-physics-20261215.md.
import { v, union, smooth, mat, color, scalar, ref } from './kit.mjs'
import { jellyfishPhysics, jellyChannels } from '../../src/worlds/jellyfish.js'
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
// On the GPU path the channels keep the rest pose; the bell can drift within its leash (6 m) and the
// tentacles trail 3 m, so each primitive's bounds grow by 10 m there.
const REACH = 10
const reach = { expr: 'mul', args: [REACH, v('softReach')] }
const bellPaint = mat('gem', v('bell'), v('glow'))
const armPaint = mat('flesh', v('arms'))
const tentPaint = mat('gem', v('tentacles'))
const prim = (e) =>
  e.kind === 'membrane'
    ? { type: 'membrane', id: e.shape, params: { a: v(e.shape + '_a'), b: v(e.shape + '_b'), c: v(e.shape + '_c'), thickness: e.r[0], reach }, material: bellPaint }
    : {
        type: 'taper',
        id: e.shape,
        params: { start: v(e.shape + '_a'), end: v(e.shape + '_b'), r1: e.r[0], r2: e.r[1], reach },
        material: e.shape.startsWith('a') ? armPaint : tentPaint,
      }
const skin = physics.skin
const pick = (re) => skin.filter((e) => re.test(e.shape)).map(prim)
const defs = {
  Bell: smooth(0.16, ...pick(/^bell/)),
  TentaclesA: smooth(0.04, ...pick(/^t[0-3]\./)),
  TentaclesB: smooth(0.04, ...pick(/^t[4-7]\./)),
  Arms: smooth(0.1, ...pick(/^a\d/)),
}
const doc = JSON.parse(
  JSON.stringify({
    title: 'Jellyfish',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'jellyfish',
    description:
      'A boneless hydrostat: a mesoglea bell that keeps its volume, a ring muscle that contracts in pulses, the cavity under the bell that ejects a jet, tentacles and oral arms in the water. Every primitive is placed by the soft body of the physics section (src/worlds/jellyfish.js). Metres, +Y up, water surface at y = 0.',
    camera: { distance: 9, theta: 0.6, phi: 1.25, target: [0, -1.2, 0] },
    params: {
      bell: color([0.42, 0.36, 0.55], 'Bell'),
      arms: color([0.55, 0.22, 0.2], 'Oral arms'),
      tentacles: color([0.5, 0.42, 0.36], 'Tentacles'),
      glow: scalar(0.08, 0, 1, 'Glow of the bell'),
    },
    channels,
    physics: {
      notes:
        'soft: the whole body (lucid/core/physics/soft-model.js). bodies[0] is a generator for a medusa bell: radius, height and mesoglea thickness (m); resolution for the GPU tier, cpu for the CPU tier; ring muscle fmax (N per segment at 16 segments) pulsed at hz with duty; steer: how much the leash (m) biases the muscle segments; tentacles and oral arms (count, length m, mass kg, drag area m^2). tissues: density kg/m^3, compliance m/N, hz and zeta (damping rate 2 zeta 2 pi hz per second), cd (drag coefficient). medium: gravity, water density, the ceiling (surface). skin: which points place each primitive (membrane a, b, c; taper a, b) and its thickness or radii (m). channels: suffixes _a, _b, _c the corners or ends of a primitive (m); softReach grows the bounds on the GPU path.',
      soft: physics,
      channels: { suffixes: { _a: 'corner or end A (m)', _b: 'corner or end B (m)', _c: 'corner C (m)', softReach: 'bounds growth factor for GPU-moved parts' } },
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
