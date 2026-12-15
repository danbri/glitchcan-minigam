// The anatomy panel's state of a sparring fox or a pack fox (sparring.js): its skeleton read from the pose channels
// (spar-body.js sparPose) and the rest offsets of the field (public/wildlife/fox.json: a channel is an offset from
// the rest point the field adds it to; the brush and the neck are absolute). Pure. In the body's own frame, the
// sparring fox's metres: a pack fox (size 4) is that body drawn at 4 times (its group is scaled; the panel's overlay
// and inner parts are drawn in that group). No muscle simulation: bones and joints only.
// docs/agent-physics-20261215.md, section 5; docs/anatomy-panel-20261215.md.
import { Euler, Vector3 } from 'three'
import { boneOf, hingeOf, jointRates, rigState, sub } from '../engine/characters/anatomy-rig.js'

// rest points of the field (fox.json), left side (+x); the right side is its mirror
const REST = {
  Shoulder: [0.066, 0.337, 0.182],
  Elbow: [0.068, 0.216, 0.123],
  Wrist: [0.059, 0.077, 0.189],
  ForePaw: [0.059, 0.017, 0.21],
  Hip: [0.068, 0.34, -0.186],
  Knee: [0.076, 0.233, -0.087],
  Hock: [0.062, 0.133, -0.26],
  HindPaw: [0.062, 0.017, -0.215],
}
const PELVIS = [0, 0.34, -0.18],
  CHEST = [0, 0.337, 0.125],
  WITHERS = [0, 0.434, 0.178]
const at = (rest, ch = [0, 0, 0], mirror = 1) => [mirror * (rest[0] + ch[0]), rest[1] + ch[1], rest[2] + ch[2]]
const rad = Math.PI / 180

/**
 * The state for the anatomy panel: rigState of a fox from its channels, in the sparring fox's metres. size: the
 * drawn animal's length over the sparring fox's (a pack fox: 4; reported in extra); mass in kg (of the drawn
 * animal). memo: rateMemo() for joint rates.
 */
export function foxAnatomy(channels, { id, name, size = 1, time = 0, memo = null, mass = 6 } = {}) {
  const c = channels
  const bones = [],
    joints = []
  const pelvis = at(PELVIS, c.pelvis),
    chest = at(CHEST, c.chest),
    withers = at(WITHERS, c.chest),
    neck = c.neck
  // the skull: from the atlas to the muzzle, turned as the head is (spar-body.js holdJaw's frame)
  const turn = c.headTurn ?? [0, 0, 0]
  const nose = new Vector3(0, -0.03, 0.15).applyEuler(new Euler(turn[0] * rad, turn[1] * rad, turn[2] * rad, 'YXZ'))
  const muzzle = [c.neck[0] + nose.x, c.neck[1] + nose.y, c.neck[2] + nose.z]
  bones.push(boneOf('spine', 'Spine', pelvis, chest, 0.018, 0.016))
  bones.push(boneOf('neck', 'Neck', withers, neck, 0.014, 0.012))
  bones.push(boneOf('skull', 'Skull', neck, muzzle, 0.03, 0.012))
  for (const [side, m, label] of [
    ['left', 1, 'Left'],
    ['right', -1, 'Right'],
  ]) {
    const p = (part) => at(REST[part], c[side + part], m)
    const shoulder = p('Shoulder'),
      elbow = p('Elbow'),
      wrist = p('Wrist'),
      fore = p('ForePaw'),
      hip = p('Hip'),
      knee = p('Knee'),
      hock = p('Hock'),
      hind = p('HindPaw')
    bones.push(boneOf(side + '.humerus', label + ' humerus', shoulder, elbow, 0.009))
    bones.push(boneOf(side + '.radius', label + ' radius and ulna', elbow, wrist, 0.007))
    bones.push(boneOf(side + '.forefoot', label + ' forefoot', wrist, fore, 0.006))
    bones.push(boneOf(side + '.femur', label + ' femur', hip, knee, 0.01))
    bones.push(boneOf(side + '.tibia', label + ' tibia', knee, hock, 0.008))
    bones.push(boneOf(side + '.hindfoot', label + ' hind foot', hock, hind, 0.006))
    // the limits are a canid's, approximate (degrees of the child bone from the parent's line)
    const hinge = (id, nm, a, b, d, lo, hi) => joints.push(hingeOf({ id: side + '.' + id, name: label + ' ' + nm, at: b, parent: sub(b, a), child: sub(d, b), axis: [1, 0, 0], lo, hi, reach: 0.05 }))
    hinge('elbow', 'elbow', shoulder, elbow, wrist, -170, 20)
    hinge('carpus', 'carpus', elbow, wrist, fore, -30, 110)
    hinge('stifle', 'stifle (knee)', hip, knee, hock, -20, 150)
    hinge('hock', 'hock', knee, hock, hind, -150, 30)
  }
  // the brush: six vertebral segments from the hips
  for (let i = 1; i <= 6; i++) bones.push(boneOf('brush.' + i, 'Tail ' + i, c['brush' + (i - 1)], c['brush' + i], 0.008 - 0.0008 * i))
  if (memo) jointRates(joints, memo, time)
  return rigState({
    id,
    name,
    height: 0.4,
    time,
    bones,
    joints,
    layers: ['bones', 'joints'],
    frame: 'body: metres of the sparring fox, +Y up, +Z forward; the drawn animal is size times this',
    extra: { mass_kg: +mass.toFixed(1), size, shoulder_m: +(0.4 * size).toFixed(2) },
    note: 'Bones and joints from the pose channels; no muscle simulation. Joint limits are approximate.',
  })
}
