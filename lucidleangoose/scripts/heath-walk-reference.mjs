// Measure the torso and cadence of the pinned CMU 02_01 walk offline.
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
const shoulders = sides.map(side => skeleton.getBoneByName(side + 'Arm'))

const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length
const legLength = mean(legs.map(([, knee, ankle]) => knee.position.length() + ankle.position.length()))
const position = bone => new Vector3().setFromMatrixPosition(bone.matrixWorld)
const midpoint = ([a, b]) => position(a).lerp(position(b), 0.5)

const frames = []
// Preserve the source numbering and skip the synthetic T pose at frame 0.
for (let frame = 1; frame < times.length; frame++) {
  for (const {track, target, size} of tracks) target.fromArray(track.values, frame * size)
  root.updateMatrixWorld(true)
  const hips = midpoint(legs.map(([hip]) => hip))
  const torso = midpoint(shoulders).sub(hips)
  const knees = legs.map(([hip, knee, ankle]) => {
    const kneePosition = position(knee)
    const thigh = kneePosition.clone().sub(position(hip))
    const shank = position(ankle).sub(kneePosition)
    return MathUtils.radToDeg(thigh.angleTo(shank))
  })
  frames.push({frame, hips, torso, knees})
}

const forward = frames.at(-1).hips.clone().sub(frames[0].hips).setY(0)
assert.ok(forward.lengthSq() > 0, 'Expected nonzero forward travel')
forward.normalize()

function summarize(samples) {
  const first = samples[0]
  const last = samples.at(-1)
  const durationSeconds = (last.frame - first.frame) / source.sampleRateHz
  const forwardTravel = last.hips.clone().sub(first.hips).dot(forward)
  const pitches = samples.map(({torso}) => MathUtils.radToDeg(Math.atan2(torso.dot(forward), torso.y)))
  const minDeg = Math.min(...pitches)
  const maxDeg = Math.max(...pitches)
  return {
    startFrame: first.frame,
    endFrame: last.frame,
    durationSeconds,
    forwardTravelBvhUnits: forwardTravel,
    meanSpeedLegLengthsPerSecond: forwardTravel / legLength / durationSeconds,
    pitch: {minDeg, maxDeg, meanDeg: mean(pitches), peakToPeakDeg: maxDeg - minDeg},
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
const result = {
  source,
  forwardDirectionXz: [forward.x, forward.z],
  meanLegLengthBvhUnits: legLength,
  wholeClip: summarize(frames),
  trimmedClip: summarize(frames.slice(trimFrames, -trimFrames)),
  completeStrides: summarize(frames.filter(({frame}) => frame >= peaks[0].frame && frame <= peaks.at(-1).frame)),
  cadence,
}
console.log(JSON.stringify(result, (_, value) => typeof value === 'number' ? +value.toFixed(4) : value, 2))
