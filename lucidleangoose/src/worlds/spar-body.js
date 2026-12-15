// Two editable variants of the street fox. Keep anatomy in the Lucid field,
// including bulges and compliance. The pose sends only the activation and
// joint signals, so the same graph can be inspected in the node editor.
import fox from '../../public/wildlife/fox.json' with { type: 'json' }
import { Euler, Vector3 } from 'three'
import { foxPose } from './fox-pose.js'
import { hinge } from './gait.js'
import { perlin } from './spar-noise.js'

const v = (name) => ({ var: name })
const op = (expr, ...args) => ({ expr, args })
const add = (...args) => op('add', ...args)
const mul = (...args) => op('mul', ...args)
const swell = (rest, delta, channel) => add(rest, mul(delta, v(channel)))
const scalar = (value, min, max, description) => ({ type: 'scalar', value, min, max, description })
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const mix = (a, b, t) => a + (b - a) * t

function silver(doc) {
  const { coat, bib, stockings, iris } = doc.params
  coat.value = [0.185, 0.213, 0.254]
  coat.description = 'Silver guard hairs'
  bib.value = [0.995, 0.926, 0.79]
  stockings.value = [0.017, 0.022, 0.035]
  iris.value = [0.42, 0.79, 0.89]
  // The original also has fixed pigments at the ends of gradients.
  const pigments = new Map([
    ['0.7,0.171,0.038', [0.09, 0.114, 0.151]],
    ['0.98,0.356,0.06', [0.46, 0.51, 0.57]],
    ['0.373,0.084,0.033', [0.043, 0.051, 0.068]],
    ['0.89,0.69,0.41', [0.87, 0.835, 0.77]],
    ['0.95,0.844,0.69', [1, 0.99, 0.98]],
  ])
  function tint(n) {
    if (n.material)
      for (const name of ['color', 'endColor']) {
        const old = n.material[name]
        if (Array.isArray(old) && pigments.has(old.join()))
          n.material[name] = [...pigments.get(old.join())]
      }
    n.children?.forEach(tint)
    if (n.child) tint(n.child)
  }
  Object.values(doc.defs).forEach(tint)
  doc.defs.Mask.children[1].material.color = v('bib')
  doc.defs.Brush.children.at(-1).material.endColor = [1, 1, 1]
}

function anatomy({ Mantle, Foreleg, Hindleg, Collar }) {
  const [chest, spine, rump, ridge, belly, paired] = Mantle.children
  // With fixed skeletal lengths, cross-sectional area tracks mass. Keep
  // slender legs and a readable silhouette at the two editor extremes.
  const girth = op('sqrt', op('clamp', mul(v('mass'), 1 / 6), 0.63, 1.78))
  const bone = op('mix', 1, girth, 0.65)
  chest.params.radii[0] = mul(girth, swell(0.1, 0.012, 'flex'))
  rump.params.radii[0] = mul(girth, swell(0.099, 0.009, 'flex'))
  for (const section of [chest, rump]) section.params.radii[1] = mul(section.params.radii[1], bone)
  spine.params.radii = spine.params.radii.map((r) => mul(r, girth))
  // All original control points were fixed in the standing frame. Tilt the
  // whole bridge with the spine when rearing instead of stretching its ends.
  const mid = op('mix', v('pelvis'), v('chest'), 0.5)
  spine.params.control = add(spine.params.control, mid)
  ridge.params.control = add(ridge.params.control, mid, [0, mul(0.04, v('hackles')), 0])
  ridge.params.radii = [0.033, swell(0.041, 0.012, 'hackles'), swell(0.029, 0.022, 'hackles')]
  Collar.children[0].params.radii = [
    mul(0.112, girth),
    mul(girth, swell(0.104, 0.016, 'hackles')),
    mul(0.073, bone),
  ]
  belly.params.control = add(belly.params.control, mid, mul(2, v('tissue')))
  belly.params.radii[1] = swell(0.022, 0.022, 'fat')
  Mantle.children.push({
    type: 'ellipsoid',
    params: { radii: [swell(0.068, 0.024, 'fat'), swell(0.056, 0.028, 'fat'), 0.144] },
    transform: {
      translate: add([0, 0.293, -0.021], mid, v('tissue')),
      rotate: [v('spinePitch'), 0, 0],
    },
    material: { finish: 'fur', color: op('mix', v('coat'), v('bib'), 0.43) },
  })

  // Both the mantle and the descending leg end at the same muscle.
  // Their overlapping sweeps flex together with independent activation
  // in each mirrored copy, keeping smooth shoulders even on a single jab.
  const side = mul(0.5, add(1, v('sideX')))
  for (const [i, leg] of [Foreleg, Hindleg].entries()) {
    const key = i === 0 ? 'ForeFlex' : 'HindFlex'
    const flex = op('mix', v('right' + key), v('left' + key), side)
    for (const shape of [paired.child.children[i], leg.children[0].children[0]]) {
      const r = shape.params.radii
      r[0] = mul(girth, add(r[0], mul(0.007, flex)))
      r[1] = mul(girth, add(r[1], mul(0.019, flex)))
      r[2] = mul(bone, r[2])
    }
    for (const shank of leg.children[0].children.slice(1))
      shank.params.radii = shank.params.radii.map((r) => mul(r, bone))
  }
}

function muzzle(defs) {
  // Hinge the lower lip, tongue and lower teeth as one field. The upper
  // canines stay fixed to the skull and disappear into the lip at rest.
  const [lip] = defs.Muzzle.children.splice(1, 1)
  const pivot = [0, -0.048, 0.06]
  const teeth = (start, end) => ({
    type: 'mirror',
    axis: 'x',
    child: {
      type: 'taper',
      params: { start, end, r1: 0.0045, r2: 0.0008 },
      material: { finish: 'plain', color: [1, 0.92, 0.74] },
    },
  })
  defs.Jaw = {
    type: 'union',
    children: [
      lip,
      {
        type: 'sweep',
        params: {
          start: [0, -0.048, 0.072],
          control: [0, -0.035, 0.106],
          end: [0, -0.032, 0.136],
          radii: [0.023, 0.021, 0.013],
        },
        material: { finish: 'plain', color: [0.098, 0.015, 0.021] },
      },
      {
        type: 'sweep',
        params: {
          start: [0, -0.035, 0.084],
          control: [0, -0.021, 0.117],
          end: [0, -0.022, 0.134],
          radii: [0.011, 0.011, 0.006],
        },
        material: { finish: 'plain', color: [0.67, 0.097, 0.137] },
      },
      teeth([0.011, -0.034, 0.139], [0.011, -0.021, 0.135]),
    ],
  }
  defs.Head.children.push(
    {
      type: 'transform',
      transform: { translate: pivot, rotate: [mul(32, v('jaw')), 0, 0] },
      child: {
        type: 'transform',
        transform: { translate: pivot.map((x) => -x || 0) },
        child: { type: 'ref', id: 'Jaw' },
      },
    },
    teeth([0.016, -0.039, 0.128], [0.016, -0.059, 0.125]),
  )
}

export function sparDocument(i = 0) {
  const doc = structuredClone(fox)
  doc.sparringActor = i ? 'silver' : 'red'
  doc.title = i ? 'Silver fox · Sparring' : 'Red fox · Sparring'
  doc.description = 'Sparring fox in metres. Individual muscle, posture, jaw and soft tissue channels.'
  if (i) silver(doc)
  Object.assign(doc.params, {
    mass: scalar(i ? 7.8 : 6, 3, 12, 'Body mass in kilograms'),
    strength: scalar(i ? 1.08 : 1, 0.4, 2, 'Relative muscular strength'),
    fat: scalar(i ? 1.23 : 1, 0, 2, 'Thickness and compliance of the abdominal pad'),
    furLength: scalar(i ? 1.14 : 1, 0, 2, 'Length of the outer guard hairs'),
  })
  anatomy(doc.defs)
  muzzle(doc.defs)
  doc.channels = { sideX: 1, ...sparPose({ seed: i ? 7919 : 1337 }) }
  return doc
}

// Inertial lag relative to the rib cage. A change of torso velocity kicks
// the compliant pad in the opposite direction. A brace impulse compresses
// it backwards. Use small spring steps even at the gallery's low frame rates.
const tissueStates = new WeakMap()
function tissueMotion(actor, fat, height) {
  const { time = 0, speed = 0, lean = 0, brace = 0 } = actor
  const last = tissueStates.get(actor)
  if (!last || time < last.time || time - last.time > 0.3 || !fat) {
    tissueStates.set(actor, { time, speed, lean, brace, height, rise: 0, x: [0, 0, 0], v: [0, 0, 0] })
    return [0, 0, 0]
  }
  if (time === last.time) return [...last.x]
  const dt = Math.min(0.12, time - last.time)
  const rise = clamp((height - last.height) / dt, -4, 4)
  const contact = Math.max(0, brace - last.brace)
  const kicks = [
    -0.7 * (lean - last.lean),
    -0.15 * (rise - last.rise) - 0.19 * contact,
    -0.14 * (speed - last.speed) - 0.54 * contact,
  ]
  const steps = Math.ceil(dt * 120)
  const h = dt / steps,
    omega = 28 - 4 * fat
  for (let i = 0; i < 3; i++) {
    let x = last.x[i],
      speed = last.v[i] + clamp(kicks[i], -0.85, 0.85) * fat
    for (let k = 0; k < steps; k++) {
      speed -= h * (omega * omega * x + 0.54 * omega * speed)
      x = clamp(x + h * speed, -0.028, 0.028)
    }
    last.x[i] = x
    last.v[i] = speed
  }
  Object.assign(last, { time, speed, lean, brace, height, rise })
  return [...last.x]
}

// The solver can apply a large impulse in a single fixed step. The chest
// follows first, the head and heavy brush catch up later. Separate filters
// prevent cuts on contact, without moving the actual physical root.
const balanceStates = new WeakMap()
function balance(actor) {
  const {
    time = 0,
    stagger = 0,
    recoil = 0,
    twist = 0,
    skid = 0,
    transfer = 0,
    contactWeight = 0,
    challenger = false,
    contactPoint,
    contactSide = 0,
  } = actor
  const load = challenger && contactPoint ? contactWeight : 0
  let pose = balanceStates.get(actor)
  const elapsed = time - pose?.time
  if (!pose || elapsed < 0 || elapsed > 0.3) {
    pose = { pads: {} }
    balanceStates.set(actor, pose)
  }
  if (pose.time === time) return pose
  const dt = pose.time == null ? Infinity : elapsed
  function follow(key, value, rate) {
    pose[key] = mix(pose[key] ?? value, value, 1 - Math.exp(-dt * rate))
  }
  follow('stagger', stagger, 17)
  follow('recoil', recoil, 33)
  follow('headLag', recoil, 7)
  follow('skid', skid, 21)
  follow('transfer', transfer, 17)
  follow('twist', twist, 20)
  follow('tailLag', twist, 5)
  follow('load', load, 35)
  // Preserve gait phase through a reversal instead of momentarily resetting
  // the feet to their rest pose at zero forward velocity.
  follow('stance', Math.min(0.32, Math.abs(actor.speed ?? 0)), 12)
  if (load > 0) {
    pose.side = contactSide
    // Track the bib closely until contact. Keep the previous point during
    // release, as the solver may already be targeting the next encounter.
    const rate = pose.load < 0.05 ? Infinity : 52
    for (const axis of ['x', 'y', 'z']) follow(axis, contactPoint[axis], rate)
  }
  pose.time = time
  return pose
}

// A sudden change of traction can switch the desired foot from a
// running stride to a planted stance in one tick. Limit that recovery
// step in metres per second, without slowing ordinary stride motion.
function catchStep(state, key, point, speed) {
  const previous = state.pads[key]
  if (previous) {
    const d = Math.hypot(point[0] - previous[0], point[1] - previous[1], point[2] - previous[2])
    const step = speed * (state.time - previous[3])
    if (d > step) for (let i = 0; i < 3; i++) point[i] = mix(previous[i], point[i], step / d)
  }
  state.pads[key] = [...point, state.time]
}

// The bite has one world-space anchor. The two foxes can face different
// directions, slip independently, and be at different heights during a turn.
// In the body's own metres: a pack fox (actor.size 4, spar-physics.js packFox) is drawn at 4 times the sparring
// fox, so a world offset is divided by its size. No hold is longer than the neck and a foreleg: a point further
// off (a stale or missing grabPoint) is brought in to that reach, never drawn as a limb metres long.
const BITE_REACH = 0.8
function localBite(actor) {
  const k = 1 / (actor.size ?? 1)
  const dx = actor.grabPoint.x - actor.position.x
  const dz = actor.grabPoint.z - actor.position.z
  const c = Math.cos(actor.yaw),
    s = Math.sin(actor.yaw)
  const p = new Vector3(c * dx - s * dz, actor.grabPoint.y - actor.position.y, s * dx + c * dz).multiplyScalar(k)
  return p.length() > BITE_REACH ? p.setLength(BITE_REACH) : p
}
function blend(point, x, y, z, amount) {
  point[0] = mix(point[0], x, amount)
  point[1] = mix(point[1], y, amount)
  point[2] = mix(point[2], z, amount)
}

function holdJaw(out, target, grip, swing, side) {
  const { headTurn, neck } = out
  const pitch = clamp(21 - (target.y - 0.21) * 145, -14, 34)
  const yaw = clamp((Math.atan2(target.x, target.z - 0.16) * 180) / Math.PI, -48, 48)
  // Roll the skull across the carpus. The jaw opens on approach, then
  // compresses to the diameter of the held wrist between the canines.
  const tilt = side * (32 + 21 * swing)
  blend(headTurn, pitch, yaw, tilt, grip)
  const rad = Math.PI / 180
  const rotation = new Euler(pitch * rad, yaw * rad, tilt * rad, 'YXZ')
  const offset = new Vector3(0, -0.06, 0.136).applyEuler(rotation)
  blend(neck, target.x - offset.x, target.y - offset.y, target.z - offset.z, grip)
  // One unit of jaw travel in the Lucid graph opens it by 32 degrees.
  out.jaw = mix(out.jaw, 1.44 + 0.23 * (1 - grip), Math.min(1, 2.5 * grip))
}

// Pin the captured wrist rather than the tip of the paw. The paw can
// hang free below the muzzle. Reconstruct the elbow in 3D because a
// lateral pull takes the forearm out of the normal sagittal gait plane.
function heldForeleg(out, side, sign, point, caught, swing) {
  const p = out[side + 'ForePaw'],
    w = out[side + 'Wrist']
  const x = sign * point.x - 0.059,
    y = point.y - 0.077,
    z = point.z - 0.189
  blend(w, x, y, z, caught)
  blend(p, x + 0.012, Math.max(0, y + 0.005), z + 0.014 * swing, caught)
  const shoulder = out[side + 'Shoulder']
  const a = new Vector3(0.066 + shoulder[0], 0.337 + shoulder[1], 0.182 + shoulder[2])
  const axis = new Vector3(sign * point.x, point.y, point.z).sub(a)
  const upper = Math.hypot(0.121, 0.059),
    lower = Math.hypot(0.139, 0.066)
  const distance = axis.length()
  const d = clamp(distance, 0.045, upper + lower - 0.003)
  if (distance < 1e-4) axis.set(0, -1, 0)
  // A small forward slide of the shoulder blade takes up extension.
  const slide = clamp(distance - d, 0, 0.055)
  axis.normalize()
  a.addScaledVector(axis, slide)
  for (let i = 0; i < 3; i++) shoulder[i] += axis.getComponent(i) * slide * caught
  const run = (d * d + upper * upper - lower * lower) / (2 * d)
  const pole = new Vector3(0.34, -0.35, -1)
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  a.addScaledVector(axis, run).addScaledVector(pole, Math.sqrt(Math.max(0, upper ** 2 - run ** 2)))
  blend(out[side + 'Elbow'], a.x - 0.068, a.y - 0.216, a.z - 0.123, caught)
}

// Across a turn the feet must step around the hips even when the centre
// hardly moves. Counter-rotate each planted pad by the remaining angle
// to mid-stance. Eight cycles per revolution keep the angle wrap seamless.
function pivotStep(pad, actor, sign, fore, grip, swing, grabSide) {
  const omega = actor.turnSpeed ?? 0
  const strength = swing * clamp((Math.abs(omega) - 0.35) / 1.2)
  const x = fore ? 0.107 + 0.017 * sign * grabSide : 0.123
  const z = fore ? 0.246 - 0.054 * sign * grabSide * swing : -0.269 + 0.036 * sign * grabSide * swing
  const stride = Math.PI / 4
  const step = actor.yaw / stride + (sign > 0 ? 0.5 : 0) + (fore ? 0 : 0.5)
  const phase = step - Math.floor(step)
  const up = clamp((phase - 0.58) / 0.42)
  const arc = strength * stride * (0.29 - phase + up * up * (3 - 2 * up))
  const c = Math.cos(arc),
    s = Math.sin(arc)
  // Predict the small translation of the body during mid-stance too.
  const dt = clamp(arc / (omega || 1), -0.06, 0.06)
  const dx = dt * (actor.velocity?.x ?? 0),
    dz = dt * (actor.velocity?.z ?? 0)
  const sideways = dx * Math.cos(actor.yaw) - dz * Math.sin(actor.yaw)
  const forward = dx * Math.sin(actor.yaw) + dz * Math.cos(actor.yaw)
  const lift = strength * 0.056 * Math.sin(Math.PI * up) ** 2
  const lateral = x * c + sign * (z * s + sideways)
  blend(
    pad,
    Math.max(0.042, lateral) - (fore ? 0.059 : 0.062),
    lift,
    z * c - sign * x * s + forward - (fore ? 0.21 : -0.215),
    grip,
  )
}

export function sparPose(actor, params = {}) {
  const {
    time = 0,
    speed = 0,
    alert = 0,
    crouch = 0,
    rear = 0,
    reach = 0,
    brace = 0,
    leap = 0,
    ears = 0,
    tail = 0,
    drive = 0,
    lean = 0,
    jaw = 0,
    pawL = 0,
    pawR = 0,
    seed = 1337,
    contactSide = 0,
    challenger = true,
  } = actor
  const reaction = balance(actor)
  let { grip = 0, caught = 0, grabSide = 1, swing = 0 } = actor
  // Release the physical constraint immediately. Recover from each animal's
  // last *local* posture, so neither follows a pin left behind in the air.
  if ((grip || caught) && actor.grabPoint) {
    reaction.hold = { point: localBite(actor), time, grip, caught, grabSide, swing }
  } else if (reaction.hold) {
    const held = reaction.hold
    const free = clamp((time - held.time) / 0.108)
    const weight = 1 - free * free * (3 - 2 * free)
    grip = held.grip * weight
    caught = held.caught * weight
    grabSide = held.grabSide
    swing = held.swing
    if (!weight) reaction.hold = null
  }
  const bite = reaction.hold?.point
  const tumble = (actor.tumble ?? 0) * (1 - caught)
  const { stagger, recoil, twist, skid, transfer, headLag, tailLag, load } = reaction
  const impact = clamp(0.65 * brace + 0.8 * recoil + 0.53 * stagger)
  const brake = Math.max(0, transfer)
  const launch = Math.max(0, -transfer)
  const lunge = challenger ? clamp(0.73 * reach + 0.45 * load) : 0
  const drag = clamp(skid + 0.37 * stagger)
  const mass = params.mass ?? actor.mass ?? 6
  const pace = Math.sqrt(6 / mass)
  const t = time * pace
  // Independent phase for respiration and blinking. The original stride
  // still uses distance travelled, so a head twitch cannot move a pad.
  const phase = perlin(0, seed) * 1.8 + 2
  const scan = 0.22 * Math.tanh(3.8 * perlin(t * 1.6, seed + 1)) * (1 - 0.76 * Math.max(load, impact))
  // Sliding speed is not walking speed. Passive motion should drag planted
  // paws instead of driving a tidy, fast reverse trot.
  const out = foxPose({
    ...actor,
    time: time + phase,
    speed: (reaction.stance + Math.max(0, Math.abs(speed) - 0.32)) * (1 - drag) ** 2,
    look: (actor.look ?? 0) + scan,
  })
  const shift = perlin(t * 0.8, seed + 2)
  const turn = perlin(t * 0.67, seed + 3)
  const { pelvis, chest, neck } = out
  const effort = clamp(
    0.62 * drive +
      0.58 * brace +
      0.39 * leap +
      0.3 * rear +
      0.23 * reach +
      0.26 * crouch +
      0.21 * brake +
      Math.abs(speed) * 0.08 * (1 - skid),
  )
  out.flex = clamp(effort * Math.sqrt(params.strength ?? 1))
  out.hackles = clamp(0.42 * alert + 0.39 * drive + 0.27 * ears + 0.37 * brace)
  out.jaw = clamp(jaw)
  out.breathe += out.flex * 0.8 * Math.sin(11 * t + phase)
  // Fore/aft weight transfer compresses the loaded end of the spine.
  // On impact the shoulders give way before the haunches and the body
  // yaws across the line of travel. Cap the fold above the ground.
  const hipDrop = 0.057 * crouch + 0.071 * stagger + 0.044 * launch + 0.021 * skid
  pelvis[0] += 0.021 * lean - 0.009 * shift - 0.049 * twist
  pelvis[1] = Math.max(-0.127, pelvis[1] + 0.018 * rear + 0.017 * leap + 0.019 * brake - hipDrop)
  pelvis[2] -= 0.021 * brace + 0.024 * lunge + 0.062 * skid
  chest[0] += 0.055 * lean + 0.017 * shift + contactSide * load * 0.021 + 0.072 * twist
  chest[1] = Math.max(
    -0.156,
    chest[1] +
      0.055 * rear +
      0.014 * leap -
      0.094 * crouch -
      0.037 * lunge -
      0.017 * brace -
      0.101 * stagger -
      0.052 * brake +
      0.029 * launch +
      0.027 * recoil,
  )
  chest[2] += 0.075 * lunge - 0.015 * brace - 0.062 * recoil - 0.019 * stagger + 0.025 * brake
  if (bite && grip) {
    // The pulling fox spreads its feet, loads the hips and lifts from
    // the shoulder. Its weight shifts over the side away from the turn.
    blend(chest, 0.46 * bite.x, clamp(bite.y - 0.312, -0.113, 0.023), 0.051, grip)
    blend(pelvis, -0.036 * grabSide * swing, -0.045 - 0.034 * swing, -0.038, grip)
  }
  if (bite && caught) {
    blend(chest, 0.32 * bite.x, clamp(bite.y - 0.21, -0.056, 0.074), 0.032, caught)
    blend(pelvis, -0.05 * grabSide * swing, -0.063, -0.062, caught)
  }
  if (tumble) {
    blend(chest, -0.017 * grabSide, -0.053, -0.012, tumble)
    blend(pelvis, 0.023 * grabSide, -0.038, 0.024, tumble)
  }
  out.spinePitch = (-Math.atan2(chest[1] - pelvis[1], 0.305 + chest[2] - pelvis[2]) * 180) / Math.PI
  out.tissue = tissueMotion(
    actor,
    params.fat ?? 1,
    (actor.position?.y ?? 0) + 0.5 * (pelvis[1] + chest[1]),
  )
  // Recoil pulls the muzzle up and back. A slower response then pitches
  // the head down into the recovery as the feet catch up.
  neck[0] += 0.076 * lean + 0.028 * shift - contactSide * load * 0.038 + 0.113 * twist
  neck[1] = Math.max(
    0.204,
    neck[1] +
      0.053 * rear -
      0.141 * crouch -
      0.027 * brace +
      0.018 * leap -
      0.081 * lunge +
      0.012 * turn -
      0.166 * stagger -
      0.067 * brake +
      0.042 * launch +
      0.051 * recoil -
      0.046 * headLag,
  )
  neck[2] += 0.087 * lunge - 0.013 * brace - 0.106 * recoil - 0.041 * stagger + 0.047 * headLag
  out.headTurn[0] +=
    6 * rear -
    8 * crouch +
    5 * brace -
    5 * jaw +
    9 * turn +
    7 * load -
    39 * recoil +
    30 * headLag +
    12 * brake
  out.headTurn[1] += 26 * twist - 12 * contactSide * load
  out.headTurn[2] += -14 * lean + 12 * perlin(t * 1.3, seed + 4) + 9 * contactSide * load - 32 * twist
  // At close range tuck to the outside of the other's muzzle. Each fox
  // sees the contact normal reversed, so the same local side puts their
  // heads in opposite lanes. Limit the adjustment to the neck's reach.
  const towards = actor.midpoint
  if (towards && contactSide) {
    const d = Math.hypot(towards.x, towards.z)
    if (d > 0 && d < 0.596) {
      const x = towards.x / d,
        z = towards.z / d
      const lane = challenger ? -contactSide : contactSide
      const u = clamp((0.596 - d) / 0.14)
      const close = u * u * (3 - 2 * u)
      const error = 0.119 * lane - (neck[0] * z - neck[2] * x)
      const sidestep = clamp(error, -0.148, 0.148) * close
      neck[0] += sidestep * z
      neck[2] -= sidestep * x + close * (challenger ? 0.027 : 0.034)
      neck[1] += close * (challenger ? 0.038 : -0.052)
      const yaw = (Math.atan2(x, z) * 180) / Math.PI
      const deflect = clamp(yaw + lane * (challenger ? 1 : 18) - out.headTurn[1], -36, 36)
      out.headTurn[1] += close * deflect * 0.78
      out.headTurn[0] += close * (challenger ? 12 : -7)
    }
  }
  out.blink = Math.max(out.blink, 0.56 * brace, clamp(1.4 * recoil))
  if (bite && grip) holdJaw(out, bite, grip, swing, grabSide)
  if (caught) {
    // Pull the head back and away from the trapped limb as the shoulders
    // follow it. The free paw and the head jerk on different time scales.
    blend(
      neck,
      -0.091 * grabSide,
      0.494 + chest[1] + 0.023 * Math.sin(19 * t),
      0.296 - 0.046 * swing,
      caught,
    )
    blend(
      out.headTurn,
      -22 - 16 * swing,
      -grabSide * (26 + 11 * Math.sin(16 * t)),
      28 * grabSide,
      caught,
    )
    out.jaw = mix(out.jaw, 1.32 + 0.2 * Math.sin(23 * t), caught)
  }
  if (tumble) {
    blend(neck, -0.032 * grabSide, 0.334, 0.283, tumble)
    blend(out.headTurn, 14, -21 * grabSide, 24 * grabSide, tumble)
    out.blink = Math.max(out.blink, tumble)
  }

  for (const [side, sign, lift] of [
    ['left', 1, pawL],
    ['right', -1, pawR],
  ]) {
    const get = (name) => out[side + name]
    const ear = get('Ear')
    const twitch = perlin(4.1 * t, seed + 7 + sign) * (1 - 0.72 * ears)
    ear[0] = mix(ear[0], -60, Math.max(ears, impact)) + 15 * twitch + 19 * (headLag - recoil)
    ear[1] += sign * (6 * lean + 3 * drive) + 27 * twitch
    ear[2] -= 22 * ears + 9 * brace
    ear[0] = mix(ear[0], -65 + 6 * twitch, Math.max(grip, caught, tumble))
    const shoulder = get('Shoulder'),
      hip = get('Hip')
    const fore = get('ForePaw'),
      hind = get('HindPaw')
    const pressing = sign === reaction.side ? load : 0
    const support = challenger && contactSide && contactSide !== sign ? lunge : 0
    const liftSignal = lift * (challenger ? 1 - 0.82 * support : 0.14 * (1 - impact))
    const arm = clamp(Math.max(liftSignal, pressing, 0.65 * leap))
    const roll = sign * (0.014 * turn + 0.016 * contactSide * load - 0.042 * twist)
    shoulder[0] = sign * chest[0] + 0.008 * brace
    shoulder[1] = Math.max(-0.175, chest[1] + 0.017 * liftSignal + roll)
    shoulder[2] += chest[2] + 0.036 * liftSignal + 0.018 * pressing + roll
    hip[0] = sign * pelvis[0]
    hip[1] = pelvis[1] + 0.018 * sign * twist
    hip[2] += pelvis[2] + 0.024 * sign * twist
    out[side + 'ForeFlex'] = clamp(
      out.flex * 0.65 + liftSignal * 0.48 + 0.21 * sign * lean + 0.28 * pressing + 0.27 * brake,
    )
    const muscles = actor.muscles
    const press = muscles?.[side] ?? 0
    out[side + 'HindFlex'] = clamp(
      out.flex * 0.6 + 0.21 * rear + 0.13 * sign * lean + 0.27 * press + 0.31 * (muscles?.extensor ?? 0),
    )
    // The challenger reaches low and forward with a single shoulder.
    // The partner spreads its feet, catching the fall with one loaded side
    // while the other takes short recovery steps before getting traction.
    const scramble = stagger * (1 - skid) * Math.max(0, sign * Math.sin(19 * t + phase)) ** 3
    const splay = 0.02 * brace + 0.041 * stagger + 0.027 * skid + 0.016 * brake
    fore[0] = mix(fore[0] + splay + 0.057 * sign * twist, 0.018 + 0.049 * sign * lean, arm)
    fore[1] = mix(
      fore[1] * (1 - clamp(impact + support + drag)) + 0.026 * scramble,
      0.153 + 0.078 * rear + 0.067 * liftSignal - 0.05 * crouch,
      arm,
    )
    fore[2] = mix(
      fore[2] + 0.072 * brake + 0.081 * skid + 0.039 * stagger + 0.055 * sign * twist,
      0.142 + 0.121 * reach + 0.07 * liftSignal - 0.019 * brace,
      arm,
    )
    if (pressing) {
      // An oblique pass can take the target past the opposite shoulder.
      // Reach across the chest only as far as the carpus can extend.
      const lateral = clamp(sign * reaction.x - 0.059, shoulder[0] - 0.16, shoulder[0] + 0.21)
      fore[0] = mix(fore[0], lateral, pressing)
      fore[1] = mix(fore[1], Math.max(0, reaction.y - 0.017), pressing)
      fore[2] = mix(fore[2], reaction.z - 0.21, pressing)
    }
    // Limit extension in the horizontal plane, leaving planted pads on
    // the ground. The reach includes a small forward slide of the scapula.
    const dx = fore[0] - 0.007 - shoulder[0]
    const dyPaw = fore[1] - 0.32 - shoulder[1]
    const dz = fore[2] + 0.028 - shoulder[2]
    const reachLimit = Math.sqrt(Math.max(0.007, 0.36 ** 2 - dyPaw ** 2))
    const scale = reachLimit / Math.hypot(dx, dz)
    if (scale < 1) {
      fore[0] -= dx * (1 - scale)
      fore[2] -= dz * (1 - scale)
    }
    hind[0] += 0.026 * brace + 0.046 * stagger - 0.032 * sign * twist
    hind[1] = hind[1] * (1 - drag) + 0.105 * leap + 0.018 * scramble
    hind[2] +=
      0.066 * leap - 0.039 * brace - 0.061 * lunge - 0.059 * launch - 0.029 * sign * twist + 0.064 * skid
    if (grip) {
      pivotStep(fore, actor, sign, true, grip, swing, grabSide)
      pivotStep(hind, actor, sign, false, grip, swing, grabSide)
    }
    if (caught) {
      if (sign !== grabSide) {
        const swipe = 0.5 + 0.5 * Math.sin(21 * t + phase)
        blend(fore, 0.054, 0.018 + swipe * 0.164, 0.035 + 0.13 * swipe, caught)
      }
      blend(hind, 0.058, 0.026 * (1 + sign * Math.sin(18 * t)), -0.14 + 0.06 * sign * swing, caught)
    }
    if (tumble) {
      const kick = sign * Math.sin(24 * t + phase)
      blend(fore, 0.021, 0.142 + 0.054 * kick, 0.062 + 0.081 * kick, tumble)
      blend(hind, 0.017, 0.134 - 0.062 * kick, 0.084 - 0.086 * kick, tumble)
    }
    const recoverySpeed = clamp(2.2 * Math.abs(speed) * (1 - drag), 3.2, 5.6)
    catchStep(reaction, side + 'Fore', fore, recoverySpeed)
    catchStep(reaction, side + 'Hind', hind, recoverySpeed)
    const wrist = (out[side + 'Wrist'] = [
      fore[0],
      fore[1] * (1 - 0.13 * arm),
      fore[2] - 0.32 * fore[1] * (1 - arm) - 0.046 * arm,
    ])
    // As the paw rises past the shoulder, carry it forwards in an arc.
    // This keeps the two-link solve out of its folded singularity and
    // prevents elbows flipping through the chest on retreat.
    const dy = Math.abs(0.337 + shoulder[1] - (0.077 + wrist[1]))
    const clearance = 0.182 + shoulder[2] + 0.089 - 1.6 * dy
    const advance = Math.max(0, clearance - (0.189 + wrist[2]))
    wrist[2] += advance
    fore[2] += advance * (1 - pressing)
    const hock = (out[side + 'Hock'] = [
      hind[0],
      hind[1] * 0.72 - 0.035 * hind[2],
      0.87 * hind[2] - 0.24 * hind[1],
    ])
    out[side + 'Elbow'] = hinge([0.337, 0.182], [0.216, 0.123], [0.077, 0.189], shoulder, wrist, 1)
    out[side + 'Knee'] = hinge([0.34, -0.186], [0.233, -0.087], [0.133, -0.26], hip, hock, -1)
    // At maximum compression the folded joints and their fur cannot sink
    // through the floor. Spread the elbows under the loaded rib cage.
    get('Elbow')[0] += 0.026 * stagger
    get('Elbow')[1] = Math.max(-0.16, get('Elbow')[1])
    if (bite && caught && sign === grabSide) heldForeleg(out, side, sign, bite, caught, swing)
    // During a backward skid the foot may pass under the hip. Bound the
    // stifle below the pelvis so it folds forward instead of inverting.
    get('Knee')[1] = clamp(get('Knee')[1], -0.17, 0.34 + hip[1] - 0.233 - 0.025)
    get('Knee')[2] = Math.max(get('Knee')[2], -0.186 + hip[2] + 0.087 + 0.03)
  }

  // Redirect the original tail chain, preserving segment lengths. A high
  // brush counters a crouch or dodge without pulling its root off the hips.
  out.brush0 = [pelvis[0], 0.365 + pelvis[1], -0.215 + pelvis[2]]
  for (let i = 1; i <= 6; i++) {
    const end = out['brush' + i],
      prev = out['brush' + (i - 1)]
    const u = i / 6
    // Delay along the brush gives a travelling sweep, independent of the
    // partner's balance corrections. Heavier bodies countersteer more slowly.
    const wave = t - 0.43 * u
    const yaw =
      0.13 * shift -
      0.68 * tailLag +
      u * (0.9 * perlin(1.2 * wave, seed + 11) - 0.54 * (actor.look ?? 0) - 0.94 * lean)
    const pitch =
      -0.84 +
      u * 0.94 +
      tail * (1.19 - 0.48 * u) +
      0.36 * perlin(1.68 * wave, seed + 12) +
      0.14 * alert +
      0.09 * load +
      0.28 * brake -
      0.34 * stagger
    end[0] = prev[0] + 0.089 * Math.cos(pitch) * Math.sin(yaw)
    end[1] = Math.max(0.119, prev[1] + 0.089 * Math.sin(pitch))
    end[2] = prev[2] - 0.089 * Math.cos(pitch) * Math.cos(yaw)
  }
  return out
}
