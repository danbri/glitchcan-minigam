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
import { GLOTTAL_REFLECTION, LIP, ACOUSTIC, SOUND_SPEED, sideJunction, sideSections, sideAreaOf, viscousOf, latJunction, latSections, wallJunctions, RHO_C } from './tract-core.js'
import { LARYNX, PHARYNX_U, MODE_START } from './articulators.js'
export { BOUNDS }

// Built at kernel creation from ACOUSTIC (tract-core.js) and LARYNX
// (articulators.js), so it follows the CPU model when those change.
// geom: optional { pharynx } (articulators.js tractWarp; the warp code is emitted only for pharynx != 1) or a tract
// geometry of articulators.js GEOMETRIES (larynx, side, modeStart, modes; rg is a uniform, set in run()).
const warpWgsl = (geom) => {
  const r = geom?.pharynx
  if (!r || r === 1) return 'fn warp(x: f32) -> f32 { return x; }\nconst WARPED: bool = false;'
  const f = (PHARYNX_U * r) / (PHARYNX_U * r + (1 - PHARYNX_U))
  return `const PU: f32 = ${PHARYNX_U}; const PF: f32 = ${f};
fn warp(x: f32) -> f32 { if (x < PF) { return x * PU / PF; } return PU + (x - PF) * (1.0 - PU) / (1.0 - PF); }
const WARPED: bool = true;`
}
// The mode sum of shapeDiameters: 4 weights on cos 1-4, or geom.modes (4 rows of J cosine weights).
const modesWgsl = (geom) => {
  const M = geom?.modes || [0, 1, 2, 3].map((k) => [0, 1, 2, 3].map((j) => +(j === k)))
  return M[0].map((_, j) => `(${M.map((r, k) => `q${k} * ${num(r[j])}`).join(' + ')}) * cos(${j + 1}.0 * PI * u)`).join(' + ')
}
const num = (x) => `(${Number(x).toFixed(8)})`
// lat: lateral branch port area (cm^2; transfer.js o.lat), a constant of the kernel; 0 = shut (vowels).
export const wgslSource = (n, geom = null, lat = 0) => /* wgsl */ `
struct Params { count: u32, n: u32, fs: f32, fMin: f32, fMax: f32, df: f32, rg: f32, loss: f32, lipSmall: f32, lipLarge: f32, lipArea: f32 };
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> cand: array<f32>;
@group(0) @binding(2) var<storage, read_write> outF: array<f32>;

const PI: f32 = 3.14159265358979;

const MODE_START: f32 = ${geom?.modeStart ?? MODE_START};
const LX_LEN: f32 = ${(geom?.larynx || LARYNX).len};
const LX_D0: f32 = ${(geom?.larynx || LARYNX).d0};
const LX_D1: f32 = ${(geom?.larynx || LARYNX).d1};
const LX_RAMP: f32 = ${(geom?.larynx || LARYNX).ramp};
const RADIATION: bool = ${ACOUSTIC.radiation ? 'true' : 'false'};
const RAD_L: f32 = ${(ACOUSTIC.radScale * 8) / (3 * Math.PI ** 1.5 * SOUND_SPEED)};
const SIDE_A: f32 = ${sideAreaOf(geom)};
const SIDE_AT: u32 = ${sideJunction(n, geom)}u;
const SIDE_M2: f32 = ${2 * sideSections(n, geom)};
// Lateral branch (tract-core.js latJunction, latSections; transfer.js o.lat).
const LAT_A: f32 = ${+lat > 0 ? +lat : 0};
const LAT_AT: u32 = ${latJunction(n, geom)}u;
const LAT_M2: f32 = ${2 * latSections(n)};
const VISC: f32 = ${viscousOf(geom) || 0};
const VISC_MIN_R: f32 = ${ACOUSTIC.viscousMinR ?? 0.05};
const HF_D: f32 = ${ACOUSTIC.hfLoss || 0};
// Wall ports (tract-core.js wallJunctions, wallPortArea, wallFilter).
const WALL: f32 = ${ACOUSTIC.wall || 0};
const WALL_EVERY: u32 = ${ACOUSTIC.wallEvery || 3}u;
const WALL_SKIP1: u32 = ${Math.round(n * 0.4)}u;
const WALL_SKIP2: u32 = ${sideAreaOf(geom) > 0 ? sideJunction(n, geom) : 100000}u;
const WALL_MIN_A: f32 = ${ACOUSTIC.wallMinA ?? 1};
const WALL_K: f32 = ${((ACOUSTIC.wall || 0) * RHO_C * (ACOUSTIC.wallEvery || 3) * SOUND_SPEED) / (2 * (ACOUSTIC.wallRes || 1000))};
const WALL_MASS: f32 = ${ACOUSTIC.wallMass ?? 1.5};
const WALL_RES: f32 = ${ACOUSTIC.wallRes ?? 1000};
fn isWall(i: u32) -> bool { return WALL > 0.0 && i % WALL_EVERY == 0u && i != WALL_SKIP1 && i != WALL_SKIP2; }
const HF_HZ: f32 = ${ACOUSTIC.hfLossHz || 2000};
${warpWgsl(geom)}

// Per-section loss (tract-core.js sectionLoss): flat loss times exp(-VISC dx / r).
fn gsec(a: f32, g: f32) -> f32 {
  if (VISC <= 0.0) { return g; }
  let r = max(VISC_MIN_R, sqrt(max(0.0, a) / PI));
  return g * exp(-VISC * (${SOUND_SPEED}.0 / (P.fs * 2.0)) / r);
}

fn neutralDiameter(x: f32) -> f32 {
  if (x < LX_LEN) { return LX_D0 + (x / LX_LEN) * (LX_D1 - LX_D0); }
  if (x < LX_LEN + LX_RAMP) { return LX_D1 + ((x - LX_LEN) / LX_RAMP) * (1.7 - LX_D1); }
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
    let x = warp((f32(i) + 0.5) / f32(n));
    var d = neutralDiameter(x);
    if (x > MODE_START && x < 0.99) {
      let u = (x - MODE_START) / (0.99 - MODE_START);
      let taper = min(1.0, min(4.0 * u, 6.0 * (1.0 - u)));
      let m = ${modesWgsl(geom)};
      d += m * taper;
    }
    d = max(0.08, d);
    var cover = clamp((f32(i + 1u) / f32(n) - (1.0 - lipLen)) * f32(n), 0.0, 1.0);
    if (WARPED) {
      let u1 = warp(f32(i + 1u) / f32(n));
      cover = clamp((u1 - (1.0 - lipLen)) / (u1 - warp(f32(i) / f32(n))), 0.0, 1.0);
    }
    d = d * (1.0 - cover) + min(d, max(0.0, lipAp)) * cover;
    A[i] = d * d;
  }
  // Sweep |H|; keep the first three peaks.
  var found = 0u;
  var m2 = -1e30; var m1 = -1e30;
  var F = vec3<f32>(P.fMax, P.fMax, P.fMax);
  let g = P.loss;
  let rl0 = P.lipSmall - (P.lipSmall - P.lipLarge) * min(1.0, max(0.0, A[n - 1u]) / P.lipArea);
  // Lip radiation filter (tract-core.js lipFilter), at the audio rate.
  let K = 2.0 * P.fs * RAD_L * sqrt(max(1e-4, A[n - 1u]));
  let rr = 128.0 / (9.0 * PI * PI);
  let d0 = K * (rr + 1.0) + rr;
  let c0 = (K * (rr - 1.0) - rr) / d0;
  let c1 = (-K * (rr - 1.0) - rr) / d0;
  let c2 = (-K * (rr + 1.0) + rr) / d0;
  var f = P.fMin;
  loop {
    if (f > P.fMax || found >= 3u) { break; }
    let th = 2.0 * PI * f / (P.fs * 2.0);
    let zr = cos(th); let zi = sin(th);
    var rlr = rl0; var rli = 0.0;
    if (RADIATION) {
      let wr = cos(2.0 * th); let wi = sin(2.0 * th);
      let nr = c0 + c1 * wr; let ni = -c1 * wi;
      let dr = 1.0 + c2 * wr; let di = -c2 * wi;
      let dd = dr * dr + di * di;
      rlr = (nr * dr + ni * di) / dd;
      rli = (ni * dr - nr * di) / dd;
    }
    let gm = pow(g, SIDE_M2);
    let Gr0 = gm * cos(SIDE_M2 * th); let Gi0 = -gm * sin(SIDE_M2 * th);
    let lm = pow(g, LAT_M2);
    let Lgr = lm * cos(LAT_M2 * th); let Lgi = -lm * sin(LAT_M2 * th);
    // Wall port reflection W = G(w) / w, G = (b0 + b1/w) / (1 + a1/w), c = fs mass / res.
    var Wr = 0.0; var Wi = 0.0;
    if (WALL > 0.0) {
      let cw = P.fs * WALL_MASS / WALL_RES;
      let b0 = cw / (1.0 + cw); let b1 = -cw / (1.0 + cw); let a1 = (1.0 - cw) / (1.0 + cw);
      let w2r = cos(2.0 * th); let w2i = sin(2.0 * th);
      let nr = b0 + b1 * w2r; let ni = -b1 * w2i;
      let dr = 1.0 + a1 * w2r; let di = -a1 * w2i;
      let dd = dr * dr + di * di;
      let gr = (nr * dr + ni * di) / dd; let gi2 = (ni * dr - nr * di) / dd;
      Wr = gr * w2r + gi2 * w2i; Wi = gi2 * w2r - gr * w2i;
    }
    var Rr = 1.0; var Ri = 0.0;
    let gl = gsec(A[n - 1u], g);
    var Lr = gl * (zr * rlr + zi * rli); var Li = gl * (zr * rli - zi * rlr);
    for (var i = n - 1u; i >= 1u; i--) {
      let a = A[i - 1u]; let bb = A[i];
      let gc = gsec(bb, g);
      let zRr = (zr * Rr - zi * Ri) / gc;
      let zRi = (zr * Ri + zi * Rr) / gc;
      var pr: f32; var pi: f32; var tr: f32; var ti: f32;
      let wall = isWall(i);
      let latj = LAT_A > 0.0 && i == LAT_AT;
      if ((SIDE_A > 0.0 && i == SIDE_AT) || wall || latj) {
        var Gr = Gr0; var Gi = Gi0; var SA = SIDE_A;
        if (latj) {
          Gr = Lgr; Gi = Lgi; SA = LAT_A;
        } else if (wall) {
          Gr = Wr; Gi = Wi;
          SA = WALL_K * 2.0 * sqrt(PI * max(WALL_MIN_A, (a + bb) / 2.0)) / P.fs;
        }
        let jr = zRr + Lr; let ji = zRi + Li;
        let er = 1.0 + Gr; let ei = Gi;
        let ee = er * er + ei * ei;
        let qr = (Gr * er + Gi * ei) / ee; let qi = (Gi * er - Gr * ei) / ee;
        let sr = jr * qr - ji * qi; let si = jr * qi + ji * qr;
        let h = (a + bb + SA) / 2.0;
        pr = (h * jr - bb * Lr - SA * sr) / a;
        pi = (h * ji - bb * Li - SA * si) / a;
        tr = jr - pr; ti = ji - pi;
      } else {
        let k = (a - bb) / (a + bb);
        pr = (zRr + k * Lr) / (1.0 + k);
        pi = (zRi + k * Li) / (1.0 + k);
        tr = k * pr + (1.0 - k) * Lr;
        ti = k * pi + (1.0 - k) * Li;
      }
      let gp = gsec(a, g);
      Lr = gp * (zr * tr + zi * ti);
      Li = gp * (zr * ti - zi * tr);
      Rr = pr; Ri = pi;
    }
    let g0 = gsec(A[0], g);
    // Glottal-end high shelf (tract-core.js glottalShelf): rg H(w), H = k (1 - p/w) / (1 - q/w), w = z^2.
    var gr = P.rg; var gim = 0.0;
    if (HF_D > 0.0) {
      let q = exp(-2.0 * PI * HF_HZ / P.fs);
      let aa = (1.0 - HF_D) * (1.0 + q) / (1.0 - q);
      let p = (aa - 1.0) / (aa + 1.0);
      let k = (1.0 - q) / (1.0 - p);
      let w2r = cos(2.0 * th); let w2i = sin(2.0 * th);
      let nr = 1.0 - p * w2r; let ni = p * w2i;
      let dr = 1.0 - q * w2r; let di = q * w2i;
      let dd = dr * dr + di * di;
      gr = P.rg * k * (nr * dr + ni * di) / dd;
      gim = P.rg * k * (ni * dr - nr * di) / dd;
    }
    let Sr = (zr * Rr - zi * Ri) / g0 - (gr * Lr - gim * Li);
    let Si = (zr * Ri + zi * Rr) / g0 - (gr * Li + gim * Lr);
    let mag = (sqrt((1.0 - rlr) * (1.0 - rlr) + rli * rli) * A[n - 1u]) / sqrt(Sr * Sr + Si * Si);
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
  // One pipeline per section count (the side branch place and length depend on n).
  const pipes = new Map()
  async function pipelineFor(n, geom, lat = 0) {
    const key = n + '/' + JSON.stringify(geom) + '/' + lat
    if (pipes.has(key)) return pipes.get(key)
    const module = device.createShaderModule({ code: wgslSource(n, geom, lat) })
    const info = await module.getCompilationInfo?.()
    const errs = info ? info.messages.filter((m) => m.type === 'error') : []
    if (errs.length) throw new Error('WGSL: ' + errs.map((m) => `${m.lineNum}:${m.message}`).join('; '))
    const p = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } })
    pipes.set(key, p)
    return p
  }
  return {
    async run(params, n, fs, o = {}) {
      if (n > 96) throw new Error('n > 96 sections')
      const pipeline = await pipelineFor(n, o.geom, o.lat || 0)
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
      f32[6] = o.geom?.rg ?? o.glottalReflection ?? GLOTTAL_REFLECTION
      f32[7] = o.loss ?? ACOUSTIC.loss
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
export async function searchVowel(kernel, target, n, fs, { count = 16384, keep = 4, rng = Math.random, geom = null } = {}) {
  const p = new Float32Array(count * 6)
  for (let i = 0; i < count; i++) for (let j = 0; j < 6; j++) p[i * 6 + j] = BOUNDS[j][0] + (BOUNDS[j][1] - BOUNDS[j][0]) * rng()
  const F = await kernel.run(p, n, fs, { geom })
  const scored = []
  for (let i = 0; i < count; i++) {
    let e = 0
    for (let k = 0; k < 3; k++) e += W[k] * Math.log(F[i * 3 + k] / target[k]) ** 2
    scored.push([e, i])
  }
  scored.sort((a, b) => a[0] - b[0])
  return scored.slice(0, keep).map(([e, i]) => ({ err: e, p: Array.from(p.subarray(i * 6, i * 6 + 6)), F: Array.from(F.subarray(i * 3, i * 3 + 3)) }))
}
