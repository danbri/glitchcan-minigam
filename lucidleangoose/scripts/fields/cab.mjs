// The yellow cab and the Titan robotaxi as one Lucid field scene (fieldVersion 1,
// the format the Node editor edits). Writes public/vehicles/cab.json, cab.sexpr,
// robotaxi.json and robotaxi.sexpr. The robotaxi is the cab document with other
// parameter values and a few parts swapped (robotaxiDocument below).
//   node scripts/fields/cab.mjs
// Units: metres, +Z forward (the nose), +Y up, the ground at y = 0, the wheels on
// it. Parts are defs; the root lists them, so the engine can leave some out far
// away (src/engine/vehicle-sdf.js) and draw the wheels as their own instances.
// Design and costs: docs/vehicles-20261215.md, section 8.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { color, mirror, op, ref, scalar, union, v, xf } from './kit.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr, sexprToScene } from '../../src/engine/lucid-sexpr.js'

const r4 = (x) => (typeof x === 'number' ? +x.toFixed(4) : x)
const add = (...a) => op('add', ...a.map(r4))
const sub = (a, b) => op('sub', r4(a), r4(b))
const mul = (...a) => op('mul', ...a.map(r4))
const DEG = 180 / Math.PI
const vec = (x, y, z) => [r4(x), r4(y), r4(z)]

// Materials: hard-surface finishes (field-program.js surfaceFinishes), shaded in env 5.
const paint = { finish: 'paint', color: v('paint') }
const glass = { finish: 'glass', color: v('glassTint') }
const chrome = { finish: 'chrome', color: [0.62, 0.64, 0.68] }
const steel = { finish: 'chrome', color: [0.42, 0.44, 0.47] }
const rubber = { finish: 'rubber', color: [0.028, 0.028, 0.03] }
const trim = { finish: 'rubber', color: [0.05, 0.052, 0.058] }
const plate = { finish: 'plain', color: [0.72, 0.72, 0.68] }
const lamp = (c, emit) => ({ finish: 'lamp', color: c, emit })
const HEAD = [1, 0.93, 0.8],
  TAIL = [0.62, 0.012, 0.008],
  AMBER = [1, 0.32, 0.02],
  SIGN = [1, 0.86, 0.55]

const shape = (type, params, material, translate, rotate, comment) => ({
  type,
  params,
  material,
  ...(translate || rotate ? { transform: { ...(translate ? { translate } : {}), ...(rotate ? { rotate } : {}) } } : {}),
  ...(comment ? { comment } : {}),
})
const box = (size, round, material, translate, rotate, comment) =>
  shape('box', { size, ...(round ? { round } : {}) }, material, translate, rotate, comment)
const egg = (radii, material, translate, rotate) => shape('ellipsoid', { radii }, material, translate, rotate)
const bone = (start, end, r1, r2, material) => shape('taper', { start, end, r1, r2 }, material)
const blend = (k, ...children) => ({ type: 'smoothUnion', k, children })
const carve = (k, ...children) => ({ type: 'smoothSubtract', k, children })

// Lengths that follow the parameters.
const HL = mul(v('length'), 0.5) // half length: the nose at +HL, the tail at -HL
const HW = mul(v('wheelbase'), 0.5) // half wheelbase: the axles at +-HW
const LIFT = sub(v('rideHeight'), 0.2) // the body is drawn at a ride height of 0.2 m and lifted by this
const R = 0.345 // wheel radius
const TRACK = 0.8 // half track (wheel centre x)
const W = 0.94 // half width of the body
const BELT = 1.0 // the belt line (body frame)

// A box cutter whose bottom face is the plane through a point (y, z) with the outward normal
// (0, cos a, sin a): a turned about x. Angles as expressions (radians); used for the windscreen and rear window.
function planeCutX(y, z, a, comment) {
  const half = 0.5
  return box(
    [1.2, half, 1.1],
    0,
    glass,
    [0, add(y, mul(half, op('cos', a))), add(z, mul(half, op('sin', a)))],
    [mul(a, DEG), 0, 0],
    comment,
  )
}

// ---------------------------------------------------------------- the cab's parts

function cabDefs() {
  const roof = v('roofHeight')
  const rise = sub(roof, 0.98) // the glass height
  const midY = mul(add(roof, 0.98), 0.5)
  // windscreen from (z 0.95, y 0.98) to (z 0.12, roof); rear window from (z -1.62, y 0.98) to (z -1.05, roof)
  const screen = op('atan', rise, 0.83)
  const rear = op('atan', rise, 0.57)
  const side = 14 / DEG // tumblehome of the side glass
  return {
    // The lower body: a rounded box, the wheel arches and the hood and boot slopes cut out of it, all with a
    // rounded edge (k).
    Body: carve(
      0.05,
      box([W, 0.4, HL], 0.14, paint, [0, 0.6, 0], null, 'body'),
      shape('capsule', { h: 1.2, r: 0.44 }, paint, [0, sub(R, LIFT), HW], [0, 0, 90], 'front arch'),
      shape('capsule', { h: 1.2, r: 0.44 }, paint, [0, sub(R, LIFT), mul(HW, -1)], [0, 0, 90], 'rear arch'),
      box([1.2, 0.3, 1.0], 0, paint, [0, 1.194, sub(HL, 0.77)], [5.36, 0, 0], 'hood slope'),
      box([1.2, 0.3, 0.6], 0, paint, [0, 1.2175, add(mul(HL, -1), 0.43)], [-7.3, 0, 0], 'boot slope'),
    ),
    // The greenhouse: one rounded box of glass, cut by the windscreen, the rear window and the two sides.
    Greenhouse: carve(
      0.03,
      box([0.8, mul(rise, 0.5), 1.285], 0.06, glass, [0, midY, -0.335], null, 'glass'),
      planeCutX(midY, 0.535, screen, 'windscreen'),
      planeCutX(midY, -1.335, mul(rear, -1), 'rear window'),
      mirror(
        box([0.5, 0.9, 1.6], 0, glass, [0.74 + 0.5 * Math.cos(side), add(midY, 0.5 * Math.sin(side)), -0.335], [0, 0, side * DEG], 'side glass'),
      ),
    ),
    // Roof panel and A, B and C pillars, blended into one painted frame over the glass.
    Pillars: blend(
      0.035,
      box([0.7, 0.035, 0.6], 0.03, paint, [0, sub(roof, 0.03), -0.465], null, 'roof'),
      mirror(
        union(
          bone([0.8, 0.98, 0.95], [0.69, sub(roof, 0.03), 0.12], 0.045, 0.04, paint),
          bone([0.82, 0.98, -0.42], [0.69, sub(roof, 0.03), -0.45], 0.035, 0.035, paint),
          bone([0.78, 0.98, -1.62], [0.68, sub(roof, 0.03), -1.05], 0.09, 0.05, paint),
        ),
      ),
    ),
    // Nose: grille, bumper, plate; head lamps and indicators.
    Front: union(
      box([0.42, 0.075, 0.03], 0.02, trim, [0, 0.63, sub(HL, 0.005)], null, 'grille'),
      box([0.97, 0.075, 0.08], 0.05, trim, [0, 0.36, sub(HL, 0.02)], null, 'front bumper'),
      box([0.26, 0.065, 0.012], 0.01, plate, [0, 0.5, add(HL, 0.004)], null, 'plate'),
    ),
    Rear: union(
      box([0.97, 0.075, 0.08], 0.05, trim, [0, 0.38, add(mul(HL, -1), 0.02)], null, 'rear bumper'),
      box([0.26, 0.065, 0.012], 0.01, plate, [0, 0.62, sub(mul(HL, -1), 0.004)], null, 'plate'),
    ),
    Lamps: mirror(
      union(
        box([0.17, 0.06, 0.04], 0.025, lamp(HEAD, 1.6), [0.64, 0.71, sub(HL, 0.03)], null, 'head lamp'),
        box([0.06, 0.03, 0.035], 0.012, lamp(AMBER, 1.2), [0.85, 0.6, sub(HL, 0.06)], null, 'indicator'),
        box([0.17, 0.07, 0.04], 0.02, lamp(TAIL, 1.5), [0.7, 0.8, add(mul(HL, -1), 0.03)], null, 'tail lamp'),
      ),
    ),
    // Door mirrors: a painted shell on a dark arm.
    Mirrors: mirror(
      blend(
        0.02,
        egg([0.1, 0.065, 0.045], paint, [1.03, 1.07, 0.78]),
        bone([0.86, 1.02, 0.8], [0.99, 1.06, 0.79], 0.02, 0.02, trim),
      ),
    ),
    // Small parts near the eye only: rub strips, window sills, door handles.
    Details: mirror(
      union(
        box([0.012, 0.022, mul(HL, 0.62)], 0.01, trim, [0.945, 0.55, 0], null, 'rub strip'),
        box([0.012, 0.012, 1.25], 0.006, chrome, [0.835, 0.995, -0.33], null, 'sill'),
        box([0.012, 0.016, 0.065], 0.008, chrome, [0.94, 0.86, 0.12], null, 'front handle'),
        box([0.012, 0.016, 0.065], 0.008, chrome, [0.94, 0.86, -0.88], null, 'rear handle'),
      ),
    ),
    // A plain roof light, no lettering: roofSign 0 hides it (scaled to a millimetre).
    RoofSign: xf(
      blend(
        0.012,
        box([0.34, 0.025, 0.14], 0.02, trim, [0, 0.02, 0], null, 'base'),
        box([0.31, 0.075, 0.12], 0.045, lamp(SIGN, 1.1), [0, 0.11, 0], null, 'lens'),
      ),
      [0, sub(roof, 0.02), -0.2],
      null,
      op('max', v('roofSign'), 0.001),
    ),
    // One wheel, its axle along x, the outer face at +x. The engine draws it as four instances a car that
    // turn and steer (vehicle-sdf.js); the editor shows the Wheels below.
    Wheel: union(
      shape('torus', { major: 0.245, minor: 0.1 }, rubber, null, [0, 0, 90], 'tyre'),
      blend(0.02, egg([0.07, 0.2, 0.2], steel, [0.02, 0, 0]), egg([0.05, 0.09, 0.09], chrome, [0.06, 0, 0])),
      ...[0, 1, 2, 3, 4].map((k) => {
        const a = (k / 5) * Math.PI * 2
        return box([0.02, 0.024, 0.04], 0.008, trim, [0.075, 0.14 * Math.cos(a), 0.14 * Math.sin(a)], [(-a * DEG).toFixed(2) * 1, 0, 0], 'vent')
      }),
    ),
    Wheels: mirror(xf(union(xf(ref('Wheel'), [0, 0, HW]), xf(ref('Wheel'), [0, 0, mul(HW, -1)])), [TRACK, R, 0])),
  }
}

export const CAB_PARTS = ['Body', 'Greenhouse', 'Pillars', 'Front', 'Rear', 'Lamps', 'Mirrors', 'Details', 'RoofSign']

export function cabDocument() {
  return {
    title: 'Cab',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'cab',
    description:
      'A generic long-wheelbase sedan cab in taxi yellow with a plain roof light: no wordmark, no number, blank plates. Metres, +Z forward, wheels on the ground. Edit the parameters live; the robotaxi is this scene with other values and a few parts swapped.',
    camera: { distance: 9, theta: 0.72, phi: 1.32, target: [0, 0.75, 0] },
    params: {
      length: scalar(5.1, 4.4, 5.8, 'Length, bumper to bumper (m)'),
      wheelbase: scalar(2.98, 2.5, 3.3, 'Wheelbase, axle to axle (m)'),
      roofHeight: scalar(1.47, 1.3, 1.75, 'Roof height above the ground (m)'),
      rideHeight: scalar(0.2, 0.12, 0.4, 'Body clearance above the ground (m)'),
      paint: color([0.905, 0.451, 0.006], 'Paint (taxi yellow)'),
      glassTint: color([0.06, 0.09, 0.11], 'Glass tint'),
      roofSign: scalar(1, 0, 1, 'Roof light on (1) or off (0)'),
    },
    defs: cabDefs(),
    root: union(xf(union(...CAB_PARTS.map((p) => ref(p))), [0, LIFT, 0]), ref('Wheels')),
  }
}

// ---------------------------------------------------------------- the robotaxi: the same scene, changed

export const ROBOTAXI_PARTS = ['Body', 'Canopy', 'Front', 'Rear', 'Lamps', 'Sensors', 'Stripes', 'Skirt']

/**
 * The cab document with: porcelain paint, a higher ride (hover), a taller roof; removed: the greenhouse,
 * pillars, mirrors, door details, roof light and wheels, and the wheel arches (closed spats); added: a sealed
 * teardrop canopy, sensor pods, glowing stripes, a hover skirt.
 */
export function robotaxiDocument(cab = cabDocument()) {
  const doc = structuredClone(cab)
  doc.title = 'Robotaxi'
  doc.meridianWorld = 'robotaxi'
  doc.description =
    'The cab scene for Titan: a sealed canopy (nobody rides outside at -179 C), sensor pods, glowing stripes and a hover skirt in place of wheels (a seventh of Earth gravity, air four times as dense). Same parameters, a few parts swapped.'
  doc.params.paint.value = [0.79, 0.76, 0.68]
  doc.params.paint.description = 'Paint (porcelain lacquer)'
  doc.params.glassTint.value = [0.16, 0.27, 0.31]
  doc.params.rideHeight.value = 0.36
  doc.params.roofHeight.value = 1.66
  doc.params.roofSign.value = 0
  doc.params.glow = color([0.3, 0.95, 1], 'Light of the stripes, pods and skirt')
  const glow = (emit) => ({ finish: 'lamp', color: v('glow'), emit })
  const d = doc.defs
  // closed wheel spats: the body without its arch cutters
  d.Body.children = d.Body.children.filter((c) => !/arch/.test(c.comment ?? ''))
  for (const k of ['Greenhouse', 'Pillars', 'Mirrors', 'Details', 'RoofSign', 'Wheel', 'Wheels']) delete d[k]
  const roof = v('roofHeight')
  d.Canopy = union(
    blend(
      0.3,
      egg([0.8, sub(roof, 0.98), 1.9], glass, [0, 0.98, -0.2]),
      egg([0.62, sub(roof, 1.18), 1.05], glass, [0, 0.98, -1.55]),
    ),
    bone([0, sub(roof, 0.03), 1.2], [0, sub(roof, 0.12), -1.9], 0.03, 0.022, chrome),
  )
  d.Sensors = union(
    blend(
      0.02,
      bone([0, sub(roof, 0.05), 0.15], [0, add(roof, 0.1), 0.15], 0.045, 0.035, trim),
      egg([0.16, 0.055, 0.16], { finish: 'glass', color: [0.02, 0.025, 0.03] }, [0, add(roof, 0.14), 0.15]),
    ),
    shape('torus', { major: 0.155, minor: 0.012 }, glow(2.2), [0, add(roof, 0.14), 0.15]),
    mirror(egg([0.07, 0.045, 0.1], glow(1.6), [0.8, 1.01, sub(HL, 0.42)]), 'x'),
    mirror(egg([0.07, 0.045, 0.1], glow(1.2), [0.8, 1.01, add(mul(HL, -1), 0.42)]), 'x'),
  )
  d.Stripes = union(
    mirror(box([0.008, 0.014, mul(HL, 0.84)], 0.006, glow(2.4), [0.943, 0.9, 0], null, 'belt stripe')),
    box([0.62, 0.016, 0.012], 0.008, glow(2.4), [0, 0.8, sub(HL, 0.004)], null, 'nose bar'),
    box([0.62, 0.016, 0.012], 0.008, glow(2), [0, 0.86, add(mul(HL, -1), 0.004)], null, 'tail bar'),
  )
  d.Skirt = union(
    box([0.9, 0.06, sub(HL, 0.22)], 0.05, trim, [0, 0.15, 0], null, 'skirt'),
    box([0.905, 0.008, sub(HL, 0.2)], 0.006, glow(2.2), [0, 0.1, 0], null, 'skirt light'),
  )
  // the grille of a car with no engine in front: a plain panel
  d.Front.children[0] = box([0.42, 0.03, 0.02], 0.012, chrome, [0, 0.63, sub(HL, 0.006)], null, 'nose panel')
  doc.root = xf(union(...ROBOTAXI_PARTS.map((p) => ref(p))), [0, LIFT, 0])
  return doc
}

// ---------------------------------------------------------------- write

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = new URL('../../public/vehicles/', import.meta.url)
  mkdirSync(dir, { recursive: true })
  for (const doc of [cabDocument(), robotaxiDocument()]) {
    const program = compileField(doc)
    const text = sceneToSexpr(doc)
    assert.deepEqual(sexprToScene(text), doc)
    writeFileSync(new URL(doc.meridianWorld + '.sexpr', dir), text + '\n')
    writeFileSync(new URL(doc.meridianWorld + '.json', dir), JSON.stringify(doc, null, 2) + '\n')
    console.log(doc.title, program.count, 'primitives', program.groups.length, 'regions')
  }
}
