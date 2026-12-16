// Study 05. One set of adult landmarks, in units of stature, for three
// dissections. +x is the subject's left, +z anterior. Bind in metres at export.
// No running physiology. Volumes are sculptural approximations to resting tissue.
import { Euler, Quaternion, Vector3 } from 'three'
import { bipedLengths } from '../../src/engine/characters/biped.js'
import { createArmLift } from '../../src/engine/characters/arm-lift.js'
import { egg, bone, mat, smooth, union, ref, xf, web } from './kit.mjs'

const plus = (p, q) => p.map((v, i) => v + q[i])
const mul = (p, t) => p.map(v => v * t)
const lerp = (p, q, t) => plus(mul(p, 1 - t), mul(q, t))
const unit = v => mul(v, 1 / Math.hypot(...v))
const diff = (a, b) => plus(a, mul(b, -1))
const along = (p, d, l) => plus(p, mul(unit(d), l))
const ivory = mat('plain', [0.81, 0.65, 0.45])
const cord = mat('plain', [0.89, 0.77, 0.56])
const red = mat('plain', [0.43, 0.102, 0.053])
const deep = mat('plain', [0.27, 0.046, 0.027])
const padPaint = mat('plain', [0.85, 0.51, 0.13])
const chalk = mat('plain', [0.66, 0.39, 0.23])
const umber = mat('plain', [0.32, 0.152, 0.088])
const charcoal = mat('plain', [0.034, 0.016, 0.012])
const lock = mat('plain', [0.074, 0.029, 0.014])

// The plane of flexion comes from the pole projected perpendicular to the chord.
function bend(a, b, pole, upper, lower) {
  const chord = diff(b, a), span = Math.hypot(...chord), axis = unit(chord)
  if (span > upper + lower || span <= Math.abs(upper - lower)) throw Error('Unreachable joint')
  const t = (span * span + upper * upper - lower * lower) / (2 * span)
  const alongPole = pole.reduce((v, x, i) => v + x * axis[i], 0)
  const normal = unit(diff(pole, mul(axis, alongPole)))
  return plus(plus(a, mul(axis, t)), mul(normal, Math.sqrt(Math.max(0, upper * upper - t * t))))
}

export const adults = [
  { name: 'Salute', height: 1.82, x: -0.33, build: 0.63, raised: true },
  { name: 'Rest', height: 1.68, x: 0.34, build: 0.32, raised: false },
]

export function landmarks({ build, raised }) {
  const L = bipedLengths(1, build), shift = raised ? -0.002 : 0.018
  const root = [shift, raised ? 0.524 : 0.517, 0]
  const neck = [raised ? 0 : 0.008, root[1] + L.torso, 0.005]
  const limbs = [-1, 1].map(s => {
    const up = raised && s < 0, free = !raised && s < 0
    const hip = plus(root, [s * L.hipW / 2, s * (raised ? -0.001 : 0.008), 0])
    const ankle = [raised ? s * 0.074 : free ? -0.061 : 0.035, L.ankle + (free ? 0.014 : 0), free ? 0.061 : -0.011]
    const knee = bend(hip, ankle, [s * 0.12, 0, 1], L.thigh, L.shin)
    const shoulder = plus(neck, [s * L.shoulderW / 2, -0.006 - s * (raised ? 0.011 : 0.007), 0])
    const elbow = along(shoulder, up ? [-0.85, -0.47, 0.17] : [s * 0.148, -1, -0.095], L.upperArm)
    const wrist = along(elbow, up ? [-0.05, 1, 0.34] : [s * 0.061, -1, 0.31], L.foreArm)
    // Relative to the glenohumeral joint, the inferior angle swings out
    // as the arm rises. The medial border sits behind the upper ribs.
    const blade = (x, y, z) => [neck[0] + s * x, shoulder[1] + y, z]
    const scapula = {
      upper: blade(up ? 0.022 : 0.025, up ? -0.019 : -0.008, -0.054),
      lower: blade(up ? 0.055 : 0.036, -0.078, -0.054),
      ridge: blade(up ? 0.03 : 0.027, up ? -0.033 : -0.024, -0.061),
      edge: blade(0.078, -0.016, -0.039),
      socket: plus(shoulder, [-s * 0.013, 0, -0.004]),
      acromion: plus(shoulder, [-s * 0.002, 0.015, -0.003]),
    }
    return { s, up, free, hip, ankle, knee, shoulder, elbow, wrist, scapula }
  })
  return { root, neck, limbs }
}

// A spindle between two landmarks, with an independent mediolateral and
// anteroposterior radius. Preserve the actual axis for oblique limbs.
function spindle(p, q, w, d, paint) {
  const v = new Vector3(...diff(q, p))
  const h = v.length() * 0.5
  if (v.y < 0) v.negate()
  const rot = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), v.normalize())
  const r = new Euler().setFromQuaternion(rot, 'YXZ')
  return egg(lerp(p, q, 0.5), [w, h, d], paint, [r.x, r.y, r.z].map(x => x * 180 / Math.PI))
}

// A rigid attachment can share one transform with a whole group. A
// muscle which crosses a joint needs its two ends on different frames.
// Emit those bindings once when exporting the field.
function bindArm(motion) {
  function on(space, part) {
    return motion ? xf(part, space + 'Shift', space + 'Turn') : part
  }
  function pin(key, space, at) {
    if (!motion || !space) return at
    motion.pins[key] = { frame: space, at }
    return key
  }
  function span(key, from, to, a, b, w, d, paint) {
    const part = spindle(a, b, w, d, paint)
    if (!motion) return part
    motion.spans[key] = {
      a: pin(key + 'A', from, a), b: pin(key + 'B', to, b),
      rotate: part.transform?.rotate ?? [0, 0, 0],
    }
    part.transform = { translate: key + 'Mid', rotate: key + 'Turn' }
    part.params.radii[1] = key + 'Half'
    return part
  }
  return { on, pin, span }
}

function figure(spec, view, defs, motion) {
  const { name, height, x, raised } = spec
  const { root, neck, limbs } = landmarks(spec)
  const [cx, cy] = neck, [px, py] = root
  const bare = view === 'surface', skeleton = view === 'skeleton', pads = view === 'fat' || bare
  const clay = raised ? chalk : umber
  const body = bare ? clay : red, bonePaint = bare ? clay : ivory, tendon = bare ? clay : cord
  const vol = raised ? 1 : 0.895
  const names = []
  function region(label, amount, shapes, space) {
    if (!shapes.length) return
    const id = name + '_' + label
    const part = smooth(amount, ...shapes)
    defs[id] = space ? xf(part, space + 'Shift', space + 'Turn') : part
    names.push(ref(id))
  }
  const skull = [cx, 0.934, 0.012]
  const face = (u, v, w) => plus(skull, [u, v, w])
  const jaw = raised ? 1 : 0.88
  const head = [
    egg(face(0, 0.009, -0.005), [0.042, 0.054, 0.052], bonePaint),
    egg(face(0, -0.022, 0.011), [0.034 * jaw, 0.036, 0.038], bonePaint),
    egg(face(0, -0.046, 0.024), [0.022 * jaw, 0.014, 0.023], bonePaint),
    bone(face(0, 0.008, 0.046), face(0, -0.017, 0.057), 0.005, 0.006, bonePaint),
  ]
  const features = []
  for (const s of [-1, 1]) {
    head.push(egg(face(s * 0.019, -0.014, 0.029), [0.017, 0.016, 0.016], bonePaint))
    head.push(spindle(face(s * 0.031, 0.004, 0.032), face(s * 0.003, 0.005, 0.051), 0.0065, 0.006, bonePaint))
    if (skeleton) {
      features.push(egg(face(s * 0.017, -0.003, 0.042), [0.011, 0.01, 0.007], umber, [0, s * 22, 0]))
      features.push(egg(face(s * 0.002, -0.02, 0.055), [0.0038, 0.007, 0.004], umber))
      features.push(bone(face(0, -0.035, 0.049), face(s * 0.014, -0.035, 0.043), 0.001, 0.001, umber))
      continue
    }
    head.push(egg(face(s * 0.041, -0.007, -0.003), [0.0062, 0.013, 0.008], body, [-13, 0, 0]))
    head.push(egg(face(s * 0.005, -0.018, 0.053), [0.005, 0.0038, 0.005], body))
    features.push(bone(face(s * 0.008, -0.003, 0.048), face(s * 0.024, -0.002, 0.043), 0.0012, 0.001, lock))
    features.push(egg(face(s * 0.016, -0.004, 0.047), [0.002, 0.0019, 0.0014], charcoal))
    features.push(bone(face(s * 0.005, 0.007, 0.052), face(s * 0.029, 0.008, 0.039), 0.0021, 0.0015, lock))
    features.push(bone(face(0, -0.031, 0.05), face(s * 0.011, -0.032, 0.046), 0.001, 0.0011, deep))
  }
  region('Skull', 0.006, head)
  region('Features', 0.001, features)
  if (bare) {
    const hair = [
      egg(face(0, 0.029, -0.01), [0.044, 0.037, 0.053], lock),
      egg(face(0, 0.003, -0.033), [0.041, 0.044, 0.033], lock),
    ]
    if (!raised) hair.push(egg(face(0, 0.034, -0.066), [0.032, 0.03, 0.026], lock))
    for (let i = -4; i <= 4; i++) {
      hair.push(egg(face(i * 0.009, 0.036 - i * i * 0.0009, 0.029 - i * i * 0.0015),
        [0.011, 0.014 + 0.002 * Math.sin(i), 0.014], lock))
    }
    region('Hair', 0.003, hair)
  }
  const torso = [], back = [], abdominal = [], pelvis = []
  const fat = bare ? clay : padPaint
  const rib = [cx, cy - 0.063, -0.004]
  if (!bare) {
    const bones = [
      bone([px, py, -0.026], [cx, cy - 0.064, -0.052], 0.011, 0.009, ivory),
      bone([cx, cy - 0.064, -0.052], face(0, -0.011, -0.02), 0.013, 0.009, ivory),
      bone([cx, cy - 0.021, 0.043], [cx, cy - 0.098, 0.055], 0.009, 0.006, ivory),
    ]
    region('Spine', 0.001, Array.from({ length: 23 }, (_, i) => {
      const t = i / 22, z = -0.032 + 0.012 * Math.sin(t * 2 * Math.PI)
      return egg([px * (1 - t) + cx * t, py + 0.024 + t * 0.306, z],
        [0.02 - t * 0.009, 0.007, 0.015], ivory)
    }))
    for (const { s, hip, scapula, up } of limbs) {
      const { upper, lower, ridge, edge, socket, acromion } = scapula
      region('Scapula' + (s > 0 ? 'L' : 'R'), 0.003, [
        web(upper, ridge, edge, 0.002, ivory),
        web(ridge, lower, edge, 0.002, ivory),
        web(lower, edge, socket, 0.002, ivory),
        bone(lower, socket, 0.002, 0.005, ivory),
        bone(ridge, edge, 0.002, 0.005, ivory),
        bone(edge, acromion, 0.005, 0.004, ivory),
        egg(socket, [0.003, 0.01, 0.007], ivory, [0, -s * 20, 0]),
      ], up && motion && 'blade')
      const clavicle = bone([cx, cy - 0.014, 0.044], acromion, 0.005, 0.005, ivory)
      bones.push(up && motion ? xf(clavicle, 'collarShift', 'collarTurn') : clavicle)
      bones.push(egg(plus(hip, [0, 0.024, -0.02]), [0.033, 0.046, 0.018], ivory, [-17, 0, -s * 25]))
      bones.push(bone(hip, [px, py - 0.014, 0.023], 0.014, 0.01, ivory))
      // Round the posterior corner in front of the scapula. Seven pairs
      // reach the sternum. Three join the costal margin. The last two
      // end short of the front. Keep groups of four complete ribs.
      const side = s > 0 ? 'L' : 'R'
      let ribs = [], margin
      for (let i = 0; i < 12; i++) {
        const t = i / 9, w = (0.047 + Math.sin(Math.PI * t * 0.85) * 0.033) * vol
        const y = cy - 0.012 - 0.118 * t, z = 0.05 - Math.max(0, i - 5) * 0.011
        const a = [cx, y, -0.051], corner = [cx + s * w * 0.58, y - 0.006, -0.033]
        const b = [cx + s * w, y - 0.015, i === 11 ? -0.022 : -0.008]
        ribs.push(bone(a, corner, 0.0037, 0.0034, ivory), bone(corner, b, 0.0034, 0.0034, ivory))
        if (i < 10) {
          const bend = [cx + s * w * 0.76, y - 0.023, z * 0.76]
          const c = [cx + s * 0.032, y - 0.024, z - 0.004]
          const end = i < 7 ? [cx, cy - 0.024 - i * 0.012, 0.05] : margin
          ribs.push(bone(b, bend, 0.0034, 0.0034, ivory), bone(bend, c, 0.0034, 0.003, ivory),
            bone(c, end, 0.003, 0.003, ivory))
          margin = c
        }
        if (i % 4 === 3) {
          region('Ribs' + side + (i - 2), 0.002, ribs)
          ribs = []
        }
      }
    }
    region('Axial', 0.002, bones)
  }
  if (!skeleton) {
    const chest = egg(rib, [raised ? 0.096 : 0.08, 0.102, raised ? 0.069 : 0.064], body, [-8, 0, 0])
    torso.push(chest)
    // Blend the back over the same rib cage. Keep each region within
    // the field compiler's limit of 24 primitives.
    back.push(chest)
    torso.push(spindle([px, py - 0.03, 0], [cx, cy - 0.054, 0.004], raised ? 0.066 : 0.059, 0.052, body))
    pelvis.push(egg([px, py + 0.003, 0], [raised ? 0.084 : 0.09, 0.057, 0.055], body, [5, 0, raised ? -1 : 8]))
    back.push(bone(plus(neck, [0, -0.012, -0.011]), face(0, -0.024, -0.004), 0.038 * vol, 0.03 * vol, body))
  }
  for (const { s, shoulder, hip, elbow, wrist, ankle, knee, up, free, scapula } of limbs) {
    const side = s > 0 ? 'L' : 'R'
    const { on, pin, span } = bindArm(up && motion)
    const sternum = [cx, cy - 0.014, 0.044]
    if (up && motion) motion.joints = { sternum, acromion: scapula.acromion, shoulder, elbow, wrist }
    const limb = (p, q, t, x = 0, z = 0) => plus(lerp(p, q, t), [x * s, 0, z])
    const thigh = (t, x, z) => limb(hip, knee, t, x, z)
    const shin = (t, x, z) => limb(knee, ankle, t, x, z)
    // The same patella in every dissection. Keep its extensor attachments
    // on the two poles even where the shin turns back under a flexed knee.
    const patella = plus(knee, [0, 0, 0.025])
    const upperPole = plus(patella, [0, 0.011, -0.001])
    const lowerPole = plus(patella, [0, -0.011, -0.001])
    // Rotate the rear of the foot with the lifted heel. The tendon insertion
    // and the calcaneus must follow the same slope and toe-out as the sole.
    const f = (x, y, z) => [ankle[0] + s * (x + z * 0.13), y + (free ? Math.max(0, (0.071 - z) * 0.19) : 0), ankle[2] + z]
    // Allow 10 mm under the calcaneus in stance. When the heel lifts the
    // pad rebounds to 18.7 mm. Only the pad changes shape between poses.
    const heelY = 0.016 + 0.010 / height
    const heel = f(0, heelY, -0.013), ball = f(0, 0.015, 0.064)
    const arm = (t, x, z) => limb(shoulder, elbow, t, x, z)
    const fore = (t, x, z) => limb(elbow, wrist, t, x, z)
    const armParts = [], legParts = [], adipose = []
    if (!bare) {
      armParts.push(on('arm', bone(shoulder, elbow, 0.013, 0.01, ivory)))
      legParts.push(bone(hip, thigh(0.065, 0.018), 0.015, 0.013, ivory), bone(thigh(0.065, 0.018), knee, 0.013, 0.014, ivory))
      for (const r of [-1, 1]) {
        armParts.push(on('fore', bone(fore(0, r * 0.0065), fore(1, r * 0.009), 0.006, 0.005, ivory)))
        legParts.push(bone(shin(0, r * 0.01), shin(1, r * 0.012), r < 0 ? 0.013 : 0.007, r < 0 ? 0.009 : 0.005, ivory))
        legParts.push(egg(thigh(1, r * 0.011), [0.014, 0.015, 0.019], ivory))
      }
    }
    if (!skeleton) {
      torso.push(spindle(face(s * 0.033, -0.019, -0.008), [cx + s * 0.008, cy - 0.024, 0.041], 0.009, 0.009, body))
      torso.push(span('pec', 'arm', null, plus(shoulder, [-s * 0.007, -0.012, 0.023]), [cx + s * 0.008, cy - 0.065, 0.052], 0.032 * vol, 0.018, body))
      torso.push(on('collar', bone(sternum, scapula.acromion, 0.006, 0.008, bonePaint)))
      // The cuff spans the blade and narrows towards its humeral
      // insertion. The trapezius flows from the spine to the acromion.
      const { upper, lower, ridge, edge, socket, acromion } = scapula
      const insertion = plus(shoulder, [s * 0.009, -0.004, -0.011])
      const spine = [cx, cy - 0.087, -0.054]
      back.push(
        on('blade', web(ridge, lower, edge, 0.007, body)),
        on('blade', web(lower, edge, socket, 0.01, body)),
        on('blade', web(upper, ridge, edge, 0.008, body)),
        span('cuff', 'blade', 'arm', lerp(ridge, lower, 0.46), insertion, 0.021, 0.014, body),
        bone(pin('bladeEdge', 'blade', edge), pin('insertion', 'arm', insertion), 0.01, 0.005, tendon),
        span('upperTrap', null, 'blade', plus(neck, [s * 0.009, 0.047, -0.02]), shoulder, 0.017, 0.031, body),
        web(spine, pin('ridge', 'blade', ridge), pin('bladeEdge', 'blade', edge), 0.009, body),
        on('blade', bone(edge, acromion, 0.014, 0.009, body)),
        spindle(plus(neck, [s * 0.014, 0.051, -0.035]), [px + s * 0.015, py - 0.013, -0.041], 0.018, 0.02, body),
        span('lat', null, 'arm', plus(spine, [0, -0.075, 0.011]), arm(0.14, 0, -0.016), 0.029, 0.017, body),
        spindle([cx + s * 0.03, cy - 0.016, -0.034], [px + s * 0.052, py + 0.043, -0.029], 0.041, 0.028, body),
      )
      pelvis.push(egg(plus(hip, [-s * 0.012, -0.009, -0.034]), [0.05, 0.063, 0.04], body, [7, 0, s * 12]))
      torso.push(spindle([cx + s * 0.069, cy - 0.062, -0.011], [px + s * 0.055, py + 0.022, 0], 0.018, 0.035, body))
      torso.push(span('cap', 'blade', 'arm', plus(shoulder, [-s * 0.049, 0.005, 0]), arm(0.098), 0.023, 0.029, body))
      for (let i = 0; i < 4; i++) {
        const y = py + 0.049 + i * 0.037
        const pad = egg([px + s * 0.022, y, 0.039 + 0.009 * i / 3], [0.023, 0.027, 0.014], body)
        if (!bare) abdominal.push(pad)
      }
      if (pads) {
        adipose.push(egg(face(s * 0.021, -0.019, 0.027), [0.015, 0.016, 0.016], fat))
        adipose.push(on('arm', spindle(arm(0.19, 0, -0.025 * vol), arm(0.85, 0, -0.019 * vol), 0.017, 0.008, fat)))
        adipose.push(egg(plus(hip, [-s * 0.012, -0.009, -0.05]), [0.045, 0.057, 0.026], fat, [7, 0, s * 12]))
        adipose.push(egg([px + s * 0.038, py + 0.065, 0.027], [0.029, 0.059, 0.022], fat))
        adipose.push(spindle(thigh(-0.22, 0.01), thigh(0.77, 0.006), raised ? 0.042 : 0.048, raised ? 0.044 : 0.052, fat))
        adipose.push(spindle(thigh(-0.075, -0.031), thigh(0.66, -0.018), 0.018, 0.034, fat))
        adipose.push(egg(shin(0.032, -0.013, 0.015), [0.011, 0.013, 0.01], fat))
        if (!bare) region('Fat' + side, 0.006, adipose)
        else {
          region('Cheek' + side, 0.003, adipose.slice(0, 1))
          armParts.push(adipose[1])
          pelvis.push(adipose[2])
          torso.push(adipose[3])
          legParts.push(...adipose.slice(4))
        }
      }
      if (pads && !raised) {
        // Spread the pad across the pectoral plane, tapering toward the axilla.
        torso.push(spindle([cx + s * 0.073, cy - 0.037, 0.028], [cx + s * 0.022, cy - 0.106, 0.06], 0.03, 0.021, fat))
        torso.push(egg([cx + s * 0.042, cy - 0.09, 0.05], [0.036, 0.029, 0.026], fat, [-12, s * 20, -s * 16]))
        pelvis.push(egg(plus(hip, [s * 0.012, -0.009, -0.01]), [0.044, 0.063, 0.05], fat))
      }
      // Deltoid, elbow flexors and extensors. The origin moves on the clavicle.
      armParts.push(span('deltoid', 'collar', 'arm', arm(-0.16, -0.002), arm(0.38, 0.003), 0.034 * vol, 0.037 * vol, body))
      armParts.push(span('rearDelt', 'blade', 'arm', lerp(edge, acromion, 0.2), arm(0.38, 0, -0.004), 0.016 * vol, 0.018 * vol, body))
      armParts.push(on('arm', spindle(arm(0.06, 0, 0.008), arm(0.94, 0, 0.013), 0.022 * vol, 0.019 * vol, body)))
      armParts.push(on('arm', spindle(arm(0.06, 0, -0.012), arm(1.04, 0, -0.007), 0.025 * vol, 0.019 * vol, bare ? clay : deep)))
      armParts.push(bone(pin('flexor', 'arm', arm(0.76, 0, 0.014)), pin('radius', 'fore', fore(0.11, -0.002, 0.008)), 0.008, 0.005, tendon))
      armParts.push(bone(pin('distal', 'arm', arm(0.81)), pin('proximal', 'fore', fore(0.18)), 0.017 * vol, 0.018 * vol, body))
      armParts.push(on('fore', spindle(fore(-0.08), fore(0.78, 0.003), 0.023 * vol, 0.024 * vol, body)))
      armParts.push(on('fore', bone(fore(0.27), wrist, 0.018 * vol, 0.013 * vol, body)))
      for (const r of [-1, 1]) {
        // Widen the wrist across the ends of radius and ulna without
        // also thickening it from palm to back.
        armParts.push(on('fore', bone(fore(0.73, r * 0.008), fore(1, r * 0.009), 0.009 * vol, 0.0075 * vol, body)))
        armParts.push(on('fore', bone(fore(0.47, r * 0.007, 0.011), fore(1, r * 0.006, 0.01), 0.004, 0.0023, tendon)))
      }
      // The rectus femoris crosses the hip. Vastus medialis ends lower.
      legParts.push(spindle(thigh(-0.26), thigh(0.96, 0, 0.004), 0.04, 0.045, body))
      legParts.push(spindle(thigh(-0.055, 0, 0.017), thigh(0.942, 0, 0.021), 0.021, 0.025, body))
      legParts.push(spindle(thigh(-0.19, 0.019), thigh(0.89, 0.012, 0.01), 0.024, 0.03, body))
      legParts.push(spindle(thigh(0.46, -0.015, 0.01), thigh(0.988, -0.013, 0.015), 0.019, 0.023, body))
      legParts.push(spindle(thigh(-0.18, -0.003, -0.026), thigh(0.92, 0, -0.012), 0.032, 0.026, bare ? clay : deep))
      legParts.push(bone(thigh(0.84, 0, 0.024), upperPole, 0.012, 0.007, tendon))
      legParts.push(bone(lowerPole, shin(0.12, 0, 0.021), 0.0065, 0.006, tendon))
      legParts.push(bone(thigh(0.85), shin(0.13), 0.022, 0.022, body))
      legParts.push(bone(shin(0.09), ankle, 0.022, 0.015, body))
      for (const r of [-1, 1]) {
        legParts.push(spindle(shin(0.015, r * 0.011, -0.006), shin(r < 0 ? 0.68 : 0.57, r * 0.007, -0.024), 0.021, 0.025, body))
      }
      legParts.push(spindle(shin(0.1, 0.014, 0.004), shin(0.82, 0.005, 0.005), 0.012, 0.014, body))
      // The broad junction of calf and tendon narrows above the heel,
      // then widens again against the back of the heel bone.
      const achilles = shin(0.89, 0, -0.021)
      legParts.push(bone(shin(0.47, 0, -0.027), achilles, 0.011, 0.004, tendon))
      legParts.push(bone(achilles, f(0, heelY + 0.004, -0.029), 0.004, 0.006, tendon))
    }
    legParts.push(egg(patella, [0.012, 0.015, 0.006], bonePaint))
    for (const r of [-1, 1]) legParts.push(egg(shin(r === 1 ? 1.02 : 0.98, r * 0.013), [0.006, 0.009, 0.009], bonePaint))
    region('Arm' + side, bare ? 0.013 : 0.003, armParts)
    region('Leg' + side, bare ? 0.011 : 0.003, legParts)
    // Four rays and an opposed thumb. The open hand's lateral axis is X.
    // At rest the fingers point down, with the palm turned towards the thigh.
    function hand(lateral, distal, palm) {
      return plus(wrist, up ? [lateral, distal, palm + 0.08 * distal] :
        [s * (-palm + distal * 0.024), -distal, lateral + 0.23 * distal])
    }
    const palm = []
    if (!skeleton) {
      palm.push(spindle(hand(0, -0.012, 0), hand(0, 0.064, 0), up ? 0.024 : 0.011, up ? 0.011 : 0.024, body))
      palm.push(spindle(hand(0.003, 0, 0.003), hand(0.019, 0.046, 0.006), 0.01, 0.009, body))
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.011
      const y = [0.047, 0.051, 0.054, 0.052][i], l = [0.034, 0.043, 0.047, 0.042][i]
      const joint = t => hand(x * (1 + t * (up ? 0.78 : 0.21)), y + l * t, (up ? 0.004 : 0.014) * t * t)
      palm.push(bone(hand(0.49 * x, 0, 0), joint(0), skeleton ? 0.003 : 0.006, skeleton ? 0.0034 : 0.0056, bonePaint))
      let last = joint(0)
      for (const t of [0.46, 0.76, 1]) {
        const next = joint(t)
        palm.push(bone(last, next, skeleton ? 0.0024 : 0.0052 - 0.0007 * t, skeleton ? 0.002 : 0.0048 - 0.0008 * t, bonePaint))
        last = next
      }
    }
    const thumb = hand(up ? 0.032 : 0.026, 0.037, 0.008)
    palm.push(bone(hand(0.009, 0.014, 0.003), thumb, skeleton ? 0.004 : 0.008, skeleton ? 0.003 : 0.006, bonePaint))
    palm.push(bone(thumb, hand(up ? 0.042 : 0.03, 0.055, 0.014), skeleton ? 0.003 : 0.006, skeleton ? 0.002 : 0.005, bonePaint))
    if (pads) palm.push(spindle(hand(-0.009, 0.002, 0.004), hand(-0.014, 0.05, 0.005), 0.007, 0.009, fat))
    if (!skeleton && !bare) region('Flexors' + side, 0.001, [-1.5, -0.5, 0.5, 1.5].flatMap(i => {
      const fan = hand(i * 0.0075, 0.026, 0.012 - Math.abs(i) * 0.001)
      return [
        bone(hand(i * 0.003, -0.006, 0.013), fan, 0.0015, 0.00135, cord),
        bone(fan, hand(i * 0.011, 0.05, 0.006), 0.00135, 0.0012, cord),
      ]
    }), up && motion && 'fore')
    region('Palm' + side, 0.0027, palm, up && motion && 'fore')
    const foot = [], A = ankle
    foot.push(egg(heel, [0.017, 0.016, 0.021], bonePaint))
    foot.push(bone(heel, A, 0.014, 0.013, bonePaint))
    if (!skeleton) {
      foot.push(bone(A, ball, 0.016, 0.011, body))
      foot.push(spindle(f(-0.006, 0.027, 0.001), f(-0.005, 0.015, 0.068), 0.016, 0.011, body))
      foot.push(egg(ball, [0.027, 0.011, 0.022], body, [0, s * 7.4, 0]))
    }
    for (let i = 0; i < 5; i++) {
      const x = -0.021 + i * 0.0103, r = i === 0 ? 0.007 : 0.005
      const baseZ = 0.075 - i * 0.002, tipZ = 0.096 - i * i * 0.0013
      const joint = f(x, r + 0.002, baseZ)
      const tip = f(x, r + 0.0015, tipZ)
      foot.push(bone(f(x / 3, 0.021, 0.007), joint, 0.004, r * 0.68, bonePaint))
      foot.push(bone(joint, tip, r * 0.68, r * 0.6, bonePaint))
      if (pads) foot.push(bone(f(x, r, baseZ), f(x, r, tipZ), r, r * 0.93, fat))
    }
    if (pads) {
      const rebound = free ? 0.0087 / height : 0
      const padY = 0.010 + rebound / 2
      // Keep the top fixed. In stance the pad spreads sideways and lengthwise.
      const spread = Math.sqrt(padY / 0.010)
      foot.push(egg(f(0, padY - rebound, -0.013), [0.018 / spread, padY, 0.023 / spread], fat))
      foot.push(egg(f(0, 0.008, 0.063), [0.025, 0.008, 0.018], fat))
    }
    region('Foot' + side, 0.002, foot)
  }
  // Blend the waist with the pelvic volume. Keep the paired gluteal
  // and hip pads together in their own region.
  if (bare) torso.push(pelvis.shift())
  region('Pelvis', bare ? 0.017 : 0.006, pelvis)
  region('Back', bare ? 0.014 : 0.005, back)
  region('Torso', bare ? 0.019 : 0.006, torso)
  region('Abdominal', 0.004, abdominal)
  return xf(union(...names), [x, 0, 0], null, height)
}

export function greeting(view = 'surface') {
  if (!['skeleton', 'muscle', 'fat', 'surface'].includes(view)) throw Error('Unknown dissection')
  const armLift = {
    angles: { lower: 50, flexion: 15, blade: 15, drop: 4, forward: 8, tilt: 6 },
    pins: {}, spans: {},
  }
  const defs = {}, root = union(...adults.map(spec => figure(spec, view, defs, armLift)))
  const { channels } = createArmLift(armLift)
  return { version: '2.0', fieldVersion: 1, title: 'The greeting · ' + view, armLift, channels, defs, root }
}
