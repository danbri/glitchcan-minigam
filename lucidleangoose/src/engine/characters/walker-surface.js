// Shoulder roll follows the load transfer under the feet. The delayed
// surface follows the solved joints and never writes back into them.
import { legBellies } from './muscle-belly.js'
import { J } from './gait.js'
import { tissueResponse } from './tissue-response.js'
import { positionJump } from './motion-sample.js'

/** Move the shoulder sockets and their IK targets together, before the
 * skeleton solve. Positive share means more weight on the left foot. */
export function shoulderDrive(sim, width) {
  const arms = [sim.limb('foreL'), sim.limb('foreR')]
  const socketY = arms[0].attach[1]
  let bank = 0, rate = 0
  return (pose, dt, share) => {
    const target = -.053 * Math.max(-1, Math.min(1, share))
    const w = 16
    // Keep the semi-implicit step stable even at the 100 ms crowd cap.
    const steps = Math.max(1, Math.ceil(dt * 30))
    const h = dt / steps
    for (let n = 0; n < steps; n++) {
      rate += (w*w*(target-bank) - 1.55*w*rate) * h
      bank += rate * h
    }
    for (const arm of arms) {
      const rise = arm.side * .5 * width * Math.sin(bank)
      arm.attach[1] = socketY + rise
      const start = arm.side > 0 ? J.lShoulder : J.rShoulder
      for (let j = start; j <= start + 2; j++) pose[3*j + 1] += rise
    }
    return bank
  }
}

/** Owned by one near anatomy, independent of pooled drawing slots. */
export function walkerSurface(person, width) {
  const { sim, body } = person
  const left = sim.limb('hindL'), right = sim.limb('hindR')
  const weight = body.trunk.mass * 9.81
  const calves = legBellies(person)
  const drive = shoulderDrive(sim, width)
  const tissue = tissueResponse({ compliance: 1.35 })
  let impulse = 0, duration = 0
  let x, y, z
  // Sample the whole contact interval, including any time in flight.
  sim.solve.onContactStep = h => {
    calves.step(h)
    impulse += h * ((left.contact ? left.force[1] : 0) - (right.contact ? right.force[1] : 0))
    duration += h
  }
  return {
    calves: calves.paths,
    offset: tissue.offset,
    bank: 0,
    prepare(pose, dt, free) {
      const share = duration > 0 ? impulse / (weight * duration) : 0
      this.bank = drive(pose, dt, share * free)
      impulse = duration = 0
    },
    step(world, dt) {
      const i = J.pelvis * 3
      // An origin change or a teleport must not set the clothes flying.
      if (x !== undefined && positionJump(world[i]-x, world[i+1]-y, world[i+2]-z, dt)) {
        tissue.reset()
        calves.reset()
      }
      x = world[i]
      y = world[i+1]
      z = world[i+2]
      tissue.step(world, dt)
    },
  }
}

// World-space field control points. Each taper transmits motion from one
// or both ends. The hands, soles and knees stay at the solved locations.
function shift(point, d, site, amount, other = site, blend = 0) {
  for (let k = 0; k < 3; k++) point[k] += d[site*3+k]*amount + d[other*3+k]*blend
}

// The cloth follows only part of the radial change. Keep the volume
// of the existing field ellipsoid. The shin taper remains rigid.
function fitCalf(size, scale) {
  const r = 1 + .58 * (scale - 1)
  size[0] *= r
  size[1] /= r * r
  size[2] *= r
}

export function displaceWalker(out, { offset: d, calves }) {
  fitCalf(out.lCalfR, calves[0].scale)
  fitCalf(out.rCalfR, calves[1].scale)
  shift(out.pelvisAt, d, 0, .74, 2, .26)
  shift(out.chestAt, d, 1, .82)
  shift(out.lHip, d, 3, .65, 2, .25)
  shift(out.rHip, d, 4, .65, 2, .25)
  shift(out.lCalf, d, 5, .72)
  shift(out.rCalf, d, 6, .72)
  shift(out.lShoulder, d, 7, .38, 1, .24)
  shift(out.rShoulder, d, 8, .38, 1, .24)
  shift(out.lElbow, d, 7, .46, 9, .48)
  shift(out.rElbow, d, 8, .46, 10, .48)
}
