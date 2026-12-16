// Fixed 60 Hz workload. Run each variant in a new process so the engine sees the same mix of bodies.
// node scripts/anatomy-allocation.mjs person|fox|mixed [--profile]
// See docs/anatomy-allocation-20261216.md for the comparison procedure and limits of the heap measurements.
import { createHash } from 'node:crypto'
import { Session } from 'node:inspector/promises'
import { fixedActors, warmup, frames } from './anatomy-workload.mjs'

const actor = process.argv[2] ?? 'person'
const { frame, record: recordMotion } = fixedActors(actor)
const hash = createHash('sha256')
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
  recordMotion(hash)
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
