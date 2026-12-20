// Extract one CMU knee dip offline. Pass the pinned 14_20.bvh file.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {MathUtils, Vector3} from 'three'
import {BVHLoader} from 'three/examples/jsm/loaders/BVHLoader.js'

const source = {
  clip: '14_20',
  sha256: 'ca26341f6aeb9002b7255da23fafd0cd0bdf94ffbf5a46084e3f2c355a905ffc',
  sampleRateHz: 120,
  startFrame: 2364,
  endFrame: 2487,
}
const file = process.argv[2]
assert.ok(file, 'Pass the pinned 14_20.bvh file')
const bytes = readFileSync(file)
assert.equal(createHash('sha256').update(bytes).digest('hex'), source.sha256, 'Check the BVH revision and line endings')

const {skeleton, clip} = new BVHLoader().parse(bytes.toString())
const root = skeleton.bones[0]
const neck = skeleton.getBoneByName('Neck')
const tracks = clip.tracks.map(track => {
  const [name, channel] = track.name.split('.')
  return {track, target: skeleton.getBoneByName(name)[channel], size: track.getValueSize()}
})
const times = clip.tracks[0].times
assert.ok(source.startFrame > 0 && source.endFrame < times.length)
assert.ok(Math.abs(times[source.endFrame] - source.endFrame / source.sampleRateHz) < 0.001)

const sides = ['Left', 'Right']
const legs = sides.map(side => {
  const [hip, knee, ankle, forefoot] = ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map(name =>
    skeleton.getBoneByName(side + name))
  // Approximate the heel from the forefoot offset in the ankle's rest frame.
  const heel = forefoot.position.clone()
  heel.x *= -0.35
  heel.z *= -0.35
  return {hip, knee, ankle, forefoot, heel}
})
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length
const legLength = mean(legs.map(({knee, ankle}) => knee.position.length() + ankle.position.length()))
const pctLeg = value => 100 * value / legLength
const position = bone => new Vector3().setFromMatrixPosition(bone.matrixWorld)
const up = new Vector3(0, 1, 0)

const frames = []
for (let frame = source.startFrame; frame <= source.endFrame; frame++) {
  for (const {track, target, size} of tracks) target.fromArray(track.values, frame * size)
  root.updateMatrixWorld(true)

  const feet = legs.map(({hip, knee, ankle, forefoot, heel}) => {
    const hipPosition = position(hip)
    const kneePosition = position(knee)
    const thigh = kneePosition.clone().sub(hipPosition)
    const shank = position(ankle).sub(kneePosition)
    return {
      hipY: hipPosition.y,
      bendDeg: MathUtils.radToDeg(thigh.angleTo(shank)),
      forefoot: position(forefoot),
      heelProxy: heel.clone().applyMatrix4(ankle.matrixWorld),
    }
  })
  frames.push({
    frame, feet,
    bendDeg: mean(feet.map(foot => foot.bendDeg)),
    hipY: mean(feet.map(foot => foot.hipY)),
    trunkTiltDeg: MathUtils.radToDeg(position(neck).sub(position(root)).angleTo(up)),
  })
}

const first = frames[0]
const last = frames.at(-1)
const peak = frames.reduce((best, frame) => frame.bendDeg > best.bendDeg ? frame : best)
const low = frames.reduce((best, frame) => frame.hipY < best.hipY ? frame : best)
const second = frame => (frame.frame - first.frame) / source.sampleRateHz
const milestones = [first, peak, low, last].map(frame => ({
  frame: frame.frame,
  second: second(frame),
  leftBendDeg: frame.feet[0].bendDeg,
  rightBendDeg: frame.feet[1].bendDeg,
  meanBendDeg: frame.bendDeg,
  hipDropPctLeg: pctLeg(first.hipY - frame.hipY),
  trunkTiltDeg: frame.trunkTiltDeg,
}))
const gaps = frames.map(({feet}) => Math.abs(feet[0].bendDeg - feet[1].bendDeg))

function footTravel(side, marker) {
  const points = frames.map(frame => frame.feet[side][marker])
  const start = points[0]
  const heights = points.map(point => point.y)
  return {
    maxHorizontalFromStartPctLeg: pctLeg(Math.max(...points.map(point =>
      Math.hypot(point.x - start.x, point.z - start.z)))),
    verticalRangePctLeg: pctLeg(Math.max(...heights) - Math.min(...heights)),
    maxRiseFromStartPctLeg: pctLeg(Math.max(...heights) - start.y),
  }
}
const footMotion = Object.fromEntries(sides.map((name, side) => [name.toLowerCase(), {
  forefoot: footTravel(side, 'forefoot'),
  heelProxy: footTravel(side, 'heelProxy'),
}]))

const result = {
  source,
  durationSeconds: second(last),
  meanLegLengthBvhUnits: legLength,
  milestones,
  peakKneeGapDeg: Math.max(...gaps),
  linkedKneeRmsFloorDeg: 0.5 * Math.sqrt(mean(gaps.map(gap => gap ** 2))),
  maxTrunkTiltDeg: Math.max(...frames.map(frame => frame.trunkTiltDeg)),
  footMotion,
}
console.log(JSON.stringify(result, (_, value) => typeof value === 'number' ? +value.toFixed(4) : value, 2))
