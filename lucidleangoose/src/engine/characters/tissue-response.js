import { J } from './gait.js'

// Base-excited oscillators. A site is measured between two joint centres
// in the actor's frame (metres). Rest offsets include gravity. The output
// is a render displacement only, with no reaction back onto the skeleton.
export const tissueSites = [
  ['abdomen', J.pelvis, J.chest, .32],
  ['rib', J.pelvis, J.chest, .82],
  ['hip', J.pelvis, J.chest, .02],
  ['thighL', J.lHip, J.lKnee, .43],
  ['thighR', J.rHip, J.rKnee, .43],
  ['calfL', J.lKnee, J.lAnkle, .35],
  ['calfR', J.rKnee, J.rAnkle, .35],
  ['armL', J.lShoulder, J.lElbow, .48],
  ['armR', J.rShoulder, J.rElbow, .48],
  ['foreL', J.lElbow, J.lWrist, .35],
  ['foreR', J.rElbow, J.rWrist, .35],
]

export function tissueResponse({ compliance = 1, damping = .48 } = {}) {
  if (!(compliance > 0 && damping > 0 && Number.isFinite(compliance + damping)))
    throw RangeError('Use positive finite compliance and damping')
  // Trial modes in Hz and maximum travel in m. These are art controls.
  const modes = [[2.45,.030],[3.9,.014],[3.15,.022],[4,.021],[4,.021],
    [6,.012],[6,.012],[4.45,.017],[4.45,.017],[6.6,.010],[6.6,.010]]
  const count = tissueSites.length * 3
  const anchor = new Float64Array(count), velocity = new Float64Array(count)
  const x = new Float64Array(count), v = new Float64Array(count)
  const offset = new Float32Array(count)
  let previous = 0, fresh = true
  function reset() {
    previous = 0
    fresh = true
    x.fill(0)
    v.fill(0)
    offset.fill(0)
  }
  function step(joints, dt) {
    if (!(dt > 0 && dt <= .1)) {
      reset()
      return offset
    }
    for (let i = 0; i < tissueSites.length; i++) {
      const [,a,b,t] = tissueSites[i]
      const omega = 2 * Math.PI * modes[i][0] / Math.sqrt(compliance)
      const k = omega * omega, c = 2 * damping * omega
      const denominator = 1 + dt * c / 2 + dt * dt * k / 4
      const limit = modes[i][1] * Math.min(1.15, Math.sqrt(compliance))
      let d2 = 0
      for (let j = 0; j < 3; j++) {
        const p = 3*i+j
        const target = joints[3*a+j]*(1-t) + joints[3*b+j]*t
        const speed = (target - anchor[p]) / dt
        const acc = previous ? 2 * (speed - velocity[p]) / (dt + previous) : 0
        anchor[p] = target
        velocity[p] = speed
        // Implicit midpoint for x'' + c x' + k x = -anchor''.
        const mid = (v[p] - .5 * dt * (k*x[p] + acc)) / denominator
        x[p] += dt * mid
        v[p] = 2 * mid - v[p]
        d2 += x[p]*x[p]
      }
      const q = 1 / Math.sqrt(1 + d2 / (limit * limit))
      for (let p = 3*i; p < 3*i+3; p++) offset[p] = x[p] * q
    }
    previous = fresh ? 0 : dt
    fresh = false
    return offset
  }
  return { step, reset, offset }
}
