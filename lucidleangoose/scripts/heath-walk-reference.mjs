// Measure joint motion and cadence of the pinned CMU 02_01 walk offline.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {MathUtils, Vector3} from 'three'
import {BVHLoader} from 'three/examples/jsm/loaders/BVHLoader.js'

const source = {
  clip: '02_01',
  sha256: 'cf56db43157acc3d200b3d4215523f54d354a8926bea67e1f6c8031bd335ba7e',
  sampleRateHz: 120,
}
const file = process.argv[2]
assert.ok(file, 'Pass the pinned 02_01.bvh file')
const bytes = readFileSync(file)
assert.equal(createHash('sha256').update(bytes).digest('hex'), source.sha256, 'Check the BVH revision and line endings')

const {skeleton, clip} = new BVHLoader().parse(bytes.toString())
const root = skeleton.bones[0]
const tracks = clip.tracks.map(track => {
  const [name, channel] = track.name.split('.')
  return {track, target: skeleton.getBoneByName(name)[channel], size: track.getValueSize()}
})
const times = clip.tracks[0].times
assert.ok(Math.abs(times[1] - 1 / source.sampleRateHz) < 1e-6)
const sides = ['Left', 'Right']
const legs = sides.map(side => ['UpLeg', 'Leg', 'Foot'].map(suffix => skeleton.getBoneByName(side + suffix)))
const hipJoints = legs.map(([hip]) => hip)
const shoulders = sides.map(side => skeleton.getBoneByName(side + 'Arm'))
const elbows = sides.map(side => skeleton.getBoneByName(side + 'ForeArm'))

const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length
const legLength = mean(legs.map(([, knee, ankle]) => knee.position.length() + ankle.position.length()))
const position = bone => new Vector3().setFromMatrixPosition(bone.matrixWorld)
const midpoint = ([a, b]) => position(a).lerp(position(b), 0.5)
const across = ([left, right]) => position(right).sub(position(left))

const frames = []
// Preserve the source numbering and skip the synthetic T pose at frame 0.
for (let frame = 1; frame < times.length; frame++) {
  for (const {track, target, size} of tracks) target.fromArray(track.values, frame * size)
  root.updateMatrixWorld(true)
  const hips = midpoint(hipJoints)
  const torso = midpoint(shoulders).sub(hips)
  const hipLine = across(hipJoints)
  const shoulderLine = across(shoulders)
  const arms = elbows.map((elbow, i) => position(elbow).sub(position(shoulders[i])))
  const lowerAnkleY = Math.min(...legs.map(([, , ankle]) => position(ankle).y))
  const knees = legs.map(([hip, knee, ankle]) => {
    const kneePosition = position(knee)
    const thigh = kneePosition.clone().sub(position(hip))
    const shank = position(ankle).sub(kneePosition)
    return MathUtils.radToDeg(thigh.angleTo(shank))
  })
  frames.push({frame, hips, torso, knees, hipLine, shoulderLine, arms, lowerAnkleY})
}

const forward = frames.at(-1).hips.clone().sub(frames[0].hips).setY(0)
assert.ok(forward.lengthSq() > 0, 'Expected nonzero forward travel')
forward.normalize()
const right = forward.clone().cross(new Vector3(0, 1, 0))

function range(values) {
  const minDeg = Math.min(...values)
  const maxDeg = Math.max(...values)
  return {minDeg, maxDeg, meanDeg: mean(values), peakToPeakDeg: maxDeg - minDeg}
}

function summarize(samples) {
  const first = samples[0]
  const last = samples.at(-1)
  const durationSeconds = (last.frame - first.frame) / source.sampleRateHz
  const forwardTravel = last.hips.clone().sub(first.hips).dot(forward)
  const pitches = samples.map(({torso}) => MathUtils.radToDeg(Math.atan2(torso.dot(forward), torso.y)))
  return {
    startFrame: first.frame,
    endFrame: last.frame,
    durationSeconds,
    forwardTravelBvhUnits: forwardTravel,
    meanSpeedLegLengthsPerSecond: forwardTravel / legLength / durationSeconds,
    pitch: range(pitches),
  }
}

// Identify one clearly bent knee per swing, then measure recurrence without inferring heel strike.
const peakRadius = 12
const minPeakBend = 45
const peaks = frames.flatMap(({frame, knees}, index) => {
  if (index < peakRadius || index >= frames.length - peakRadius) return []
  const before = frames.slice(index - peakRadius, index)
  const after = frames.slice(index + 1, index + 1 + peakRadius)
  return knees.flatMap((bend, side) => {
    const isPeak = bend > minPeakBend && before.every(sample => bend > sample.knees[side])
      && after.every(sample => bend >= sample.knees[side])
    return isPeak ? [{frame, side: sides[side].toLowerCase(), bendDeg: bend}] : []
  })
})
assert.ok(peaks.length >= 3 && peaks.slice(1).every((peak, i) => peak.side !== peaks[i].side),
  'Expected alternating knee bend peaks')
assert.equal(peaks[0].side, peaks.at(-1).side, 'Expected matching swing events at the stride window limits')

const trimFrames = 24
const cadence = {
  peaks,
  stepsPerMinute: 60 * source.sampleRateHz * (peaks.length - 1) / (peaks.at(-1).frame - peaks[0].frame),
}
const strides = frames.filter(({frame}) => frame >= peaks[0].frame && frame <= peaks.at(-1).frame)
const boundaries = peaks.filter(peak => peak.side === 'right').map(peak => peak.frame - strides[0].frame)
assert.deepEqual([boundaries[0], boundaries.at(-1)], [0, strides.length - 1])

// One approximate floor across all recorded frames. The BVH has no calibrated
// ground plane. Use Heath's mean leg length scale and standing ankle height.
const legLengthMm = 880
const ankleHeightMm = 82
const lowest = frames.reduce((a, b) => b.lowerAnkleY < a.lowerAnkleY ? b : a)
const height = strides.map(s => ankleHeightMm + (s.hips.y - lowest.lowerAnkleY) * legLengthMm / legLength)
const rightKnee = strides.map(s => s.knees[1])
const minMm = Math.min(...height)
const maxMm = Math.max(...height)

// Interpolate the two measured signals at common stride fractions before
// averaging. Keep both endpoints so the change between strides is visible.
function profileAt(values, fraction) {
  return mean(boundaries.slice(1).map((stop, i) => {
    const index = boundaries[i] + fraction * (stop - boundaries[i])
    const start = Math.floor(index)
    return MathUtils.lerp(values[start], values[Math.ceil(index)], index - start)
  }))
}
const strideProfile = Array.from({length: 11}, (_, i) => ({
  percent: i * 10,
  hipHeightMm: profileAt(height, i / 10),
  rightKneeFlexionDeg: profileAt(rightKnee, i / 10),
}))

// Fit a single cosine and sine per stride. Average coefficients, giving
// the two strides equal weight. Omit each repeated endpoint for this fit.
function cycle(values) {
  const coefficients = boundaries.slice(1).map((stop, i) => {
    const start = boundaries[i]
    const segment = values.slice(start, stop)
    const project = basis => 2 * mean(segment.map((v, j) => v * basis(2 * Math.PI * j / segment.length)))
    return [project(Math.cos), project(Math.sin)]
  })
  const c = mean(coefficients.map(pair => pair[0]))
  const s = mean(coefficients.map(pair => pair[1]))
  return {
    ...range(values),
    harmonicAmplitudeDeg: Math.hypot(c, s),
    harmonicPeakPhaseDeg: (360 + MathUtils.radToDeg(Math.atan2(s, c))) % 360,
  }
}

// Horizontal left-to-right joint lines. Positive yaw puts the right joint
// ahead. The small angles in this recording do not cross the wrap boundary.
function yaw(line) {
  assert.ok(line.dot(right) > 0, 'Expected the right joint on the right of the path')
  return MathUtils.radToDeg(Math.atan2(line.dot(forward), line.dot(right)))
}
const hipYaw = strides.map(s => yaw(s.hipLine))
const shoulderYaw = strides.map(s => yaw(s.shoulderLine))
const twist = shoulderYaw.map((angle, i) => angle - hipYaw[i])
// Positive swing means the elbow is forward of the downward torso axis.
const [leftUpperArm, rightUpperArm] = sides.map((_, i) => cycle(strides.map(({arms, torso}) => {
  const arm = arms[i]
  return MathUtils.radToDeg(Math.atan2(arm.dot(forward), -arm.y) + Math.atan2(torso.dot(forward), torso.y))
})))
const phaseDifference = Math.abs(leftUpperArm.harmonicPeakPhaseDeg - rightUpperArm.harmonicPeakPhaseDeg)
const result = {
  source,
  forwardDirectionXz: [forward.x, forward.z],
  meanLegLengthBvhUnits: legLength,
  wholeClip: summarize(frames),
  trimmedClip: summarize(frames.slice(trimFrames, -trimFrames)),
  completeStrides: {
    ...summarize(strides),
    hipHeight: {
      legLengthMm,
      ankleHeightMm,
      lowestAnkleFrame: lowest.frame,
      lowestAnkleYBvhUnits: lowest.lowerAnkleY,
      minMm,
      maxMm,
      meanMm: mean(height),
      peakToPeakMm: maxMm - minMm,
    },
    rightKneeFlexion: range(rightKnee),
    strideProfile,
    hipYaw: cycle(hipYaw),
    shoulderYaw: cycle(shoulderYaw),
    shoulderMinusHipYaw: cycle(twist),
    leftUpperArm,
    rightUpperArm,
    armPhaseSeparationDeg: Math.min(phaseDifference, 360 - phaseDifference),
  },
  cadence,
}
console.log(JSON.stringify(result, (_, value) => typeof value === 'number' ? +value.toFixed(4) : value, 2))
