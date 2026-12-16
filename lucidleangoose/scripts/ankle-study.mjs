// Generate a side elevation from actual substeps. Arguments are two lucidleangoose directories.
// Run from the directory where you want docs/studies/04-ankle/steps.json.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { observeSteps } from './observe-steps.mjs'

const [before, after] = process.argv.slice(2)
if (!before || !after) throw Error('Usage: node scripts/ankle-study.mjs BASE CURRENT')
const first = 132, last = 153, hz = 90, dt = 1 / hz, seed = 5, age = 9, pace = 1.4
const { sin, cos } = Math
const mm = x => Math.round(x * 10000) / 10

async function capture(root) {
  const read = path => import(pathToFileURL(resolve(root, path)))
  const { bodyParams, cycleLength, J, JOINT_COUNT, poseInto } = await read('src/engine/characters/gait.js')
  const { createPersonBody, footLine } = await read('src/engine/characters/person-body.js')
  const { measureContact } = await read('scripts/person-body-measure.mjs')
  const b = bodyParams(seed, { age }), pb = createPersonBody(b), l = pb.sim.limb('hindL')
  const sole = footLine(b).sole, tr = pb.sim.trunk, bw = pb.body.trunk.mass * 9.81
  const pose = new Float32Array(JOINT_COUNT * 3), speed = pace * b.pace
  const ticks = Math.ceil(dt / pb.body.substeps), h = dt / ticks
  const rows = []
  let frame, tick, phase = b.phase0, z = 0, prevZ = 0, rootZ
  observeSteps(pb.sim, () => {
    const origin = prevZ + (rootZ - prevZ) * tick++ / ticks
    if (frame < first) return
    // limb.points and end are from the start of the solve. Reverse the single
    // trunk integration to project those points at the same instant.
    const pitch = tr.pitch - tr.vp * h, roll = tr.roll - tr.vr * h
    function project([x, y, z]) {
      return [mm(origin + tr.z + y * sin(pitch) + z * cos(pitch)),
        mm(tr.y - tr.vy * h + x * sin(roll) + (y * cos(pitch) - z * sin(pitch)) * cos(roll))]
    }
    const knee = project(l.points[1]), ankle = project(l.points[2])
    function pad({ offset, length }) {
      const a = l.joints[2].phi + offset, dy = -cos(a) * length
      const [x, y, z] = l.points[2]
      return project([x - dy * l.abs, y + dy * l.abc, z + sin(a) * length])
    }
    const pads = sole.map(pad)
    assert.deepEqual(pads[l.soleIdx], [mm(origin + l.end[2]), mm(l.end[1])])
    rows.push([knee, ankle, ...pads, l.soleIdx, !!l.contact, +l.joints[2].rate.toFixed(2), +(l.force[1] / bw).toFixed(4)])
  })
  for (frame = 0; frame <= last; frame++) {
    z += speed * dt
    phase += (speed * dt) / cycleLength(b, speed)
    poseInto(pose, b, { phase, speed, walk: 1, t: frame * dt })
    rootZ = z + pose[J.pelvis * 3 + 2]
    tick = 0
    pb.update(pose, { dt, x: 0, z, heading: 0, phase, speed })
    assert.equal(tick, ticks)
    prevZ = rootZ
  }
  // A second run must match the existing bench, including the first unloaded candidate.
  const check = []
  measureContact(b, { speed, dt, seconds: 1, warm: 1, trace(f, t, leg, load) {
    if (f >= first && f <= last && leg.name === l.name)
      check.push([leg.soleIdx, !!leg.contact, +leg.joints[2].rate.toFixed(2), +load.toFixed(4)])
  } })
  assert.deepEqual(rows.map(row => row.slice(5)), check)
  const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  assert.equal(git(['status', '--porcelain', '--', 'src/engine/characters']), '')
  return { commit: git(['rev-parse', 'HEAD']), ticks, rows }
}

const data = { seed, age, pace, first, last, hz,
  columns: ['knee', 'ankle', 'heel', 'flat', 'ball', 'selected', 'candidate', 'rateRadS', 'loadBW'],
  before: await capture(before), after: await capture(after) }
assert.equal(data.before.ticks, data.after.ticks)
writeFileSync('docs/studies/04-ankle/steps.json', JSON.stringify(data) + '\n')
