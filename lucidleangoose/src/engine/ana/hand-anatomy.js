// All articulated tasks use CAST[0]. Static labels, axes, link masses
// and moment-arm membership come from rummage/examples/hand_table.rs.
// Offsets and live values follow rummage/hands-bin/src/lib.rs::hand_state.
import { Matrix4 } from 'three'
import table from './hand-table.json' with { type: 'json' }
import frames from '../../../docs/studies/hands/hand-frames.json' with { type: 'json' }

const rad = Math.PI / 180
const digits = ['index', 'middle', 'ring', 'little', 'thumb']
const segment = (i) =>
  i === 15
    ? 'palm'
    : digits[Math.floor(i / 3)] +
      ' ' +
      (i < 12 ? ['proximal', 'middle', 'distal'] : ['metacarpal', 'proximal', 'distal'])[i % 3]

// Remove rotations on the same link in reverse order. This retains the palm
// roll, thumb opposition and left axis signs from the actual solve.
function planes(s, joints, angles) {
  const rotations = new Map(),
    out = []
  for (let i = joints.length - 1; i >= 0; i--) {
    const [, , b, axis, sign, skew=0] = joints[i]
    const R =
      rotations.get(b) ?? Array.from({ length: 3 }, (_, c) => [3, 6, 9].map((k) => s[12 * b + k + c]))
    function turn(k, angle) {
      const p=(k+1)%3, q=(p+1)%3
      const c=Math.cos(angle), s=Math.sin(angle), x=R[p], y=R[q]
      R[p]=x.map((v,j)=>c*v+s*y[j])
      R[q]=y.map((v,j)=>c*v-s*x[j])
    }
    if (skew) turn(2,skew)
    turn(axis,-angles[i]*sign)
    const u = axis === 1 ? R[0] : R[1].map((v) => -v)
    const v = u.map(
      (_, k) => sign * (R[axis][(k + 1) % 3] * u[(k + 2) % 3] - R[axis][(k + 2) % 3] * u[(k + 1) % 3]),
    )
    out[i] = { u, v, offset: 0 }
    if (skew) turn(2,-skew)
    rotations.set(b, R)
  }
  return out
}

export function handAnatomy(w, s, point) {
  const bones = [],
    joints = [],
    muscles = []
  table.sides.forEach(({ forearm, links, joints: axes }, side) => {
    const prefix = side ? 'Left ' : 'Right '
    const angles = axes.map((_, i) => rad * s[956 + 23 * side + i])
    const plane = planes(s, axes, angles)
    const origin = (b) => point(b, [0, 0, 0])
    function link(b, name, end, mass) {
      const a = origin(b)
      bones.push({
        id: 'link' + b,
        kind: 'bone',
        name: prefix + name,
        a,
        b: end,
        mass,
        length: Math.hypot(...end.map((x, i) => x - a[i])),
      })
    }
    link(side ? 9 : 3, 'forearm', origin(links[15][0]), forearm)
    for (const [i, [b, mass]] of links.entries()) {
      // The palm ends at MCP III. Distal lengths include the fingertip pad.
      link(b, segment(i), i === 15 ? origin(links[3][0]) : point(b, [0, -frames[i].long, 0]), mass)
    }
    axes.forEach(([j, name, b], i) => {
      joints.push({
        id: 'hinge' + j,
        kind: 'joint',
        name: prefix + name,
        at: origin(b),
        socket: 'hinge',
        plane: plane[i],
        reach: i < 3 ? 0.07 : 0.028,
        angle: angles[i],
        rest: 0,
        lo: rad * w.hand_range(side, i, 0),
        hi: rad * w.hand_range(side, i, 1),
      })
    })
    table.pulls.forEach(([name, fmax, path], i) => {
      const id = 34 * side + i,
        o = 684 + 4 * id,
        line = 1193 + 37 * id
      const sites = Array.from({ length: s[line] }, (_, j) =>
        Array.from(s.subarray(line + 1 + 3 * j, line + 4 + 3 * j)),
      )
      const force = s[o + 1]
      muscles.push({
        id: 'pull' + id,
        kind: 'muscle',
        name: prefix + name,
        joint: path.map((j) => axes[j][1]).join(', '),
        at: sites[0],
        mark: [0, 1],
        sites,
        drawn: false,
        why: 'Approximate tendon route. Moment arms determine torque.',
        activation: s[o],
        force,
        fmax,
        force_share: force / fmax,
        fibre_ratio: s[o + 3],
      })
    })
  })
  return { bones, joints, muscles }
}

// Links of the right and left hand: palm, 4 fingers of 3 bones and the thumb.
const LINKS = [[4, ...Array.from({ length: 15 }, (_, i) => 17 + i)], [33, ...Array.from({ length: 15 }, (_, i) => 34 + i)]]
export function handFrames(state) {
  const at = (b) => { const o = 12 * b, s = state; return new Matrix4().set(s[o + 3], s[o + 4], s[o + 5], s[o], s[o + 6], s[o + 7], s[o + 8], s[o + 1], s[o + 9], s[o + 10], s[o + 11], s[o + 2], 0, 0, 0, 1) }
  return LINKS.map(l => l.map(at))
}
