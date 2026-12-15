#!/usr/bin/env node
// Cost and parity of the soft-body solver: the CPU solver (SoftXpbd, src/engine/characters/xpbd.js) and the
// WebGPU compute solver (SoftSolverGPU, lucid/core/physics/xpbd-gpu.js) on the same compiled models, at 1, 10
// and 100 characters, interleaved (one round of every case, then the next round; the median is kept).
// GPU time is the compute pass's timestamp queries when the adapter has them, else wall time to
// onSubmittedWorkDone. Needs a WebGPU for Node (the `webgpu` package, Dawn); in this container Dawn runs on
// Mesa lavapipe (software Vulkan), so the GPU numbers are software numbers, not Quest numbers.
//   VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json node scripts/soft-bench.mjs --dawn <path to webgpu/index.js>
//     [--rounds 5] [--frames 20] [--hz 72] [--out docs/bench/soft-<date>.json]
// Design and the table: docs/gpu-soft-physics-20261215.md, section 8.
import { readFileSync, writeFileSync } from 'node:fs'
import { compileSoft } from '../../lucid/core/physics/soft-model.js'
import { SoftSolverGPU } from '../../lucid/core/physics/xpbd-gpu.js'
import { SoftXpbd } from '../src/engine/characters/xpbd.js'
import { jellyfishPhysics } from '../src/worlds/jellyfish.js'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i < 0 ? d : process.argv[i + 1]
}
const ROUNDS = Number(arg('rounds', 5)),
  FRAMES = Number(arg('frames', 20)),
  HZ = Number(arg('hz', 72))
const dt = 1 / HZ
const { create, globals } = await import(arg('dawn', 'webgpu'))
Object.assign(globalThis, globals)
// Keep the GPU object referenced for the whole run: when it is collected, Dawn tears down under the device.
globalThis.__gpu = create([])
const adapter = await globalThis.__gpu.requestAdapter()
const timing = adapter.features.has('timestamp-query')
const device = await adapter.requestDevice({ requiredFeatures: timing ? ['timestamp-query'] : [] })
device.onuncapturederror = (e) => console.error('GPU error', e.error?.message)

const crumble = JSON.parse(readFileSync(new URL('../public/wildlife/crumble.json', import.meta.url))).physics.soft
const MODELS = {
  'jellyfish (GPU tier)': compileSoft(jellyfishPhysics(), { tier: 'gpu' }),
  'jellyfish (CPU tier)': compileSoft(jellyfishPhysics(), { tier: 'cpu' }),
  'Crumble soft layer': compileSoft(crumble),
}
const COUNTS = [1, 10, 100]
const median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1]

const query = timing ? device.createQuerySet({ type: 'timestamp', count: 2 }) : null
const resolve = timing ? device.createBuffer({ size: 16, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }) : null
const readback = timing ? device.createBuffer({ size: 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }) : null

async function gpuFrame(solver) {
  const enc = device.createCommandEncoder()
  const t0 = performance.now()
  solver.step(enc, dt, timing ? { timestampWrites: { querySet: query, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 } } : {})
  if (timing) {
    enc.resolveQuerySet(query, 0, 2, resolve, 0)
    enc.copyBufferToBuffer(resolve, 0, readback, 0, 16)
  }
  device.queue.submit([enc.finish()])
  await device.queue.onSubmittedWorkDone()
  const wall = performance.now() - t0
  if (!timing) return wall
  await readback.mapAsync(GPUMapMode.READ)
  const t = new BigUint64Array(readback.getMappedRange().slice(0))
  readback.unmap()
  return Number(t[1] - t[0]) / 1e6
}

const cases = []
for (const [name, model] of Object.entries(MODELS))
  for (const n of COUNTS) {
    const cpu = new SoftXpbd(model, { instances: n })
    const gpu = new SoftSolverGPU(device, model, { instances: n, initial: cpu })
    cases.push({ name, n, model, cpu, gpu, cpuMs: [], gpuMs: [] })
  }
// Warm up (pipelines, first dispatches), then interleaved rounds.
for (const c of cases) {
  c.cpu.step(dt)
  await gpuFrame(c.gpu)
}
for (let r = 0; r < ROUNDS; r++)
  for (const c of cases) {
    let t0 = performance.now()
    for (let f = 0; f < FRAMES; f++) c.cpu.step(dt)
    c.cpuMs.push((performance.now() - t0) / FRAMES)
    const g = []
    for (let f = 0; f < FRAMES; f++) g.push(await gpuFrame(c.gpu))
    c.gpuMs.push(median(g))
  }

// Parity: the same model from the same state, 3 frames on each (f32 on the GPU, f32 arrays on the CPU).
const pm = MODELS['jellyfish (GPU tier)']
const pc = new SoftXpbd(pm)
const pg = new SoftSolverGPU(device, pm, { initial: pc })
for (let f = 0; f < 3; f++) {
  pc.step(dt)
  const enc = device.createCommandEncoder()
  pg.step(enc, dt)
  device.queue.submit([enc.finish()])
}
const back = await pg.read()
let parity = 0
for (let i = 0; i < pm.n * 4; i += 4) parity = Math.max(parity, Math.hypot(back.P[i] - pc.P[i], back.P[i + 1] - pc.P[i + 1], back.P[i + 2] - pc.P[i + 2]))

const rows = cases.map((c) => ({
  model: c.name,
  characters: c.n,
  points: c.model.n,
  constraints: c.model.count,
  colours: c.model.colours.length,
  substeps: c.model.substeps,
  dispatches: c.gpu.plan.length,
  cpu_ms: +median(c.cpuMs).toFixed(3),
  gpu_ms: +median(c.gpuMs).toFixed(3),
}))
const result = {
  date: new Date().toISOString().slice(0, 10),
  hz: HZ,
  frames: FRAMES,
  rounds: ROUNDS,
  gpu: { adapter: adapter.info?.description || adapter.info?.device || 'unknown', timing: timing ? 'timestamp-query' : 'wall' },
  cpu: 'Node ' + process.version,
  parity_m_after_3_frames: parity,
  rows,
}
console.table(rows)
console.log('GPU', result.gpu, 'parity after 3 frames', parity.toExponential(2), 'm')
const out = arg('out')
if (out) writeFileSync(out, JSON.stringify(result, null, 1) + '\n')
for (const c of cases) c.gpu.destroy()
process.exit(0)
