// Local +Z is forward, +X is the animal's left. Distances and curvature
// are measured *before* applying the actor's world scale.
export const stride = 2.8
const stance = 0.65
const tau = 2 * Math.PI
const deg = 180 / Math.PI
const { sin, cos, hypot, sqrt } = Math

// The template mirrors its entire local frame. Supply offsets in that frame
// for both sides, with the unanimated field as the zero pose.
const joints = [
  'Shoulder',
  'Elbow',
  'Wrist',
  'ForePaw',
  'ForeTurn',
  'Hip',
  'Knee',
  'Hock',
  'HindPaw',
  'HindTurn',
]
// Zero is the walking or idle wing. Flight replaces these channels each
// tick, and a return to walking resets them even on a reused signal object.
const grounded = {
  airfoil: 0,
  leftStroke: [0, 0, 0],
  rightStroke: [0, 0, 0],
  leftWingLag: [0, 0, 0],
  rightWingLag: [0, 0, 0],
}
export const restGait = {
  ...grounded,
  chestShift: [0, 0, 0],
  pelvisShift: [0, 0, 0],
  foldWings: 0,
  wingRock: 0,
  ...Object.fromEntries(['left', 'right'].flatMap((side) => joints.map((j) => [side + j, [0, 0, 0]]))),
}

// Pose an upper and lower segment in the sagittal plane. The elbow bends
// backwards while the stifle bends forwards. Solve about the rest joint,
// so even a swept elbow retains the two authored segment lengths.
export function hinge(root, joint, end, startOffset, endOffset, bend) {
  const upper = hypot(joint[0] - root[0], joint[1] - root[1])
  const lower = hypot(joint[0] - end[0], joint[1] - end[1])
  const y = root[0] + startOffset[1],
    z = root[1] + startOffset[2]
  const dy = end[0] + endOffset[1] - y,
    dz = end[1] + endOffset[2] - z
  const d = hypot(dy, dz)
  const u = (upper * upper - lower * lower + d * d) / (2 * d)
  const h = bend * sqrt(Math.max(0, upper * upper - u * u))
  return [
    0.43 * startOffset[0] + 0.57 * endOffset[0],
    y + (u * dy - h * dz) / d - joint[0],
    z + (u * dz + h * dy) / d - joint[1],
  ]
}

// Advance a stance paw along the inverse of the root's circular arc. It
// holds its contact point AND heading on turns. During swing the contact
// frame switches to the next foothold with zero relative velocity and
// acceleration at both transitions. No clock-driven drift when stopped.
function paw(phase, side, fore, curvature) {
  const p = phase - Math.floor(phase)
  const swing = Math.max(0, (p - stance) / (1 - stance))
  const recover = swing ** 3 * (10 + swing * (-15 + 6 * swing))
  const lift = 16 * swing * swing * (1 - swing) ** 2
  const advance = stride * (p - stance * 0.5 - recover)
  const yaw = curvature * advance
  const x = side * (fore ? 1.91 : 1.643),
    z = fore ? 2.07 : -2.389
  const r = Math.abs(curvature) < 1e-8 ? 0 : 1 / curvature
  const lateral = r ? (r - x) * (1 - cos(yaw)) - z * sin(yaw) : 0
  const forward = r ? (x - r) * sin(yaw) + z * (cos(yaw) - 1) : -advance
  const offset = [side * lateral + 0.144 * lift, (fore ? 0.463 : 0.382) * lift, forward]
  const turn = [(fore ? 12 : 10) * lift * sin(tau * swing), -side * deg * yaw - 4 * lift, 0]
  return { offset, turn, lift }
}

/** A four-beat walk driven by accumulated path length in model units.
 * Positive curvature turns the actor about +Y in radians per model unit.
 * The only time-driven secondary motion here is the gentle wing flex. */
export function gait(distance, t = 0, curvature = 0) {
  const cycle = distance / stride
  const a = tau * cycle
  // Each pair of feet bears weight for just under two thirds of a step.
  // Settle on contact and transfer the chest and pelvis at different times.
  const shift = (theta, width) => [
    width * cos(theta - 1.99),
    -0.054 * cos(2 * theta - 1.21),
    0.023 * sin(2 * theta),
  ]
  const chestShift = shift(a, 0.113)
  const pelvisShift = shift(a + tau * 0.21, 0.092)
  const out = {
    ...grounded,
    chestShift,
    pelvisShift,
    foldWings: 1,
    wingRock: 1.95 * sin(a - 0.56) + 0.68 * sin(t * 1.74),
  }
  for (const sign of [1, -1]) {
    const side = sign === 1 ? 'left' : 'right'
    const phase = cycle + (sign === 1 ? 0 : 0.5)
    const hand = paw(phase, sign, true, curvature)
    const foot = paw(phase + 0.21, sign, false, curvature)
    function girdle(shift, strike, reach) {
      return [
        sign * shift[0],
        shift[1] + 0.104 * strike.lift - (0.027 * sign * shift[0]) / 0.11,
        shift[2] + reach * strike.offset[2],
      ]
    }
    const shoulder = girdle(chestShift, hand, 0.224)
    const hip = girdle(pelvisShift, foot, 0.152)
    const wrist = [hand.offset[0], hand.offset[1], hand.offset[2] - 0.075 * hand.lift]
    const elbow = hinge([3.017, 0.814], [1.82, 0.489], [0.542, 1.952], shoulder, wrist, 1)
    const hock = [
      foot.offset[0] * 0.73,
      foot.offset[1] * 0.87,
      foot.offset[2] * 0.845 - 0.153 * foot.lift,
    ]
    const knee = hinge([2.617, -2.235], [1.46, -1.39], [0.958, -3.273], hip, hock, -1)
    out[side + 'Shoulder'] = shoulder
    out[side + 'Elbow'] = elbow
    out[side + 'Wrist'] = wrist
    out[side + 'ForePaw'] = hand.offset
    out[side + 'ForeTurn'] = hand.turn
    out[side + 'Hip'] = hip
    out[side + 'Knee'] = knee
    out[side + 'Hock'] = hock
    out[side + 'HindPaw'] = foot.offset
    out[side + 'HindTurn'] = foot.turn
  }
  return out
}
