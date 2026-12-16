// Fixed 60 Hz workload. Run each variant in a new process so the engine sees the same mix of bodies.
// node scripts/anatomy-allocation.mjs person|fox|mixed [--profile]
// See docs/anatomy-allocation-20261216.md for the comparison procedure and limits of the heap measurements.
import { createHash } from 'node:crypto'
import { Session } from 'node:inspector/promises'
import { bodyParams, cycleLength, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { createPersonBody } from '../src/engine/characters/person-body.js'
import { createFoxBody } from '../src/worlds/fox-body.js'
import { createSparring } from '../src/worlds/spar-physics.js'

const actor = process.argv[2] ?? 'person'
if (!['person', 'fox', 'mixed'].includes(actor)) throw Error('Choose person, fox or mixed')
const dt = 1 / 60, warmup = 500, frames = 500
const b = bodyParams(11, { age: 35 })
const person = actor === 'fox' ? null : createPersonBody(b)
const fox = actor === 'person' ? null : createFoxBody(createSparring().actors[0], { seed: 1 })
const pose = new Float32Array(JOINT_COUNT * 3)
const state = {
  phase: b.phase0, dt, speed: b.pace, x: 0, z: 0, heading: 0, groundL: 0, groundR: 0,
  walk: 1, sit: 0, talk: 0, browse: 0, carry: 0, lookYaw: 0, lookPitch: 0, t: 0,
}
function frame(i) {
  if (person) {
    state.z += b.pace * dt
    state.phase += b.pace * dt / cycleLength(b, b.pace)
    state.t = i * dt
    poseInto(pose, b, state)
    person.update(pose, state)
  }
  fox?.step(dt)
}

// Include every measured frame. Keep the trace work outside the timed and heap-delta interval.
const hash = createHash('sha256')
function trace({ sim }) {
  const values = Object.values(sim.trunk)
  for (const j of sim.joints) values.push(j.angle, j.rate, j.inertia, j.torque)
  for (const l of sim.limbs) {
    values.push(l.phase, ...l.end, ...l.force, l.contact ? 1 : 0)
    if (l.contact) values.push(...l.contact)
  }
  for (const m of sim.muscles) values.push(m.a, m.u, m.force)
  if (!values.every(Number.isFinite)) throw Error('Nonfinite body state')
  hash.update(Float64Array.from(values))
}

const median = (a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)]
const bytes = [], ms = []
for (let i = 0; i < warmup; i++) frame(i)
const profile = process.argv.includes('--profile') ? new Session() : null
if (profile) {
  profile.connect()
  await profile.post('HeapProfiler.enable')
  await profile.post('HeapProfiler.startSampling', {
    samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true,
  })
}
for (let i = 0; i < frames; i++) {
  const mem = process.memoryUsage().heapUsed
  const start = performance.now()
  frame(i + warmup)
  const duration = performance.now() - start
  bytes.push(process.memoryUsage().heapUsed - mem)
  ms.push(duration)
  if (person) {
    hash.update(pose)
    trace(person)
  }
  if (fox) trace(fox)
}
const record = {
  node: process.version, actor, warmup, frames, sha256: hash.digest('hex'),
  medianHeapDeltaBytes: median(bytes), medianMs: +median(ms).toFixed(4),
}
if (profile) {
  const { profile: { head } } = await profile.post('HeapProfiler.stopSampling')
  profile.disconnect()
  const parts = {}
  function count(node) {
    const { url, functionName } = node.callFrame
    if (url.endsWith('/characters/anatomy.js') && node.selfSize)
      parts[functionName] = (parts[functionName] ?? 0) + node.selfSize
    for (const child of node.children) count(child)
  }
  count(head)
  record.anatomySampleBytesPerFrame = Math.round(Object.values(parts).reduce((a, b) => a + b, 0) / frames)
  record.functionsBytesPerFrame = Object.fromEntries(
    Object.entries(parts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, sum]) => [name, Math.round(sum / frames)]),
  )
}
console.log(JSON.stringify(record))
