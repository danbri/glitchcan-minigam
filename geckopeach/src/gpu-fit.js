// Geckopeach on WebGPU: formants of many vowel shapes at once.
//
// One GPU thread takes one candidate parameter vector [q0 q1 q2 q3 lipAp lipLen],
// builds its area function (as articulators.js shapeDiameters does for a
// vowel), sweeps the closed-form tract response (as transfer.js
// formantsCPU does) and returns F1..F3. The CPU code is the reference;
// tools/gpu-check.mjs compares the two.
//
// Real-time synthesis stays on the AudioWorklet: a GPU round trip per audio
// block costs more latency than the whole tract does on the CPU (about 2.5%
// of one core per voice, measured 2026-12-15). The GPU is for search: training,
// fitting a voice to a recording, and rendering many voices offline.

import { BOUNDS, W } from './fit.js'
import { GLOTTAL_REFLECTION, LIP } from './tract-core.js'
export { BOUNDS }

export const WGSL = /* wgsl */ `
struct Params { count: u32, n: u32, fs: f32, fMin: f32, fMax: f32, df: f32, rg: f32, loss: f32, lipSmall: f32, lipLarge: f32, lipArea: f32 };
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> cand: array<f32>;
@group(0) @binding(2) var<storage, read_write> outF: array<f32>;

const PI: f32 = 3.14159265358979;

fn neutralDiameter(x: f32) -> f32 {
  if (x < 0.06) { return 0.9 + (x / 0.06) * 0.5; }
  if (x < 0.12) { return 1.4 + ((x - 0.06) / 0.06) * 0.3; }
  return 1.7;
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  if (ci >= P.count) { return; }
  let n = P.n;
  var A: array<f32, 96>;
  let b = ci * 6u;
  let q0 = cand[b]; let q1 = cand[b + 1u]; let q2 = cand[b + 2u]; let q3 = cand[b + 3u];
  let lipAp = cand[b + 4u]; let lipLen = cand[b + 5u];
  for (var i = 0u; i < n; i++) {
    let x = (f32(i) + 0.5) / f32(n);
    var d = neutralDiameter(x);
    if (x > 0.08 && x < 0.99) {
      let u = (x - 0.08) / (0.99 - 0.08);
      let taper = min(1.0, min(4.0 * u, 6.0 * (1.0 - u)));
      let m = q0 * cos(PI * u) + q1 * cos(2.0 * PI * u) + q2 * cos(3.0 * PI * u) + q3 * cos(4.0 * PI * u);
      d += m * taper;
    }
    d = max(0.08, d);
    let cover = clamp((f32(i + 1u) / f32(n) - (1.0 - lipLen)) * f32(n), 0.0, 1.0);
    d = d * (1.0 - cover) + min(d, max(0.0, lipAp)) * cover;
    A[i] = d * d;
  }
  // Sweep |H|; keep the first three peaks.
  var found = 0u;
  var m2 = -1e30; var m1 = -1e30;
  var F = vec3<f32>(P.fMax, P.fMax, P.fMax);
  let g = P.loss;
  let rl = P.lipSmall - (P.lipSmall - P.lipLarge) * min(1.0, max(0.0, A[n - 1u]) / P.lipArea);
  var f = P.fMin;
  loop {
    if (f > P.fMax || found >= 3u) { break; }
    let th = 2.0 * PI * f / (P.fs * 2.0);
    let zr = cos(th); let zi = sin(th);
    var Rr = 1.0; var Ri = 0.0;
    var Lr = g * zr * rl; var Li = -g * zi * rl;
    for (var i = n - 1u; i >= 1u; i--) {
      let a = A[i - 1u]; let bb = A[i];
      let k = (a - bb) / (a + bb);
      let zRr = (zr * Rr - zi * Ri) / g;
      let zRi = (zr * Ri + zi * Rr) / g;
      let pr = (zRr + k * Lr) / (1.0 + k);
      let pi = (zRi + k * Li) / (1.0 + k);
      let tr = k * pr + (1.0 - k) * Lr;
      let ti = k * pi + (1.0 - k) * Li;
      Lr = g * (zr * tr + zi * ti);
      Li = g * (zr * ti - zi * tr);
      Rr = pr; Ri = pi;
    }
    let Sr = (zr * Rr - zi * Ri) / g - P.rg * Lr;
    let Si = (zr * Ri + zi * Rr) / g - P.rg * Li;
    let mag = ((1.0 - rl) * A[n - 1u]) / sqrt(Sr * Sr + Si * Si);
    let m = 20.0 * log(mag + 1e-12) / log(10.0);
    if (m1 > m2 && m1 >= m && f - 2.0 * P.df >= P.fMin) {
      let den = m2 - 2.0 * m1 + m;
      var off = 0.0;
      if (den != 0.0) { off = 0.5 * (m2 - m) / den; }
      F[found] = f - P.df + off * P.df;
      found++;
    }
    m2 = m1; m1 = m;
    f += P.df;
  }
  outF[ci * 3u] = F.x; outF[ci * 3u + 1u] = F.y; outF[ci * 3u + 2u] = F.z;
}
`

export async function getDevice(gpu = globalThis.navigator?.gpu) {
  if (!gpu) return null
  const adapter = await gpu.requestAdapter()
  if (!adapter) return null
  return adapter.requestDevice()
}

// Returns { run(params: Float32Array (m*6), n, fs) -> Promise<Float32Array (m*3)> }.
export async function createFormantKernel(device) {
  const module = device.createShaderModule({ code: WGSL })
  const info = await module.getCompilationInfo?.()
  const errs = info ? info.messages.filter((m) => m.type === 'error') : []
  if (errs.length) throw new Error('WGSL: ' + errs.map((m) => `${m.lineNum}:${m.message}`).join('; '))
  const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } })
  return {
    async run(params, n, fs, o = {}) {
      if (n > 96) throw new Error('n > 96 sections')
      const m = params.length / 6
      const ub = new ArrayBuffer(44)
      const u32 = new Uint32Array(ub)
      const f32 = new Float32Array(ub)
      u32[0] = m
      u32[1] = n
      f32[2] = fs
      f32[3] = o.fMin ?? 80
      f32[4] = o.fMax ?? 5000
      f32[5] = o.df ?? 10
      f32[6] = o.glottalReflection ?? GLOTTAL_REFLECTION
      f32[7] = o.loss ?? 0.9995
      f32[8] = LIP.small
      f32[9] = LIP.large
      f32[10] = LIP.area
      const uni = device.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      device.queue.writeBuffer(uni, 0, ub)
      const inB = device.createBuffer({ size: params.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
      device.queue.writeBuffer(inB, 0, params)
      const outB = device.createBuffer({ size: m * 12, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC })
      const read = device.createBuffer({ size: m * 12, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST })
      const bind = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uni } },
          { binding: 1, resource: { buffer: inB } },
          { binding: 2, resource: { buffer: outB } },
        ],
      })
      const enc = device.createCommandEncoder()
      const pass = enc.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, bind)
      pass.dispatchWorkgroups(Math.ceil(m / 64))
      pass.end()
      enc.copyBufferToBuffer(outB, 0, read, 0, m * 12)
      device.queue.submit([enc.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const res = new Float32Array(read.getMappedRange().slice(0))
      read.unmap()
      for (const b of [uni, inB, outB, read]) b.destroy()
      return res
    },
  }
}


// Random search on the GPU: the best few of `count` candidates for a target
// [F1, F2, F3], as starting points for a local fit on the CPU.
export async function searchVowel(kernel, target, n, fs, { count = 16384, keep = 4, rng = Math.random } = {}) {
  const p = new Float32Array(count * 6)
  for (let i = 0; i < count; i++) for (let j = 0; j < 6; j++) p[i * 6 + j] = BOUNDS[j][0] + (BOUNDS[j][1] - BOUNDS[j][0]) * rng()
  const F = await kernel.run(p, n, fs)
  const scored = []
  for (let i = 0; i < count; i++) {
    let e = 0
    for (let k = 0; k < 3; k++) e += W[k] * Math.log(F[i * 3 + k] / target[k]) ** 2
    scored.push([e, i])
  }
  scored.sort((a, b) => a[0] - b[0])
  return scored.slice(0, keep).map(([e, i]) => ({ err: e, p: Array.from(p.subarray(i * 6, i * 6 + 6)), F: Array.from(F.subarray(i * 3, i * 3 + 3)) }))
}
