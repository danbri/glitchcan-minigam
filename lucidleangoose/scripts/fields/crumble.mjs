// Crumble (concept C, 2026-12-15): a knuckle-walking ape giant built in layers.
// Every primitive of this field is placed by the muscle-driven anatomy
// (src/engine/characters/anatomy.js, body in src/worlds/crumble-c-body.js):
// muscle bellies on tendons, fat on soft links, bone landmarks in their frames.
// The skin is the smooth union of each region; the hair is the 'hair' finish
// (field-shader.js). Two levels of detail: crumble.json (near) and
// crumble-far.json (far: fewer primitives, no muscle detail).
//   node scripts/fields/crumble.mjs
// Docs: docs/crumble-c-anatomy-20261215.md.
import { v, union, smooth, mat, color, scalar, ref } from './kit.mjs'
import {
  createCrumbleC,
  crumbleBody,
  allShapes,
  crumbleChannels,
  trunkShapes,
  headShapes,
  faceShapes,
  limbShapes,
} from '../../src/worlds/crumble-c-body.js'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr, sexprToScene } from '../../src/engine/lucid-sexpr.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const sim = createCrumbleC({ settle: 3 })
const rest = crumbleChannels(sim)
rest.softReach = 0
const fats = Object.fromEntries(sim.body.fat.map((f) => [f.name, f]))
// Reach of each soft part (a belly from its guide, a fat pad from its home), 1.3 x the largest seen in 30 s
// of walking, stopping and rearing, plus 0.1 m. The GPU path moves these primitives without telling the CPU,
// so their bounds grow by reach x softReach (soft-runner.js sets softReach 1 on the GPU path, 0 on the CPU).
const reach = {}
{
  const probe = createCrumbleC({ settle: 2 })
  const p = [0, 0, 0]
  const far = (id, a, b) => (reach[id] = Math.max(reach[id] ?? 0, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])))
  for (let f = 0; f < 60 * 30; f++) {
    const t = (f / 60) % 10
    probe.step(1 / 60, { speed: t > 7 ? 0 : 3.8, alert: t > 7 && t < 8.2 ? 1 : 0 })
    for (const m of probe.muscles) if (m.shape) far(m.name, probe.belly(m, p), m.guide)
    for (const f of probe.fat) far(f.name, f.p, f.home)
  }
  for (const k in reach) reach[k] = +(1.3 * reach[k] + 0.1).toFixed(2)
}

// Hair colours (linear): a dark coat, a silver saddle that glows along the
// hair's pattern, a reddish crown, dark bare skin on the face, hands and feet.
const hair = (c, emit) => mat('hair', c, emit)
const coat = hair(v('coat')),
  limbCoat = hair(v('limbCoat')),
  silver = hair(v('silver')),
  crown = hair(v('crown')),
  glowing = hair(v('silver'), v('glow')),
  skin = mat('belly', v('skin')),
  eye = mat('gem', [0.05, 0.026, 0.012])
const paintOf = {
  hump: coat,
  saddle: glowing,
  ribs: coat,
  loin: coat,
  crest: crown,
  skull: crown,
  brow: skin,
  muzzle: skin,
  jaw: coat,
  nose: skin,
  eyeL: eye,
  eyeR: eye,
}
function paint(id) {
  if (paintOf[id]) return paintOf[id]
  if (/^(kn\d|hand|foot|toe)/.test(id)) return id.startsWith('hand') || id.startsWith('foot') ? limbCoat : skin
  if (/^(ear)/.test(id)) return skin
  if (/^(bic|tri|ffl|fex|arm|fore|elbow|vas|ham|hfl|calf|tib|thigh|shin)/.test(id)) return limbCoat
  return coat
}
// One primitive per shape, its pose from the channels.
function prim(s, far = false) {
  const id = s.id
  const material = paint(id)
  if (s.kind === 'bone') {
    const r = far ? s.farR ?? s.r.map((x) => x * 1.35) : s.r
    return { type: 'taper', params: { start: v(id + '_a'), end: v(id + '_b'), r1: r[0], r2: r[1] }, material }
  }
  const radii =
    s.kind === 'muscle' ? v(id + '_r') : s.kind === 'fat' ? fats[id].radii : s.radii
  const soft = s.kind === 'muscle' || s.kind === 'fat'
  return {
    type: 'ellipsoid',
    ...(soft ? { id } : {}),
    params: soft ? { radii, reach: { expr: 'mul', args: [reach[id], v('softReach')] } } : { radii },
    material,
    transform: { translate: v(id + '_c'), rotate: v(id + '_q') },
  }
}
// in the order of ids: an ellipsoid first, so the hair pattern follows its bone
const pick = (list, ids) => ids.map((id) => list.find((s) => s.id === id))
const sides = ['L', 'R']
// Each region is a named definition, so the layer panel can show or solo it.
function regions(far) {
  const trunk = far ? pick(trunkShapes, ['ribs', 'loin', 'hump', 'belly', 'saddle']) : trunkShapes
  const head = far ? pick(headShapes, ['skull', 'brow', 'muzzle', 'jaw']) : headShapes
  const defs = {
    Trunk: smooth(2.4, ...trunk.map((s) => prim(s, far))),
    Head: smooth(0.6, ...head.map((s) => prim(s, far))),
  }
  if (!far) defs.Face = union(...faceShapes.map((s) => prim(s, far)))
  for (const s of sides) {
    const fore = limbShapes('fore' + s, s, true),
      hind = limbShapes('hind' + s, s, false)
    defs['Arm' + s] = smooth(1.1, ...(far ? pick(fore, ['hand' + s, 'delt' + s, 'arm' + s, 'fore' + s]) : fore).map((x) => prim(x, far)))
    defs['Leg' + s] = smooth(1.1, ...(far ? pick(hind, ['foot' + s, 'glu' + s, 'thigh' + s, 'shin' + s]) : hind).map((x) => prim(x, far)))
  }
  return { defs, root: union(...Object.keys(defs).map((id) => ref(id))) }
}
const round = (x) => (Array.isArray(x) ? x.map(round) : typeof x === 'number' ? +x.toFixed(4) : x)
const channels = Object.fromEntries(Object.entries(rest).map(([k, x]) => [k, round(x)]))
function document(far) {
  return JSON.parse(
    JSON.stringify({
      title: far ? 'Crumble (far)' : 'Crumble',
      version: '2.0',
      fieldVersion: 1,
      meridianWorld: 'crumble',
      description:
        'A knuckle-walking ape giant built in layers: muscle bellies on tendons and fat on soft links, all placed every frame by a muscle-driven simulation (src/worlds/crumble-c-body.js); the skin is the smooth union, the hair a shader. Metres, +Z forward.',
      camera: { distance: 46, theta: 0.5, phi: 1.45, target: [0, 9.5, 1] },
      params: {
        coat: color([0.045, 0.04, 0.037], 'Coat'),
        limbCoat: color([0.035, 0.031, 0.029], 'Limb coat'),
        silver: color([0.3, 0.29, 0.27], 'Silver saddle'),
        crown: color([0.075, 0.042, 0.028], 'Crown'),
        skin: color([0.022, 0.02, 0.021], 'Bare skin'),
        glowLevel: scalar(1, 0, 2.5, 'Glow of the saddle'),
      },
      channels,
      // The body as a model: everything that moves the field. A reader of this section alone sees the bones
      // and their joints, the muscles, tendons and fat with their materials, and which channel each drives.
      physics: {
        notes:
          'anatomy: limb chains in reduced coordinates (each segment a hinge joint in the sagittal plane, soft limits lo/hi with stiffness limits.k and damping limits.c per unit inertia), a trunk held up by ground contacts, a head with pitch and yaw; muscles are Hill-type (fmax N, optimal fibre m, tendon slack m, vmax optimal lengths/s, moment arm r m about their joint, sign +1 when shortening raises the joint angle), origin and insertion on bones, driven by a CPG through an equilibrium-point reflex (tone, reflex, reflexRate); time constants activation/deactivation s. soft: the soft tissue on the bones (lucid/core/physics/soft-model.js): tissues with density kg/m^3, hz and zeta (spring frequency and damping ratio; damping rate 2 zeta 2 pi hz per second is the viscosity), tendons with compliance m/N; kinematic points (pose) placed from the bones each frame, dynamic points solved on the GPU or CPU. channels: which simulated part places each primitive (kinds muscle, fat, trunk, head, bone, end) and the channel suffixes.',
        anatomy: JSON.parse(JSON.stringify(crumbleBody, (k, x) => (typeof x === 'number' ? +x.toPrecision(6) : x))),
        soft: sim.layer,
        channels: {
          suffixes: { _c: 'centre (m)', _q: 'rotation, Euler YXZ (degrees)', _r: 'radii (m)', _a: 'bone end A (m)', _b: 'bone end B (m)', _act: 'muscle activation 0..1', softReach: 'bounds growth factor for GPU-moved parts' },
          shapes: allShapes(),
        },
      },
      ...regions(far),
    }),
  )
}
const near = document(false),
  far = document(true)
// the glow channel is scaled by the glowLevel param in the material
for (const d of [near, far]) {
  const walk = (n) => {
    if (n.material?.emit?.var === 'glow') n.material.emit = { expr: 'mul', args: [v('glow'), v('glowLevel')] }
    for (const c of n.children ?? []) walk(c)
  }
  for (const def of Object.values(d.defs)) walk(def)
}
const programs = [near, far].map((d) => compileField(d))
const text = sceneToSexpr(near)
assert.deepEqual(sexprToScene(text), near)
const dir = new URL('../../public/wildlife/', import.meta.url)
mkdirSync(dir, { recursive: true })
writeFileSync(new URL('crumble.sexpr', dir), text + '\n')
writeFileSync(new URL('crumble.json', dir), JSON.stringify(near, null, 2) + '\n')
writeFileSync(new URL('crumble-far.json', dir), JSON.stringify(far, null, 2) + '\n')
console.log(
  'Crumble near',
  programs[0].count,
  'primitives',
  programs[0].groups.length,
  'regions; far',
  programs[1].count,
  'primitives',
  programs[1].groups.length,
  'regions',
)
