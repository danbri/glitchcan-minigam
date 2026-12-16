// A person of the crowd for the anatomy panel and get_anatomy (docs/anatomy-panel-20261215.md, "More
// characters"): the skeleton of the shared gait (gait.js JOINTS, BONES) and its joints with human limits. Only for
// the near level (full pose; system.js), one person at a time: the provider follows the near person largest on
// screen. The near people's limbs move on the shared anatomy (person-body.js: bones, these limits, Hill muscles); the
// panel shows bones and joints. Pure: no DOM.
import { BONES, J, JOINTS } from './gait.js'
import { panelLimits } from './biped.js'
import { boneOf, cross, hingeOf, jointRates, rigState, sub } from './anatomy-rig.js'

/**
 * Joint limits (degrees) of the people (biped.js BIPED.ranges, the one table), from the usual ranges of motion of adults, with the signs of hingeOf's
 * axes in the person's frame (+X their left): hip and shoulder about +X, negative forward; knee positive as it
 * bends; ankle the foot's angle to the shin (about -90 standing, plantar flexion more negative); elbow in its own
 * plane of bend; neck about +X, positive as the head nods forward. Walk, sit, talk and browse poses stay inside
 * (sampled: hip -94..26, knee 16..100, ankle -140..-65, shoulder -39..67 (the swing back of a brisk walk), elbow
 * 5..118, neck -13..7; tests/anatomy-providers.test.js checks it).
 */
export const PERSON_LIMITS = Object.freeze(panelLimits())
const NAMES = { pelvis: 'Pelvis', chest: 'Chest', neck: 'Neck', head: 'Head', Shoulder: 'shoulder', Elbow: 'elbow', Wrist: 'wrist', Hip: 'hip', Knee: 'knee', Ankle: 'ankle', Toe: 'toe' }
const jointName = (n) => (n.length > 1 && (n[0] === 'l' || n[0] === 'r') && n[1] === n[1].toUpperCase() ? (n[0] === 'l' ? 'Left ' : 'Right ') + NAMES[n.slice(1)] : NAMES[n] ?? n)
const BONE_NAMES = ['Spine', 'Neck', 'Left upper arm', 'Left forearm', 'Right upper arm', 'Right forearm', 'Left thigh', 'Left shin', 'Right thigh', 'Right shin', 'Left foot', 'Right foot', 'Shoulder girdle', 'Pelvis']

/**
 * The anatomy of person p (system.js people: p.pose is the local pose, metres, +Y up from the ground under them,
 * +Z forward) now. memo: anatomy-rig.js rateMemo() for joint speeds.
 */
export function personAnatomy(p, { memo, time = 0, id = 'crowd', name = 'Nearest person' } = {}) {
  const L = p.pose
  const at = (j) => [L[j * 3], L[j * 3 + 1], L[j * 3 + 2]]
  const H = p.body?.H ?? 1.7
  const X = [1, 0, 0]
  const bones = BONES.map(([a, b, r], k) => boneOf(JOINTS[a] + '-' + JOINTS[b], BONE_NAMES[k] ?? JOINTS[a] + ' to ' + JOINTS[b], at(a), at(b), Math.max(0.012, r * H * 0.45), Math.max(0.01, r * H * 0.4), 1900))
  const down = [0, -1, 0]
  const P = PERSON_LIMITS
  const joints = []
  const hinge = (jn, parent, child, axis, lim, socket = 'hinge') => joints.push(hingeOf({ id: jn, name: jointName(jn), at: at(J[jn]), parent, child, axis, lo: lim[0], hi: lim[1], reach: 0.12 * H, socket }))
  for (const s of ['l', 'r']) {
    const hip = at(J[s + 'Hip']),
      knee = at(J[s + 'Knee']),
      ankle = at(J[s + 'Ankle']),
      toe = at(J[s + 'Toe'])
    hinge(s + 'Hip', down, sub(knee, hip), X, P.hip, 'ball')
    hinge(s + 'Knee', sub(knee, hip), sub(ankle, knee), X, P.knee)
    hinge(s + 'Ankle', sub(ankle, knee), sub(toe, ankle), X, P.ankle)
    const sh = at(J[s + 'Shoulder']),
      el = at(J[s + 'Elbow']),
      wr = at(J[s + 'Wrist'])
    hinge(s + 'Shoulder', down, sub(el, sh), X, P.shoulder, 'ball')
    // the elbow bends in its own plane (the axis normal to the upper arm and the forearm)
    const up = sub(el, sh),
      fore = sub(wr, el)
    const n = cross(up, fore)
    hinge(s + 'Elbow', up, fore, Math.hypot(...n) > 1e-6 ? n : X, P.elbow)
  }
  hinge('neck', sub(at(J.neck), at(J.chest)), sub(at(J.head), at(J.neck)), X, P.neck, 'ball')
  if (memo) jointRates(joints, memo, time)
  return rigState({
    id,
    name,
    height: H,
    time,
    bones,
    joints,
    layers: ['bones', 'joints'],
    frame: 'the person: metres, +Y up from the ground under them, +Z forward, +X their left',
    note: 'The near people move on the shared anatomy (person-body.js: Hill muscles track the gait planner\'s goals within these limits); the panel shows the skeleton and joints, for the near level only.',
    extra: { person: p.id ?? null, label: p.label ?? null, activity: p.activity ?? null, level: p.lod ?? null },
  })
}
