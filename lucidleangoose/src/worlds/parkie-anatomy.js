// Parkie's anatomy for the anatomy panel and get_anatomy (docs/anatomy-panel-20261215.md, "More characters"):
// its steel skeleton from the pose (parkie-pose.js), the joints with their limits (JOINT_LIMITS), the actuators
// (rams across the powered joints, shown as muscles with a state) and the limp. Parkie is kinematic: an
// actuator's activation is its joint's speed as a share of the rated speed, plus a holding share where the joint
// carries the cabinet; its force is the activation times the rated force. Pure: no DOM.
import { BONES, CASTER_R, JOINT_LIMITS, limpOf, parkiePose, rotateXYZ } from './parkie-pose.js'
import { STEEL, actuatorOf, add, boneOf, hingeOf, jointRates, len, lerp3, rateMemo, rigState, scale, sub } from '../engine/characters/anatomy-rig.js'

/** Rated speed (rad/s) and force (N) of each actuator; hold: the share it spends holding the cabinet up. */
const RAMS = Object.freeze({
  hip: { speed: 4, fmax: 4200, hold: 0.25 },
  knee: { speed: 5, fmax: 4800, hold: 0.35 },
  roll: { speed: 1.5, fmax: 2600, hold: 0.15 },
  shoulder: { speed: 4, fmax: 1600, hold: 0.05 },
  elbow: { speed: 6, fmax: 1200, hold: 0.04 },
  caster: { speed: 3, fmax: 300, hold: 0 },
})

/** The skeleton and joints of a pose (parkiePose output), in the actor's frame. */
function skeleton(pose) {
  const X = rotateXYZ([1, 0, 0], pose.bodyTurn),
    Y = rotateXYZ([0, 1, 0], pose.bodyTurn),
    Z = rotateXYZ([0, 0, 1], pose.bodyTurn)
  const down = scale(Y, -1)
  const chest = lerp3(pose.paddleShoulder, pose.clawShoulder, 0.5)
  // the caster's axle: the wheel turns about its swivel (the cabinet's Y) by casterYaw
  const yaw = (pose.casterYaw * Math.PI) / 180
  const axle = add(scale(X, Math.cos(yaw)), scale(Z, -Math.sin(yaw)))
  const bones = [
    boneOf('cabinet', 'Cabinet frame', pose.pelvis, chest, 0.06, 0.05, STEEL),
    boneOf('pelvis', 'Pelvis beam', pose.hip, pose.strutTop, 0.035, 0.035, STEEL),
    boneOf('shoulders', 'Shoulder beam', pose.paddleShoulder, pose.clawShoulder, 0.03, 0.03, STEEL),
    boneOf('thigh', 'Thigh (good leg)', pose.hip, pose.knee, 0.045, 0.04, STEEL),
    boneOf('shank', 'Shank (good leg)', pose.knee, pose.ankle, 0.04, 0.035, STEEL),
    boneOf('strut.upper', 'Strut, upper (the bent leg)', pose.strutTop, pose.strutKnee, 0.035, 0.03, STEEL),
    boneOf('strut.lower', 'Strut, lower', pose.strutKnee, pose.caster, 0.03, 0.025, STEEL),
    boneOf('caster', 'Caster wheel', add(pose.caster, scale(axle, -0.025)), add(pose.caster, scale(axle, 0.025)), CASTER_R * 0.9, CASTER_R * 0.9, 1200),
  ]
  for (const [side, label] of [['paddle', 'paddle arm'], ['claw', 'claw arm']]) {
    bones.push(boneOf(side + '.upper', 'Upper ' + label, pose[side + 'Shoulder'], pose[side + 'Elbow'], 0.035, 0.03, STEEL))
    bones.push(boneOf(side + '.fore', 'Fore ' + label, pose[side + 'Elbow'], pose[side + 'Wrist'], 0.03, 0.026, STEEL))
  }
  const L = JOINT_LIMITS
  const joints = [
    hingeOf({ id: 'hip', name: 'Hip (good leg)', at: pose.hip, parent: down, child: sub(pose.knee, pose.hip), axis: X, lo: L.hip[0], hi: L.hip[1], reach: 0.5 * BONES.thigh, density: STEEL }),
    hingeOf({ id: 'knee', name: 'Knee (good leg)', at: pose.knee, parent: sub(pose.knee, pose.hip), child: sub(pose.ankle, pose.knee), axis: X, lo: L.knee[0], hi: L.knee[1], reach: 0.5 * BONES.shank, density: STEEL }),
    hingeOf({ id: 'roll', name: 'Cabinet roll (the limp)', at: pose.pelvis, parent: [0, 1, 0], child: Y, axis: Z, lo: L.roll[0], hi: L.roll[1], rest: -4, reach: 0.4, density: STEEL }),
    hingeOf({ id: 'caster', name: 'Caster swivel', at: pose.caster, parent: Z, child: add(scale(Z, Math.cos(yaw)), scale(X, Math.sin(yaw))), axis: Y, lo: L.caster[0], hi: L.caster[1], reach: 0.15, density: STEEL }),
  ]
  // the strut's bend is welded: a fixed joint at its knee, its limits the bend itself
  const strut = hingeOf({ id: 'strut', name: 'Strut bend (welded)', socket: 'fixed', at: pose.strutKnee, parent: sub(pose.strutKnee, pose.strutTop), child: sub(pose.caster, pose.strutKnee), lo: 0, hi: 0, reach: 0.12, density: STEEL })
  strut.lo = strut.hi = strut.rest = strut.angle
  joints.push(strut)
  for (const [side, label] of [['paddle', 'paddle arm'], ['claw', 'claw arm']]) {
    const s = pose[side + 'Shoulder'],
      e = pose[side + 'Elbow'],
      w = pose[side + 'Wrist']
    joints.push(hingeOf({ id: side + '.shoulder', name: 'Shoulder (' + label + ')', socket: 'ball', at: s, parent: down, child: sub(e, s), axis: X, lo: L.shoulder[0], hi: L.shoulder[1], reach: 0.5 * BONES.upper, density: STEEL }))
    joints.push(hingeOf({ id: side + '.elbow', name: 'Elbow (' + label + ')', at: e, parent: sub(e, s), child: sub(w, e), lo: L.elbow[0], hi: L.elbow[1], reach: 0.5 * BONES.fore, density: STEEL }))
  }
  return { bones, joints, chest }
}

// the rams: [joint id, actuator kind, parent end, child end] (points along the bones, set off in the bend's plane)
const RAM_OF = [
  ['hip', 'hip', 'pelvis', 'knee'],
  ['knee', 'knee', 'hip', 'ankle'],
  ['roll', 'roll', null, null],
  ['caster', 'caster', null, null],
  ['paddle.shoulder', 'shoulder', 'chest', 'paddleElbow'],
  ['paddle.elbow', 'elbow', 'paddleShoulder', 'paddleWrist'],
  ['claw.shoulder', 'shoulder', 'chest', 'clawElbow'],
  ['claw.elbow', 'elbow', 'clawShoulder', 'clawWrist'],
]
/** The ram across a joint: from 40 % along the parent side to 35 % along the child, 6 cm off on the bend's side. */
function ramEnds(j, pose, chest, from, to) {
  const at = j.at
  const parentEnd = from === 'chest' ? chest : pose[from]
  const childEnd = pose[to]
  const off = scale(j.plane.v, 0.06)
  return [add(lerp3(at, parentEnd, 0.4), off), add(lerp3(at, childEnd, 0.35), off)]
}

/** A Parkie unit's anatomy now. memo: rateMemo() kept by the caller (joint speeds); input: the mind's pose input. */
export function parkieAnatomy(input, { id = 'parkie', name = 'Parkie', time = 0, memo = rateMemo(), action = null } = {}) {
  const pose = parkiePose(input)
  const { bones, joints, chest } = skeleton(pose)
  jointRates(joints, memo, time)
  // the rest length of each ram, from the standing pose, once
  if (!memo.rest) {
    const still = parkiePose({})
    const sk = skeleton(still)
    memo.rest = new Map()
    for (const [jid, , from, to] of RAM_OF) {
      const j = sk.joints.find((x) => x.id === jid)
      if (from) memo.rest.set(jid, len(sub(...ramEnds(j, still, sk.chest, from, to))))
    }
  }
  const limp = limpOf(input.distance ?? 0, input.speed ?? 0)
  const muscles = []
  for (const [jid, kind, from, to] of RAM_OF) {
    const j = joints.find((x) => x.id === jid)
    const r = RAMS[kind]
    // holding: the leg's joints carry the cabinet while the good foot is planted; the roll while it swings
    const load = kind === 'hip' || kind === 'knee' ? (limp.stance ? 1 : 0.2) : kind === 'roll' ? 0.3 + 0.7 * limp.lurch : 1
    const activation = Math.min(1, Math.abs(j.rate) / r.speed + r.hold * load)
    j.torque = +(activation * r.fmax * 0.06).toPrecision(4)
    if (!from) {
      // a rotary drive (the roll, the swivel): no ram to draw, still listed with its state
      muscles.push({ id: jid + '.drive', kind: 'muscle', name: j.name + ' drive', joint: jid, drawn: false, drive: 'actuator', activation: +activation.toFixed(4), command: +activation.toFixed(4), force: +(activation * r.fmax).toPrecision(5), fmax: r.fmax, force_share: +activation.toFixed(4), length: 0, rest_length: 0, length_ratio: 1, fibre_ratio: 1, density: STEEL })
      continue
    }
    const [o, i] = ramEnds(j, pose, chest, from, to)
    muscles.push(actuatorOf({ id: jid + '.ram', name: j.name + ' ram', joint: jid, origin: o, insertion: i, activation, force: activation * r.fmax, fmax: r.fmax, rest: memo.rest.get(jid), thick: kind === 'hip' || kind === 'knee' ? 0.022 : 0.016, drive: 'actuator' }))
  }
  const roll = joints.find((x) => x.id === 'roll')
  return rigState({
    id,
    name,
    height: 2.05,
    time,
    bones,
    joints,
    muscles,
    labels: { muscles: 'Actuators' },
    layers: ['bones', 'muscles', 'joints'],
    note: 'Parkie is kinematic (parkie-pose.js): an actuator\'s activation is its joint\'s speed as a share of its rated speed plus a holding share; force = activation x rated force.',
    extra: {
      action,
      limp: {
        gait_phase: +limp.phase.toFixed(3),
        good_foot: limp.stance ? 'planted' : 'swinging',
        lurch: +limp.lurch.toFixed(3),
        weight_on: limp.stance ? 'good leg and strut' : 'strut and caster',
        cabinet_roll_deg: +((roll.angle * 180) / Math.PI).toFixed(1),
        pelvis_height_m: +pose.pelvis[1].toFixed(3),
        caster_swivel_deg: +pose.casterYaw.toFixed(1),
      },
    },
  })
}
