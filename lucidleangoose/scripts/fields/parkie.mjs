// The parking bot: a rusty, cranky robot that runs the cab rank by One Canada
// Square in #moglob (docs/parkie-20261215.md). Lucid field scenes
// (fieldVersion 1, the format the Node editor edits), shaded as hard surfaces in
// env 5 with the 'rust' finish (field-shader.js hardSurface).
//   node scripts/fields/parkie.mjs            write public/characters/parkie.json and .sexpr
//   node scripts/fields/parkie.mjs --concepts also write the three concept block-outs to
//                                              docs/parkie/concepts/{a,b,c}.json
// Units: metres, +Z forward, +Y up, the ground at y = 0. The chosen design (A) is
// posed every frame from the channels of src/worlds/parkie-pose.js: joint
// positions and part turns; the parts are defs, so the world can leave the small
// ones out when the bot is small on screen.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { color, op, ref, scalar, union, v, xf } from './kit.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr, sexprToScene } from '../../src/engine/lucid-sexpr.js'
import { parkiePose, CASTER_R } from '../../src/worlds/parkie-pose.js'

const r4 = (x) => (typeof x === 'number' ? +x.toFixed(4) : x)
const mul = (...a) => op('mul', ...a.map(r4))
const add = (...a) => op('add', ...a.map(r4))
const sub = (a, b) => op('sub', r4(a), r4(b))

const shape = (type, params, material, translate, rotate, comment) => ({
  type,
  params,
  material,
  ...(translate || rotate ? { transform: { ...(translate ? { translate } : {}), ...(rotate ? { rotate } : {}) } } : {}),
  ...(comment ? { comment } : {}),
})
const box = (size, round, material, translate, rotate, comment) =>
  shape('box', { size, ...(round ? { round } : {}) }, material, translate, rotate, comment)
const egg = (radii, material, translate, rotate, comment) => shape('ellipsoid', { radii }, material, translate, rotate, comment)
const bone = (start, end, r1, r2, material, comment) => shape('taper', { start, end, r1, r2 }, material, null, null, comment)
const ring = (major, minor, material, translate, rotate, comment) => shape('torus', { major, minor }, material, translate, rotate, comment)
const blend = (k, ...children) => ({ type: 'smoothUnion', k, children })
const carve = (k, ...children) => ({ type: 'smoothSubtract', k, children })

// Materials. 'rust' rusts from the ground up in the shader; the base colour is the paint under it.
const body = { finish: 'rust', color: v('paint') }
const darkBody = { finish: 'rust', color: v('trim') }
const iron = { finish: 'rust', color: [0.3, 0.29, 0.27] }
const rubber = { finish: 'rubber', color: [0.03, 0.03, 0.032] }
const glass = { finish: 'glass', color: [0.02, 0.03, 0.03] }
const paper = { finish: 'paint', color: [0.86, 0.84, 0.74] }
const red = { finish: 'rust', color: v('signal') }
const white = { finish: 'paint', color: [0.8, 0.8, 0.76] }
const lamp = (c, emit) => ({ finish: 'lamp', color: c, emit })

// The Parkie livery (the same on every unit): civic teal, a cream band, a red signal colour, amber lamps.
const cream = { finish: 'paint', color: v('livery') }
const commonParams = () => ({
  paint: color([0.16, 0.36, 0.35], 'Paint under the rust (Parkie civic teal)'),
  livery: color([0.82, 0.78, 0.62], 'The livery band and badge (cream)'),
  trim: color([0.09, 0.15, 0.15], 'Darker panels'),
  signal: color([0.62, 0.07, 0.04], 'The paddle and the boom (signal red)'),
  amber: color([1, 0.5, 0.06], 'Beacon and eye light'),
})

// ---------------------------------------------------------------- A: the ticket machine on one bad leg

/** Parts of design A in draw order; NEAR_ONLY ones are left out when the bot is small on screen. */
export const PARTS = ['Cabinet', 'Face', 'Beacon', 'Leg', 'Strut', 'PaddleArm', 'ClawArm', 'Details']
export const NEAR_ONLY = Object.freeze(['Details'])

function defsA() {
  const eyeH = mul(0.017, v('eyeOpen'))
  return {
    // The cabinet in the pelvis frame: a rounded box with a rain hood, dented, a dark kick band.
    Cabinet: union(
      carve(
        0.025,
        box([0.36, 0.5, 0.26], 0.06, body, [0, 0.6, 0], null, 'cabinet'),
        xf(egg([0.07, 0.11, 0.13], body, null, null, 'dent, side'), [0.39, 0.42, 0.04], null, op('max', v('dents'), 0.001)),
        xf(egg([0.1, 0.07, 0.05], body, null, null, 'dent, front'), [-0.16, 0.3, 0.285], null, op('max', v('dents'), 0.001)),
        xf(egg([0.08, 0.06, 0.05], body, null, null, 'dent, back'), [0.12, 1.0, -0.285], null, op('max', v('dents'), 0.001)),
      ),
      box([0.365, 0.04, 0.265], 0.02, cream, [0, 0.36, 0], null, 'livery band'),
      box([0.41, 0.04, 0.32], 0.025, darkBody, [0, 1.14, 0.03], [-5, 0, 0], 'rain hood'),
      box([0.3, 0.09, 0.22], 0.04, darkBody, [0, 0, 0], null, 'hip block'),
      box([0.37, 0.035, 0.27], 0.02, rubber, [0, 0.14, 0], null, 'kick band'),
    ),
    // The face: a dark display under the hood with two amber eye bars that frown (scowl, degrees), a ticket slot.
    Face: union(
      box([0.25, 0.1, 0.025], 0.02, glass, [0, 0.9, 0.255], null, 'display'),
      box([0.06, eyeH, 0.01], 0.006, lamp(v('amber'), mul(1.6, add(0.35, mul(0.65, v('flicker'))))), [0.1, 0.9, 0.28], [0, 0, v('scowl')], 'eye bar'),
      box([0.06, eyeH, 0.01], 0.006, lamp(v('amber'), mul(1.6, add(0.35, mul(0.65, v('flicker'))))), [-0.1, 0.9, 0.28], [0, 0, mul(-1, v('scowl'))], 'eye bar'),
      box([0.1, 0.013, 0.02], 0.008, rubber, [0, 0.62, 0.262], null, 'ticket slot'),
      box([0.042, mul(v('ticket'), 0.5), 0.003], 0, paper, [0, sub(0.62, mul(v('ticket'), 0.5)), 0.284], null, 'ticket'),
    ),
    // The beacon on the hood: an amber dome that flickers (flicker 0..1) on a short iron collar.
    Beacon: union(
      box([0.065, 0.025, 0.065], 0.015, iron, [0, 1.2, -0.02], null, 'collar'),
      egg([0.07, 0.075, 0.07], lamp(v('amber'), mul(2.4, v('flicker'))), [0, 1.27, -0.02], null, 'dome'),
    ),
    // Small parts near the eye only: the maker's badge (a ring and a bar: Parkie's own mark), the unit
    // plate (two seven-segment digits, params u1a..u2g), a coin panel, rivets, a hinge.
    Details: union(
      ring(0.035, 0.008, cream, [0, 1.14, 0.35], [90, 0, 0], 'badge ring'),
      box([0.008, 0.03, 0.006], 0.003, cream, [-0.012, 1.14, 0.352], null, 'badge bar'),
      box([0.075, 0.045, 0.006], 0.008, cream, [0.24, 0.5, 0.262], null, 'unit plate'),
      ...plateDigits([0.24, 0.5, 0.268]),
      box([0.06, 0.08, 0.008], 0.01, iron, [0.24, 0.74, 0.262], null, 'coin panel'),
      box([0.012, 0.3, 0.012], 0.006, iron, [-0.36, 0.62, 0.2], null, 'hinge'),
      ...[-0.25, 0.25].map((x) => egg([0.018, 0.018, 0.01], iron, [x, 1.05, 0.262], null, 'rivet')),
    ),
  }
}

// Seven segments of a digit: [x, y, horizontal]. On when the unit's param is 1 (a scale of 1 mm hides it).
const SEGMENTS = { a: [0, 1, 1], b: [0.5, 0.5, 0], c: [0.5, -0.5, 0], d: [0, -1, 1], e: [-0.5, -0.5, 0], f: [-0.5, 0.5, 0], g: [0, 0, 1] }
const DIGITS = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
function plateDigits([x, y, z]) {
  const out = []
  for (const [k, dx] of [[1, -0.022], [2, 0.022]])
    for (const [seg, [sx, sy, flat]] of Object.entries(SEGMENTS))
      out.push(xf(box(flat ? [0.009, 0.0025, 0.003] : [0.0025, 0.009, 0.003], 0, rubber, null, null, 'digit'), [x + dx + sx * 0.022, y + sy * 0.02, z], null, op('max', v('u' + k + seg), 0.001)))
  return out
}
/** The unit-number params (u1a..u2g, 0 or 1) for a number 0 to 99. */
export function unitParams(n) {
  const out = {}
  const s = String(Math.max(0, Math.min(99, n | 0))).padStart(2, '0')
  for (const k of [1, 2]) for (const seg of 'abcdefg') out['u' + k + seg] = scalar(DIGITS[+s[k - 1]].includes(seg) ? 1 : 0, 0, 1, 'Unit number, digit ' + k + ' segment ' + seg)
  return out
}

/** The posed, world-frame parts of A: legs and arms between joint channels. */
function limbsA() {
  return {
    Leg: union(
      bone(v('hip'), v('knee'), 0.07, 0.06, iron, 'thigh'),
      bone(v('knee'), v('ankle'), 0.06, 0.05, iron, 'shank'),
      shape('sphere', { r: 0.07 }, darkBody, v('knee'), null, 'knee'),
      box([0.1, 0.045, 0.17], 0.035, rubber, add(v('ankle'), [0, -0.03, 0.05]), null, 'boot'),
    ),
    Strut: union(
      bone(v('strutTop'), v('strutKnee'), 0.05, 0.04, iron, 'strut'),
      bone(v('strutKnee'), add(v('caster'), [0, 0.11, 0]), 0.04, 0.03, iron, 'strut, bent'),
      shape('sphere', { r: 0.05 }, darkBody, v('strutKnee'), null, 'strut joint'),
      xf(
        union(
          ring(CASTER_R - 0.03, 0.03, rubber, null, [0, 0, 90], 'caster tyre'),
          egg([0.035, 0.04, 0.04], iron, null, null, 'caster hub'),
          box([0.045, 0.012, 0.03], 0.006, iron, [0, 0.1, 0], null, 'fork bridge'),
          box([0.008, 0.05, 0.022], 0.004, iron, [0.04, 0.055, 0], null, 'fork'),
          box([0.008, 0.05, 0.022], 0.004, iron, [-0.04, 0.055, 0], null, 'fork'),
        ),
        v('caster'),
        [0, v('casterYaw'), 0],
      ),
    ),
    PaddleArm: union(
      bone(v('paddleShoulder'), v('paddleElbow'), 0.05, 0.045, iron, 'upper arm'),
      bone(v('paddleElbow'), v('paddleWrist'), 0.045, 0.04, iron, 'forearm'),
      shape('sphere', { r: 0.065 }, darkBody, v('paddleShoulder'), null, 'shoulder'),
      xf(
        union(
          bone([0, 0, 0], [0, 0.16, 0], 0.018, 0.018, iron, 'stick'),
          xf(
            union(
              egg([0.13, 0.13, 0.016], red, [0, 0.29, 0], null, 'paddle'),
              ring(0.105, 0.009, white, [0, 0.29, 0.012], [90, 0, 0], 'paddle ring'),
            ),
            null,
            null,
            op('max', op('sub', 1, v('tool')), 0.001),
          ),
          // tool 1: a lit baton (queue control at a dock or a market)
          xf(bone([0, 0.14, 0], [0, 0.5, 0], 0.03, 0.022, lamp(v('amber'), 1.8), 'baton'), null, null, op('max', v('tool'), 0.001)),
        ),
        v('paddleWrist'),
        v('paddleTurn'),
      ),
    ),
    ClawArm: union(
      bone(v('clawShoulder'), v('clawElbow'), 0.05, 0.045, iron, 'upper arm'),
      bone(v('clawElbow'), v('clawWrist'), 0.045, 0.04, iron, 'forearm'),
      shape('sphere', { r: 0.065 }, darkBody, v('clawShoulder'), null, 'shoulder'),
      xf(
        union(
          // a three-jaw grab (as on a crane), its jaws curled in: no two-finger sign from any side
          box([0.05, 0.035, 0.05], 0.018, darkBody, [0, 0.02, 0], null, 'palm'),
          ...[0, 120, 240].map((a) => {
            const r = (a * Math.PI) / 180
            const [x, z] = [0.035 * Math.sin(r), 0.035 * Math.cos(r)]
            return union(
              bone([x, 0.04, z], [x * 1.5, 0.09, z * 1.5], 0.012, 0.011, iron, 'jaw'),
              bone([x * 1.5, 0.09, z * 1.5], [x * 0.5, 0.125, z * 0.5], 0.011, 0.008, iron, 'jaw tip'),
            )
          }),
        ),
        v('clawWrist'),
        v('clawTurn'),
      ),
    ),
  }
}

export function parkieDocument() {
  const pose = parkiePose({ time: 1.2 })
  const defs = { ...defsA(), ...limbsA() }
  const inBody = (id) => xf(ref(id), v('pelvis'), v('bodyTurn'))
  const place = (id) => (['Cabinet', 'Face', 'Beacon', 'Details'].includes(id) ? inBody(id) : ref(id))
  return {
    title: 'Parkie',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'parkie',
    description:
      'Parkie: one unit of a fictional line of ageing metal robots that the city runs for civic jobs; this unit marshals the cab rank at Canary Wharf. A squat ticket-machine cabinet in the Parkie livery (civic teal, a cream band, its own ring-and-bar badge, a unit plate) on one good leg and one bent strut with a squeaky caster, a stop paddle and a claw, a dark display with two amber eye bars that frown, a beacon that flickers. No real brand or logo. Metres, +Z forward. The channels are the pose (src/worlds/parkie-pose.js).',
    camera: { distance: 4.2, theta: 0.6, phi: 1.35, target: [0, 1.05, 0] },
    params: {
      ...commonParams(),
      wear: scalar(0, -0.5, 0.6, 'Wear: more or less rust than the shader gradient (the world passes it per unit)'),
      dents: scalar(1, 0, 1.6, 'Size of the dents'),
      tool: scalar(0, 0, 1, 'Tool head: 0 the stop paddle (cab rank), 1 a lit baton (queues)'),
      ...unitParams(17),
    },
    channels: pose,
    defs,
    root: union(...PARTS.map(place)),
  }
}

// ---------------------------------------------------------------- B: the barrier-arm bot (concept only)

function conceptB() {
  const boom = 50 // degrees up
  return {
    title: 'Parkie concept B',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'parkie-b',
    description: 'Concept B: a tall barrier post on a wobbly three-caster base, a striped boom for an arm, a small lamp head.',
    params: commonParams(),
    root: union(
      box([0.32, 0.1, 0.3], 0.05, darkBody, [0, 0.2, 0], null, 'base'),
      ...[[0.24, 0.17], [-0.24, 0.17], [0, -0.24]].map(([x, z]) => ring(0.045, 0.022, rubber, [x, 0.068, z], [0, 0, 90], 'caster')),
      box([0.13, 0.85, 0.13], 0.04, body, [0, 1.15, 0], null, 'post'),
      box([0.135, 0.04, 0.135], 0.02, cream, [0, 1.85, 0], null, 'livery band'),
      carve(0.02, box([0.2, 0.15, 0.17], 0.04, body, [0, 2.12, 0.02], null, 'head'), egg([0.05, 0.05, 0.05], body, [0.18, 2.2, 0.12])),
      box([0.24, 0.02, 0.21], 0.01, darkBody, [0, 2.29, 0.05], [-6, 0, 0], 'cap'),
      egg([0.07, 0.07, 0.03], lamp([1, 0.5, 0.06], 2), [0, 2.12, 0.19], null, 'eye lamp'),
      shape('sphere', { r: 0.1 }, iron, [0.18, 1.55, 0], null, 'hub'),
      xf(
        union(
          box([0.8, 0.035, 0.035], 0.015, white, [0.8, 0, 0], null, 'boom'),
          ...[0.3, 0.8, 1.3].map((x) => box([0.12, 0.04, 0.04], 0.012, red, [x, 0, 0], null, 'band')),
        ),
        [0.22, 1.55, 0],
        [0, 0, boom],
      ),
      bone([-0.13, 1.6, 0], [-0.3, 1.25, 0.12], 0.035, 0.03, iron, 'small arm'),
      box([0.04, 0.05, 0.04], 0.012, darkBody, [-0.32, 1.2, 0.14], null, 'grip'),
    ),
  }
}

// ---------------------------------------------------------------- C: the tracked tow-bot (concept only)

function conceptC() {
  return {
    title: 'Parkie concept C',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'parkie-c',
    description: 'Concept C: a low tracked tow-bot, a hunched body, a wide single visor, a crane jib with a hook over its back.',
    params: commonParams(),
    root: union(
      ...[0.34, -0.34].map((x) =>
        union(
          box([0.11, 0.17, 0.5], 0.15, rubber, [x, 0.18, 0], null, 'track'),
          ring(0.08, 0.03, iron, [x * 1.06, 0.18, 0.32], [0, 0, 90], 'sprocket'),
          ring(0.08, 0.03, iron, [x * 1.06, 0.18, -0.32], [0, 0, 90], 'sprocket'),
        ),
      ),
      box([0.26, 0.1, 0.42], 0.04, darkBody, [0, 0.38, 0], null, 'chassis'),
      box([0.335, 0.035, 0.285], 0.02, cream, [0, 0.62, 0.0], [14, 0, 0], 'livery band'),
      carve(
        0.03,
        box([0.33, 0.3, 0.28], 0.07, body, [0, 0.8, 0.05], [14, 0, 0], 'body'),
        egg([0.08, 0.09, 0.1], body, [0.34, 0.75, 0.1], null, 'dent'),
      ),
      box([0.3, 0.09, 0.17], 0.04, darkBody, [0, 1.17, 0.24], [10, 0, 0], 'cab'),
      box([0.24, 0.028, 0.01], 0.01, lamp([1, 0.5, 0.06], 2), [0, 1.18, 0.41], [10, 0, 0], 'visor'),
      bone([0, 1.05, -0.2], [0, 1.75, -0.32], 0.06, 0.045, iron, 'jib'),
      bone([0, 1.75, -0.32], [0, 1.82, 0.25], 0.045, 0.035, iron, 'jib arm'),
      bone([0, 1.8, 0.25], [0, 1.5, 0.3], 0.006, 0.006, iron, 'cable'),
      ring(0.05, 0.014, red, [0, 1.45, 0.3], [90, 0, 0], 'hook'),
      ...[1, -1].map((s) => union(bone([s * 0.34, 0.92, 0.12], [s * 0.42, 0.62, 0.32], 0.04, 0.035, iron, 'arm'), box([0.04, 0.05, 0.05], 0.015, darkBody, [s * 0.43, 0.58, 0.36], null, 'clamp'))),
    ),
  }
}

/** Concept A as a block-out: the full document at a rest pose (no small parts). */
function conceptA() {
  const doc = parkieDocument()
  doc.title = 'Parkie concept A'
  doc.meridianWorld = 'parkie-a'
  doc.root = union(...PARTS.filter((p) => !NEAR_ONLY.includes(p)).map((id) => (['Cabinet', 'Face', 'Beacon'].includes(id) ? xf(ref(id), v('pelvis'), v('bodyTurn')) : ref(id))))
  return doc
}

export const concepts = { a: conceptA, b: conceptB, c: conceptC }

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = new URL('../../public/characters/', import.meta.url)
  mkdirSync(dir, { recursive: true })
  const doc = parkieDocument()
  const program = compileField(doc)
  const text = sceneToSexpr(doc)
  assert.deepEqual(sexprToScene(text), doc)
  writeFileSync(new URL('parkie.sexpr', dir), text + '\n')
  writeFileSync(new URL('parkie.json', dir), JSON.stringify(doc, null, 2) + '\n')
  console.log(doc.title, program.count, 'primitives', program.groups.length, 'regions')
  if (process.argv.includes('--concepts')) {
    const cdir = new URL('../../docs/parkie/concepts/', import.meta.url)
    mkdirSync(cdir, { recursive: true })
    for (const [k, make] of Object.entries(concepts)) {
      const c = make()
      const p = compileField(c)
      writeFileSync(new URL(k + '.json', cdir), JSON.stringify(c, null, 2) + '\n')
      console.log(c.title, p.count, 'primitives', p.groups.length, 'regions')
    }
  }
}
