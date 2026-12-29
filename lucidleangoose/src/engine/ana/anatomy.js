// The body of Ana as data for the Anatomy panel (src/anatomy-panel.js): links, joints with limits and angles, muscles with activation and force.
// Only values that the running simulation has: the places and turns of the links, the activation of each muscle and, where the solver of the task gives it,
// the load of each muscle. Masses, limits and strongest forces: anatomy-table.json, written by rummage/examples/anatomy.rs. Record: docs/people-body/head-tree.md.
import { Object3D } from 'three'
import table from './anatomy-table.json' with { type: 'json' }
import { JAW } from '../../../docs/studies/faces/face.js'
import { FACE_MUSCLES } from './face-muscle-list.js'
import { activationOf } from './face-muscles-data.js'
import { registerAnatomy } from '../characters/anatomy-xray.js'

const PLACE = ['', '', ...Array(6).fill('Right '), 'Left ', 'Left ', ...Array(3).fill('Right '), ...Array(3).fill('Left '), '']
const BONES = ['Pelvis', 'Spine and chest', 'upper arm', 'forearm', 'palm', 'index finger', 'middle, ring and little fingers', 'thumb', 'upper arm', 'forearm and hand', 'thigh', 'lower leg', 'foot', 'thigh', 'lower leg', 'foot', 'Neck and head']
// Where a link ends, in its own frame, when no other link starts there.
const ENDS = { 0: [0, 0.12, 0], 1: [0, 0.36, 0], 4: [0, -0.08, 0], 5: [0, -0.07, 0], 6: [0, -0.07, 0], 7: [0, -0.06, 0], 9: [0, -0.4, 0], 12: [0.15, -0.06, 0], 15: [0.15, -0.06, 0], 16: [0, 0.2, 0] }, NEXT = { 2: 3, 3: 4, 8: 9, 10: 11, 11: 12, 13: 14, 14: 15 }
const OTHER = [['flexion', 'extension'], ['side bend right', 'side bend left'], ['twist left', 'twist right'], ['abduction', 'adduction'], ['rotation in', 'rotation out'], ['pronation', 'supination'], ['to thumb side', 'to little finger side'], ['toes up', 'toes down'], ['sole in', 'sole out']]
const back = (name) => { const [a, b] = OTHER.find(([x]) => name.includes(x)); return name.replace(a, b) }
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), named = (b, name) => cap((PLACE[b] + name).toLowerCase()), fixed = (v) => v.map((x) => +x.toFixed(4))
const FINGERS = [10, 11, 12]

/** Angles of up to three hinges in a row, about the axes, from the turn R of a link against its parent. lim: ranges, to choose between the two solutions. */
export function hingeAngles(R, axes, signs, lim) {
  const [i, j] = axes, k = axes[2] ?? (axes.length === 1 ? (i + 2) % 3 : 3 - i - j), J = axes.length === 1 ? (i + 1) % 3 : j, e = (J - i + 3) % 3 === 1 ? 1 : -1
  const b = Math.asin(Math.max(-1, Math.min(1, e * R[i][k]))), a = Math.atan2(-e * R[J][k], R[k][k]), c = Math.atan2(-e * R[i][J], R[i][i]), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x))
  const past = (q) => q.reduce((s, x, n) => s + Math.max(0, lim[n][0] - x, x - lim[n][1]), 0), take = (v) => axes.map((_, n) => v[n] * signs[n]), one = take([a, b, c]), two = take([a + Math.PI, Math.PI - b, c + Math.PI].map(wrap))
  return axes.length === 3 && past(two) < past(one) - 1e-6 ? two : one
}

/** The 25 pairs of the face and jaw: activation and force of the face physics (docs/studies/faces/face.js). They are drawn in the layer Muscles (face-muscles.js). place(p): a place of the head at rest in the world. */
export function faceMuscles(face, place) {
  const { muscles, a } = face.common, by = new Map(muscles.map((m) => [m.id, m])), A = face.person.hard
  return FACE_MUSCLES.flatMap(([, id, label]) => [0, 1].map((side) => {
    const m = by.get(id), k = face.at[id], ids = m.at ?? [], i = ids[ids.length >> 1], b = m.bone, activation = activationOf(face, id, side, JAW), fmax = JAW.force[id] ?? m.F
    const p = i !== undefined ? [0, 1, 2].map((r) => face.pos[3 * (side ? a.mirror[i] : i) + r]) : b ? A.map((r) => r[0] * (side ? -b[0] : b[0]) + r[1] * b[1] + r[2] * b[2] + r[3]) : /Lid|Palpebrae/.test(id) ? Array.from(face.eyes[side].at) : Array.from(face.condyle)
    const force = JAW.force[id] ? activation * fmax : face.force[2 * k + side]
    return { id: 'face-' + id + (side ? '-r' : '-l'), kind: 'muscle', name: (side ? 'Right ' : 'Left ') + label.charAt(0).toLowerCase() + label.slice(1), joint: JAW.force[id] || id === 'pterygoid' ? 'Jaw' : 'Face', at: fixed(place(p)), mark: [0, 1], drawn: false, why: 'in the layer Muscles of the body, not in this panel', activation: +activation.toFixed(4), force: +force.toFixed(3), fmax, force_share: +(force / fmax).toFixed(4) }
  }))
}
/** state: the running task (push.js, dance.js, bin.js, hands.js). point(link, place): a place of a link in the world, m. */
export function readAna(state, point, face = null) {
  const { links } = state, turn = (b) => [0, 1, 2].map((r) => Array.from(links.subarray(12 * b + 3 + 3 * r, 12 * b + 6 + 3 * r))), turns = table.links.map((_, b) => turn(b)), at = table.links.map((_, b) => fixed(point(b, [0, 0, 0])))
  const times = (A, B) => A.map((row) => [0, 1, 2].map((c) => row[0] * B[0][c] + row[1] * B[1][c] + row[2] * B[2][c])), col = (M, k) => M.map((r) => r[k]), flip = (M) => [0, 1, 2].map((r) => col(M, r))
  const hands = state.handAnatomy?.(point), real = !!state.real, end = (b) => (NEXT[b] ? at[NEXT[b]] : fixed(point(b, ENDS[b])))
  const bones = table.links.map(([, mass], b) => ({ id: 'link' + b, kind: 'bone', name: named(b, BONES[b]), a: at[b], b: end(b), length: +Math.hypot(...end(b).map((x, k) => x - at[b][k])).toFixed(3), mass })).filter((_, b) => hands ? b < 3 || b === 8 || b > 9 : !real || b < 4 || b > 7)
  const joints = [], muscles = [], { loads, network } = state
  table.links.forEach(([parent], b) => {
    const own = table.hinges.map((h, j) => [j, ...h]).filter((h) => h[2] === b && !(hands ? h[0] >= 7 && h[0] <= 12 : real && FINGERS.includes(h[0]))); if (!own.length) return
    const angles = hingeAngles(times(flip(turns[parent]), turns[b]), own.map((h) => h[3]), own.map((h) => h[4]), own.map((h) => h[5]))
    let R = turns[parent]
    own.forEach(([j, name, , axis, sign, lim, peak], n) => {
      const w = col(R, axis).map((x) => x * sign), rest = axis === 1 || b === 12 || b === 15 ? [1, 0, 0] : b === 1 || b === 16 ? [0, 1, 0] : [0, -1, 0], u = R.map((r) => r[0] * rest[0] + r[1] * rest[1] + r[2] * rest[2])
      const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], id = 'hinge' + j
      joints.push({ id, kind: 'joint', name: named(b, name), socket: 'hinge', at: at[b], plane: { u, v, offset: 0 }, reach: b > 3 && b < 8 ? 0.07 : b === 12 || b === 15 ? 0.14 : 0.2, angle: +angles[n].toFixed(4), rest: 0, lo: lim[0], hi: lim[1] })
      const c = Math.cos(angles[n] * sign), s = Math.sin(angles[n] * sign), T = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], p = (axis + 1) % 3, q = (axis + 2) % 3; T[p][p] = T[q][q] = c; T[p][q] = -s; T[q][p] = s; R = times(R, T)
      if (!real && !network) for (const m of [0, 1]) {
        const share = loads ? +loads[2 * j + m].toFixed(4) : null
        muscles.push({ id: 'muscle' + (2 * j + m), kind: 'muscle', name: 'Muscles for ' + named(b, m ? back(name) : name).toLowerCase(), joint: named(b, name), at: at[b], mark: [2 * n + m, 2 * own.length], drawn: false, why: 'at its joint. This model has no place for the ends of a muscle', activation: +state.muscles[2 * j + m].toFixed(4), force: share == null ? null : share * peak[m], fmax: peak[m], force_share: share })
      }
    })
  })
  if (network) network.paths.forEach((path, i) => {
    const site = path.points[0], joint = []
    for (const span of path.segments) for (let k = 0; k < span.count; k++) joint.push(table.hinges[span.first+k][0])
    const force = network.force[i], length = network.length[i] || path.slack
    muscles.push({ id: 'path' + i, kind: 'muscle', name: (path.side > 0 ? 'Right ' : 'Left ') + path.name,
      joint: joint.join(', '), at: fixed(point(site.body, site.at)), mark: [0, 1], drawn: false,
      sites: path.points.map(p => fixed(point(p.body, p.at))),
      why: 'SDF attachments and guide points. Dashed lines omit pulley curvature.', activation: network.activation[i],
      force, fmax: path.peak, force_share: force / path.peak, length, rest_length: path.slack,
      length_ratio: length / path.slack, speed: network.speed[i], attachments: path.points })
  })
  if (hands) {
    bones.push(...hands.bones)
    joints.push(...hands.joints)
    muscles.push(...hands.muscles)
  }
  if (face) muscles.push(...faceMuscles(face, (p) => point(16, p.map((v, k) => v - state.rest[16][k]))))
  const note = (face ? '50 muscles of face and jaw. ' : '') + (hands ? 'Both hands have live angles, coupled limits and tendon forces. Dashed routes are approximate. Distal lengths include pads.' : network ? '84 paths. Select a muscle to see its attachments. Length and force follow the displayed frame.' : real ? 'The task Hands holds the body still and gives no muscle state.' : 'Each muscle here is one pull for one motion of a joint, as the simulation has it. It has a force, but no line of action.' + (loads ? '' : ' The solver of this task does not give the forces.'))
  return { character: 'ana', name: 'Ana', height: 1.793, soft: 'cpu', time: null, frame: 'world: metres, +X forward, +Y up, +Z to her right', layers: real && !hands && !face ? ['bones', 'joints'] : ['bones', 'muscles', 'joints'], labels: { bones: 'Links', muscles: 'Muscles', joints: 'Joints' }, note, ...(state.work && { work: state.work }), bones, joints, muscles, tendons: [], fat: [] }
}

/** Puts Ana in world.anatomy. The panel draws lines over the picture; her own layers stay in the layer list. */
export const anaAnatomy = (world, ana) => registerAnatomy(world, { id: 'ana', name: 'Ana', height: 1.793, object: new Object3D(), overlay: true, read: () => readAna(ana.state, ana.point, ana.face?.head.face), skins: () => [], hideSkin() {}, soft: null })
