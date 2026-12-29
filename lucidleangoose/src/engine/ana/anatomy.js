// The body of Ana as data for the Anatomy panel (src/anatomy-panel.js): links, joints with limits and angles, muscles with activation and force.
// Only values that the running simulation has: the places and turns of the links, the activation of each muscle and, where the solver of the task gives it,
// the load of each muscle. Masses, limits and strongest forces: anatomy-table.json, written by rummage/examples/anatomy.rs. Record: docs/people-body/head-tree.md.
import { Object3D } from 'three'
import { EYE, mv, turn as rotate } from '../characters/muscle-body/vec.js'
import articulated from './hand-table.json' with { type: 'json' }
import table from './anatomy-table.json' with { type: 'json' }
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

/** state: the running task (push.js, dance.js, bin.js, hands.js). point(link, place): a place of a link in the world, m. */
export function readAna(state, point, soft = null) {
  const { links } = state, turn = (b) => [0, 1, 2].map((r) => Array.from(links.subarray(12 * b + 3 + 3 * r, 12 * b + 6 + 3 * r))), turns = table.links.map((_, b) => turn(b)), at = table.links.map((_, b) => fixed(point(b, [0, 0, 0])))
  const times = (A, B) => A.map((row) => [0, 1, 2].map((c) => row[0] * B[0][c] + row[1] * B[1][c] + row[2] * B[2][c])), col = (M, k) => M.map((r) => r[k]), flip = (M) => [0, 1, 2].map((r) => col(M, r))
  const hands = state.handAnatomy?.(point), real = !!state.real, end = (b) => (NEXT[b] ? at[NEXT[b]] : fixed(point(b, ENDS[b])))
  const bones = table.links.map(([, mass], b) => ({ id: 'link' + b, kind: 'bone', name: named(b, BONES[b]), a: at[b], b: end(b), length: +Math.hypot(...end(b).map((x, k) => x - at[b][k])).toFixed(3), mass })).filter((_, b) => hands ? b < 3 || b === 8 || b > 9 : !real || b < 4 || b > 7)
  const joints = [], muscles = [], { loads, network, massMotion, momentum } = state
  const measured = state.bodyJoints
  const hinges = measured || network?.paths.some(p => p.segments.some(s => s.child === 16 && s.count === 3))
    ? [...table.hinges, articulated.neckSide] : table.hinges
  table.links.forEach(([parent], b) => {
    const own = hinges.map((h, j) => [j, ...h]).filter((h) => h[2] === b && !(hands ? h[0] >= 7 && h[0] <= 12 : real && FINGERS.includes(h[0]))); if (!own.length) return
    if (measured) for (const row of own) row[5] = measured.subarray(3*row[0]+1, 3*row[0]+3)
    const frame = (b===2 || b===8) && hands?.girdles ? hands.girdles[b===2?0:1] : turns[parent]
    const angles = measured ? own.map(([j]) => measured[3*j]) : hingeAngles(times(flip(frame), turns[b]), own.map((h) => h[3]), own.map((h) => h[4]), own.map((h) => h[5]))
    let R = frame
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
  // Link 3 turns with the radius. Undo pronation at elbow attachments,
  // just as Row::section does for the non-rotating forearm frame.
  const ulna = hands && rotate(EYE, 1, -hands.joints[0].angle)
  if (network) network.paths.forEach((path, i) => {
    const site = path.points[0], joint = []
    for (const span of path.segments) for (let k = 0; k < span.count; k++) joint.push(hinges[span.first+k][0])
    const wound = path.segments.at(-1)?.radial
    if (wound) joint.push('forearm supination')
    const shoulder = hands?.girdles && [3,13].includes(path.segments[0].first)
    const trunk = shoulder && ['ribs','sternum'].includes(site.id)
    if (trunk) joint.push('clavicle elevation','scapular upward rotation')
    const attachment = p => {
      if (!shoulder || trunk || p!==site) return point(p.body,p.at)
      const side = path.side>0?0:1, upper=side?8:2
      const off=mv(hands.girdles[side], path.segments[0].a)
      return point(upper,[0,0,0]).map((x,k)=>x+off[k])
    }
    const force = network.force[i], length = network.length[i] || path.slack
    muscles.push({ id: 'path' + i, kind: 'muscle', name: (path.side > 0 ? 'Right ' : 'Left ') + path.name,
      joint: joint.join(', '), at: fixed(attachment(site)), mark: [0, 1], drawn: false,
      sites: path.points.map((p, i) => {
        if (!i) return fixed(attachment(p))
        const seg = path.segments[i - 1]
        // The approach is in the ulna frame but the distal biceps
        // insertion follows the rotating radius on each side.
        if (seg?.radial) return fixed(point(path.side > 0 ? 3 : 32, p.at))
        return fixed(point(p.body, ulna && seg?.ulna ? mv(ulna, p.at) : p.at))
      }),
      why: 'SDF attachments and guide points. Dashed lines omit pulley curvature.', activation: network.activation[i],
      force, fmax: path.peak, force_share: force / path.peak, length, rest_length: path.slack,
      length_ratio: length / path.slack, speed: network.speed[i], attachments: path.points })
  })
  if (hands) {
    // The static trunk includes both shoulders. Live ledger masses
    // already carry the per-person redistribution from attach_girdles.
    if (hands.girdles && !massMotion) bones[1].mass -= 2*(articulated.girdleMass+articulated.bladeMass)
    bones.push(...hands.bones)
    joints.push(...hands.joints)
    muscles.push(...hands.muscles)
  }
  if (massMotion) for (const b of bones) {
    const i = Number(b.id.replace(/^link/, ''))
    // Both forearm groups and short joint carriers keep their own
    // velocities and inertia in the ledger.
    b.links = ({ 3:[49,3], 9:[9,32], 17:[5,17], 20:[6,20], 29:[7,29] })[i] ?? [i]
    b.mass = b.links.reduce((m,j) => m + massMotion[j].mass, 0)
  }
  const note = hands && network
    ? `${network.paths.length} body paths and ${hands.muscles.length} additional muscle–tendon units. Forces follow the displayed frame. Dashed lines approximate the routes.`
    : hands ? 'Both hands have live angles, coupled limits and tendon forces. Dashed routes are approximate. Distal lengths include pads.' : network ? '84 paths. Select a muscle to see its attachments. Length and force follow the displayed frame.' : real ? 'The task Hands holds the body still and gives no muscle state.' : 'Each muscle here is one pull for one motion of a joint, as the simulation has it. It has a force, but no line of action.' + (loads ? '' : ' The solver of this task does not give the forces.')
  return { character: 'ana', name: 'Ana', massMotion, momentum, height: 1.793, soft, time: null, frame: 'world: metres, +X forward, +Y up, +Z to her right', layers: real && !hands ? ['bones', 'joints'] : ['bones', 'muscles', 'joints'], labels: { bones: 'Links', muscles: 'Muscles', joints: 'Joints' }, note, ...(state.work && { work: state.work }), bones, joints, muscles, tendons: [], fat: [] }
}

/** Puts Ana in world.anatomy. The panel draws lines over the picture; her own layers stay in the layer list. */
export const anaAnatomy = (world, ana) => registerAnatomy(world, { id: 'ana', name: 'Ana', height: 1.793, object: new Object3D(), overlay: true, read: () => readAna(ana.state, ana.point, ana.layers?.soft?.gpu ? 'gpu' : null), skins: () => [], hideSkin() {}, soft: null })
