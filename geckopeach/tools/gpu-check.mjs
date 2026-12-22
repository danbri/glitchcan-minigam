// Check the Geckopeach WebGPU kernel against the CPU reference, in Node with
// Dawn (npm package "webgpu"); in this container Dawn runs on Mesa lavapipe.
//   cd <scratch> && npm i webgpu && apt-get install -y mesa-vulkan-drivers
//   GECKO_WEBGPU=<scratch>/node_modules/webgpu/index.js node geckopeach/tools/gpu-check.mjs
// Prints the largest GPU-CPU formant difference over random shapes and the
// throughput. Also exports gpuSeeds() for train-vowels.mjs --gpu.
// Background: the geckopeach skill, "WebGPU".
import { fileURLToPath } from 'node:url'
import { createFormantKernel, searchVowel, BOUNDS } from '../src/gpu-fit.js'
import { shapeDiameters, diametersToAreas, GEOMETRIES } from '../src/articulators.js'
import { formantsCPU, DEFAULTS } from '../src/transfer.js'
import { paramsToState } from './train-vowels.mjs'
import { sectionsFor } from '../src/tract-core.js'

let kernelP = null
async function kernel() {
  if (kernelP) return kernelP
  kernelP = (async () => {
    const path = process.env.GECKO_WEBGPU
    if (!path) throw new Error('set GECKO_WEBGPU to the webgpu package index.js')
    const { create, globals } = await import(path)
    Object.assign(globalThis, globals)
    const gpu = create([])
    const adapter = await gpu.requestAdapter()
    if (!adapter) throw new Error('no WebGPU adapter')
    const device = await adapter.requestDevice()
    // Keep the instance, adapter and device reachable: when Dawn's objects
    // are garbage collected mid-run, Node crashes (segmentation fault).
    globalThis.__geckoGpu = { gpu, adapter, device }
    const info = adapter.info || {}
    return { k: await createFormantKernel(device), info }
  })()
  return kernelP
}

export async function gpuSeeds(target, n, fs, geom = null) {
  const { k } = await kernel()
  return (await searchVowel(k, target, n, fs, { count: 16384, keep: 3, geom })).map((s) => s.p)
}

async function main() {
  const { k, info } = await kernel()
  console.log('adapter', info.vendor || '', info.architecture || '', info.description || '')
  const fs = 48000
  const n = sectionsFor(15.8, fs)
  const m = 512
  const p = new Float32Array(m * 6)
  for (let i = 0; i < m; i++) for (let j = 0; j < 6; j++) p[i * 6 + j] = BOUNDS[j][0] + (BOUNDS[j][1] - BOUNDS[j][0]) * Math.random()
  const F = await k.run(p, n, fs)
  let worst = 0
  let sum = 0
  let cnt = 0
  for (let i = 0; i < m; i++) {
    const c = formantsCPU(diametersToAreas(shapeDiameters(paramsToState(Array.from(p.subarray(i * 6, i * 6 + 6))), n)), fs, 3)
    for (let j = 0; j < 3; j++) {
      const d = Math.abs(F[i * 3 + j] - c[j])
      worst = Math.max(worst, d)
      sum += d
      cnt++
    }
  }
  console.log(`GPU vs CPU over ${m} random shapes: mean |dF| ${(sum / cnt).toFixed(2)} Hz, max ${worst.toFixed(2)} Hz`)
  // The same with a non-uniformly scaled tract (articulators.js tractWarp; woman length and pharynx ratio).
  {
    const geom = { pharynx: 0.9 }
    const nw = sectionsFor(13.5, fs)
    const Fw = await k.run(p, nw, fs, { geom })
    let ww = 0
    for (let i = 0; i < m; i++) {
      const c = formantsCPU(diametersToAreas(shapeDiameters(paramsToState(Array.from(p.subarray(i * 6, i * 6 + 6))), nw, undefined, geom)), fs, 3)
      for (let j = 0; j < 3; j++) ww = Math.max(ww, Math.abs(Fw[i * 3 + j] - c[j]))
    }
    console.log(`GPU vs CPU, warped tract (pharynx 0.9, ${nw} sections): max |dF| ${ww.toFixed(2)} Hz`)
    worst = Math.max(worst, ww)
  }
  // The same for every per-voice tract geometry (articulators.js GEOMETRIES).
  for (const [name, geom] of Object.entries(GEOMETRIES)) {
    const ng = sectionsFor(geom.tractCm, fs)
    const Fg = await k.run(p, ng, fs, { geom })
    let wg = 0
    for (let i = 0; i < m; i++) {
      const c = formantsCPU(diametersToAreas(shapeDiameters(paramsToState(Array.from(p.subarray(i * 6, i * 6 + 6))), ng, undefined, geom)), fs, 3, { ...DEFAULTS, geom })
      for (let j = 0; j < 3; j++) wg = Math.max(wg, Math.abs(Fg[i * 3 + j] - c[j]))
    }
    console.log(`GPU vs CPU, geometry ${name} (${ng} sections): max |dF| ${wg.toFixed(2)} Hz`)
    worst = Math.max(worst, wg)
  }
  // The same with the lateral branch open (tract-core.js LATERAL_KNOBS; transfer.js o.lat).
  {
    const lat = 0.3
    const Fl = await k.run(p, n, fs, { lat })
    let wl = 0
    for (let i = 0; i < m; i++) {
      const c = formantsCPU(diametersToAreas(shapeDiameters(paramsToState(Array.from(p.subarray(i * 6, i * 6 + 6))), n)), fs, 3, { ...DEFAULTS, lat })
      for (let j = 0; j < 3; j++) wl = Math.max(wl, Math.abs(Fl[i * 3 + j] - c[j]))
    }
    console.log(`GPU vs CPU, lateral branch ${lat} cm^2: max |dF| ${wl.toFixed(2)} Hz`)
    worst = Math.max(worst, wl)
  }
  for (const count of [4096, 16384]) {
    const q = new Float32Array(count * 6).map((_, i) => BOUNDS[i % 6][0] + (BOUNDS[i % 6][1] - BOUNDS[i % 6][0]) * Math.random())
    const t = performance.now()
    await k.run(q, n, fs)
    const ms = performance.now() - t
    console.log(`${count} shapes x 493 frequencies x ${n} sections: ${ms.toFixed(0)} ms on GPU`)
  }
  const t = performance.now()
  for (let i = 0; i < 256; i++) formantsCPU(diametersToAreas(shapeDiameters(paramsToState(Array.from(p.subarray(i * 6, i * 6 + 6))), n)), fs, 3)
  console.log(`256 shapes on one CPU core: ${(performance.now() - t).toFixed(0)} ms`)
  process.exit(worst < 15 ? 0 : 1)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
