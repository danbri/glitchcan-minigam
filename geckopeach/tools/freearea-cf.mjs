// Closed-form frame fits for the free-area study (no time-domain render): the spectrum of a steady voiced frame is
// sum_h |G(h f0)|^2 |H(h f0)|^2 spread by the 25 ms Hann window into the 40 log-mel bands, with H from the same
// discrete Kelly-Lochbaum line that tract-core.js runs (transfer.js, exact for the oral tube: `check`) and G the LF pulse
// of tract-core.js. Per frame, Levenberg-Marquardt with many iterations, so the floor is the parametrisation's, not the
// optimiser's.
//   node geckopeach/tools/freearea-cf.mjs check                     # respX == transfer.js; transfer.js == Tract impulse response
//   node geckopeach/tools/freearea-cf.mjs calib <dir> [--n 25]      # closed form at B's state vs the B render
//   nice -n 10 node geckopeach/tools/freearea-cf.mjs fit <dir> <stage> <out.json> [--n 25] [--every 2] [--iters 25]
// stages: shape (the 4-mode articulator model, loose bounds, + Rd), free<J> (J log-area cosines + Rd, e.g. free12,
// free24, free43), src<J> (free<J> + tilt, breath-noise level and band centre, LF return phase), tilt<J> (src<J>
// without the noise), len<J> (free<J> on a
// 17.2 cm tube), lat<J> (free<J> + a closed side branch: place, length and area; the lateral test).
// Frames: vowels, /l/, /r/, /w y/, voiced, every <every>th 10 ms frame. Results, method: docs/geckopeach-freearea-20261220.md.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { planB, logMel, normStats } from './ceiling.mjs'
import { readWav16, norm07 } from './copysynth.mjs'
import { writeWav } from './analysis.mjs'
import { FreeEngine, FCLASS } from './freearea.mjs'
import { VOICES, VOICE_KNOBS } from '../src/voices.js'
import { responseAt, DEFAULTS } from '../src/transfer.js'
import { Tract, sectionsFor, lfShape, lfValue, wallJunctions, wallPortArea, wallFilter, glottalShelf, sectionLoss, STEPS_PER_SAMPLE, GLOTTAL_REFLECTION, lipReflectionFor, ACOUSTIC, lipFilter, sideJunction, sideSections, latJunction, latSections, SOURCE_KNOBS } from '../src/tract-core.js'
import { shapeDiameters, diametersToAreas, ART } from '../src/articulators.js'

const VOICE = VOICES.man
const FS = 48000
const N_MEL = 40
const HOP = 0.01
const CLASS_OF = Object.fromEntries(Object.entries(FCLASS).flatMap(([k, v]) => v.split(' ').map((p) => [p, k])))

// ---------- transfer.js responseAt with one extra closed side branch (ext: { at, m, area }) ----------
const lipC = new Float64Array(3)
const shC = new Float64Array(3)
export function respX(areas, f, fs, ext = null) {
  const n = areas.length
  const th = (2 * Math.PI * f) / (fs * STEPS_PER_SAMPLE)
  const zr = Math.cos(th)
  const zi = Math.sin(th)
  const g = ACOUSTIC.loss
  const per = ACOUSTIC.viscous > 0
  const gi = per ? (i) => sectionLoss(areas[i], fs) : () => g
  let rlr = lipReflectionFor(areas[n - 1])
  let rli = 0
  if (ACOUSTIC.radiation) {
    lipFilter(areas[n - 1], fs, lipC)
    const wr = Math.cos(2 * th)
    const wi = Math.sin(2 * th)
    const nr = lipC[0] + lipC[1] * wr
    const ni = -lipC[1] * wi
    const dr = 1 + lipC[2] * wr
    const di = -lipC[2] * wi
    const dd = dr * dr + di * di
    rlr = (nr * dr + ni * di) / dd
    rli = (ni * dr - nr * di) / dd
  }
  const closedBranch = (m) => {
    const m2 = 2 * m
    const mag = g ** m2
    return [mag * Math.cos(m2 * th), -mag * Math.sin(m2 * th)]
  }
  const sa0 = ACOUSTIC.sideArea
  const sp = sa0 > 0 ? sideJunction(n) : -1
  const [Gr0, Gi0] = sa0 > 0 ? closedBranch(sideSections(n)) : [0, 0]
  const [Gxr, Gxi] = ext ? closedBranch(ext.m) : [0, 0]
  const wj = wallJunctions(n)
  const wset = wj.length ? new Set(wj) : null
  let Wr = 0
  let Wi = 0
  if (wset) {
    const [b0, b1, a1] = wallFilter(fs)
    const wr = Math.cos(2 * th)
    const wi = Math.sin(2 * th)
    const nr = b0 + b1 * wr
    const ni = -b1 * wi
    const dr = 1 + a1 * wr
    const di = -a1 * wi
    const dd = dr * dr + di * di
    const gr = (nr * dr + ni * di) / dd
    const gi2 = (ni * dr - nr * di) / dd
    Wr = gr * wr + gi2 * wi
    Wi = gi2 * wr - gr * wi
  }
  let Rr = 1
  let Ri = 0
  let Lr = gi(n - 1) * (zr * rlr + zi * rli)
  let Li = gi(n - 1) * (zr * rli - zi * rlr)
  for (let i = n - 1; i >= 1; i--) {
    const a = areas[i - 1]
    const b = areas[i]
    const gc = gi(i)
    const zRr = (zr * Rr - zi * Ri) / gc
    const zRi = (zr * Ri + zi * Rr) / gc
    let pr, pi, tr, ti
    const isWall = wset && wset.has(i)
    const isExt = ext && i === ext.at
    if (i === sp || isWall || isExt) {
      // Three-port; for a junction that is two of these, the extra branch wins (callers avoid that).
      const Gr = isExt ? Gxr : isWall ? Wr : Gr0
      const Gi = isExt ? Gxi : isWall ? Wi : Gi0
      const sa = isExt ? ext.area : isWall ? wallPortArea(a, b, fs) : sa0
      const jr = zRr + Lr
      const ji = zRi + Li
      const er = 1 + Gr
      const ei = Gi
      const ee = er * er + ei * ei
      const qr = (Gr * er + Gi * ei) / ee
      const qi = (Gi * er - Gr * ei) / ee
      const sr = jr * qr - ji * qi
      const si = jr * qi + ji * qr
      const h = (a + b + sa) / 2
      pr = (h * jr - b * Lr - sa * sr) / a
      pi = (h * ji - b * Li - sa * si) / a
      tr = jr - pr
      ti = ji - pi
    } else {
      const k = (a - b) / (a + b)
      pr = (zRr + k * Lr) / (1 + k)
      pi = (zRi + k * Li) / (1 + k)
      tr = k * pr + (1 - k) * Lr
      ti = k * pi + (1 - k) * Li
    }
    const gp = gi(i - 1)
    Lr = gp * (zr * tr + zi * ti)
    Li = gp * (zr * ti - zi * tr)
    Rr = pr
    Ri = pi
  }
  const g0 = gi(0)
  let gr = GLOTTAL_REFLECTION
  let gim = 0
  if (glottalShelf(fs, shC)) {
    const [k, p, q] = shC
    const wr = Math.cos(2 * th)
    const wi = Math.sin(2 * th)
    const nr = 1 - p * wr
    const ni = p * wi
    const dr = 1 - q * wr
    const di = q * wi
    const dd = dr * dr + di * di
    gr = (GLOTTAL_REFLECTION * k * (nr * dr + ni * di)) / dd
    gim = (GLOTTAL_REFLECTION * k * (ni * dr - nr * di)) / dd
  }
  const Sr = (zr * Rr - zi * Ri) / g0 - (gr * Lr - gim * Li)
  const Si = (zr * Ri + zi * Rr) / g0 - (gr * Li + gim * Lr)
  return (Math.hypot(1 - rlr, rli) * areas[n - 1]) / Math.hypot(Sr, Si)
}

// ---------- analysis model: harmonics through the 25 ms Hann window into the mel bank ----------
export function makeAna(fs) {
  const win = Math.round(0.025 * fs)
  let nfft = 1
  while (nfft < win) nfft <<= 1
  const han = Float64Array.from({ length: win }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (win - 1)))
  // |W(d)|^2 for d = 0..400 Hz, 1 Hz steps.
  const W2 = new Float64Array(401)
  for (let d = 0; d <= 400; d++) {
    let re = 0
    let im = 0
    for (let i = 0; i < win; i++) {
      re += han[i] * Math.cos((2 * Math.PI * d * i) / fs)
      im -= han[i] * Math.sin((2 * Math.PI * d * i) / fs)
    }
    W2[d] = re * re + im * im
  }
  const mel = (f) => 2595 * Math.log10(1 + f / 700)
  const inv = (m) => 700 * (10 ** (m / 2595) - 1)
  const pts = []
  for (let i = 0; i < N_MEL + 2; i++) pts.push(inv(mel(60) + ((mel(7600) - mel(60)) * i) / (N_MEL + 1)))
  const nb = nfft / 2 + 1
  const bank = []
  for (let m = 0; m < N_MEL; m++) {
    const w = []
    for (let k = 0; k < nb; k++) {
      const f = (k * fs) / nfft
      if (f > pts[m] && f < pts[m + 2]) w.push([k, f <= pts[m + 1] ? (f - pts[m]) / (pts[m + 1] - pts[m]) : (pts[m + 2] - f) / (pts[m + 2] - pts[m + 1])])
    }
    bank.push(w)
  }
  return { fs, nfft, df: fs / nfft, W2, bank, nb, winSum2: han.reduce((s, v) => s + v * v, 0) }
}

// LF pulse harmonics |G_h|^2 (h = 1..H) for shape sh.
function lfHarm(sh, H, N = 256) {
  const v = new Float64Array(N)
  for (let i = 0; i < N; i++) v[i] = lfValue(sh, i / N)
  const out = new Float64Array(H + 1)
  for (let h = 1; h <= H; h++) {
    let re = 0
    let im = 0
    for (let i = 0; i < N; i++) {
      re += v[i] * Math.cos((2 * Math.PI * h * i) / N)
      im -= v[i] * Math.sin((2 * Math.PI * h * i) / N)
    }
    out[h] = (re * re + im * im) / (N * N)
  }
  return out
}

const bins = new Float64Array(4096)
let ANA16 = null
// 40-band log-mel (dB) of a steady frame. src: { Rd, ret, f0, tilt, noise, noiseHz }; ext: side branch.
export function modelFrame(areas, src, ana, ext = null) {
  const { df, W2, bank, nb } = ana
  const f0 = src.f0
  const H = Math.floor(7800 / f0)
  const sh = lfShape(src.Rd, VOICE_KNOBS.returnPhase * (src.ret ?? 1))
  const G = lfHarm(sh, H)
  bins.fill(0, 0, nb)
  const tilt = src.tilt || 0
  const tiltAt = (f) => {
    const w = (2 * Math.PI * f) / FS
    return 1 + tilt * tilt - 2 * tilt * Math.cos(w)
  }
  for (let h = 1; h <= H; h++) {
    const f = h * f0
    const Hf = respX(areas, f, FS, ext)
    const P = G[h] * Hf * Hf * tiltAt(f)
    const kc = f / df
    const k0 = Math.max(0, Math.ceil(kc - 400 / df))
    const k1 = Math.min(nb - 1, Math.floor(kc + 400 / df))
    for (let k = k0; k <= k1; k++) {
      const d = Math.abs(k * df - f)
      const di = Math.min(400, Math.round(d))
      bins[k] += P * W2[di]
    }
  }
  if (src.noise) {
    // Breath noise at the glottis: band-pass (centre noiseHz, Q ~ 0.83 as Glottis.aspBp) through the tract, as a
    // power density relative to the first harmonic's power.
    const ref = G[1] * ana.W2[0]
    const fc = src.noiseHz || 2500
    for (let k = 1; k < nb; k++) {
      const f = k * df
      if (f > 7800) break
      const r = f / fc - fc / f
      const bp = 1 / (1 + (r * 0.833) ** 2)
      const Hf = respX(areas, f, FS, ext)
      bins[k] += src.noise * ref * bp * Hf * Hf * tiltAt(f) * 1e-3
    }
  }
  const row = new Float64Array(N_MEL)
  for (let m = 0; m < N_MEL; m++) {
    let s = 1e-30
    for (const [k, w] of bank[m]) s += w * bins[k]
    row[m] = 10 * Math.log10(s)
  }
  return row
}

// ---------- frames ----------
function framesOf(dir, n, every) {
  ANA16 = ANA16 || makeAna(16000)
  const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8')).slice(0, n)
  const out = []
  for (const ref of refs) {
    const { x, fs } = readWav16(join(dir, ref.wav))
    const R = logMel(x, fs)
    const f0At = (t) => {
      const i = Math.round(t / HOP)
      return ref.f0[i] ? ref.f0[i][1] : 0
    }
    const base = planB(ref)
    const e = new FreeEngine(FS, VOICE, 7, 1)
    e.play(base)
    const buf = new Float32Array(Math.round(HOP * FS))
    const nF = Math.min(R.length, Math.floor(base.duration / HOP))
    for (let f = 0; f < nF; f++) {
      // engine state at the frame centre f * HOP: render up to it
      e.render(buf, 0, f === 0 ? 1 : buf.length)
      const t = f * HOP
      const ph = ref.phones.find((q) => t >= q.t0 && t < q.t1)
      if (!ph || !CLASS_OF[ph.p] || CLASS_OF[ph.p] === 'nasal' || f % every) continue
      const g = e.core.glottis.target
      const f0e = e.f0
      if (!(g.voicing > 0.2) || !(f0e > 50)) continue
      let Rd = e.src.Rd * VOICE_KNOBS.rdScale
      const rdLoud = e.core.glottis.rdLoud ?? SOURCE_KNOBS.rdLoud
      if (rdLoud) Rd *= Math.pow(Math.min(2, Math.max(SOURCE_KNOBS.loudFloor, g.voicing)), -rdLoud)
      Rd = Math.max(0.3, Math.min(2.7, Rd))
      // f0 of the recording's frame: the engine's f0 (the recorded track, bridged), refined by a +-10 % grid on the
      // closed form at B's areas, so the harmonics sit where the recording's are (the fit does not move them).
      const A = Float64Array.from(e.core.tract.A)
      if (Math.min(...A) < 0.02) continue // a closure inside the segment: not a steady sonorant frame
      const tgt = centre(R[f])
      let f0 = f0e
      let best = Infinity
      for (let c = -0.1; c <= 0.1001; c += 0.005) {
        const M = centre(modelFrame(A, { Rd, f0: f0e * (1 + c) }, ANA16))
        const d = M.reduce((s, v, m) => s + (v - tgt[m]) ** 2, 0)
        if (d < best) {
          best = d
          f0 = f0e * (1 + c)
        }
      }
      out.push({ id: ref.id, f, t, p: ph.p, cl: CLASS_OF[ph.p], f0, f0e, R: [...R[f]], A: [...A], x: [...e.art.x], Rd, velum: e.core.tract.velumArea })
    }
  }
  return out
}

export const centre = (r) => {
  let s = 0
  for (const v of r) s += v
  s /= r.length
  return Array.from(r, (v) => v - s)
}

// ---------- parametrisations ----------
const AMIN = 0.1
const AMAX = 10
function cosBasis(J, n) {
  return Array.from({ length: J }, (_, j) => Float64Array.from({ length: n }, (_, i) => Math.cos((Math.PI * j * (i + 0.5)) / n)))
}
function resample(A, n2) {
  const n = A.length
  return Float64Array.from({ length: n2 }, (_, i) => {
    const x = ((i + 0.5) * n) / n2 - 0.5
    const a = Math.max(0, Math.min(n - 1, Math.floor(x)))
    const b = Math.min(n - 1, a + 1)
    const w = Math.max(0, Math.min(1, x - a))
    return A[a] * (1 - w) + A[b] * w
  })
}
const LAT_U = (process.env.LAT_U || '0.7,0.75,0.8,0.84').split(',').map(Number)
const LAT_LEN = (process.env.LAT_LEN || '1.5,2.5,3.5,4.5').split(',').map(Number)
const SHAPE_LO = [-3, -3, -3, -3, 0.05, 0.01, 0.7, 0, 0.4, 0]
const SHAPE_HI = [3, 3, 3, 3, 4, 0.2, 1, 0.95, 0.85, 0.95]

export function makeParam(stage, fr, n) {
  const kind = stage.match(/^[a-z]+/)[0]
  const J = +(stage.match(/\d+$/)?.[0] ?? 12)
  if (kind === 'shape' || kind === 'shapelat') {
    // shapelat: the shape model + a closed side branch of fitted area at a fixed place and length (lateral channel test)
    const lat = kind === 'shapelat'
    const p0 = [...fr.x.slice(0, 10), Math.log(fr.Rd), ...(lat ? [Math.log(0.3)] : [])]
    const sc = [0.2, 0.2, 0.2, 0.2, 0.2, 0.02, 0.03, 0.1, 0.03, 0.1, 0.2, ...(lat ? [0.3] : [])]
    const d = new Float64Array(n)
    const A = new Float64Array(n)
    return {
      p0, sc,
      map(p, ext) {
        const x = Float64Array.from(fr.x)
        for (let j = 0; j < 10; j++) x[j] = Math.max(SHAPE_LO[j], Math.min(SHAPE_HI[j], p[j]))
        shapeDiameters(x, n, d)
        diametersToAreas(d, A)
        for (let i = 0; i < n; i++) A[i] = Math.max(A[i], 0.02)
        const e = lat && ext ? { at: ext.at, m: ext.m, area: Math.max(0.005, Math.min(3, Math.exp(p[11]))) } : null
        return { A, src: { Rd: Math.max(0.3, Math.min(2.7, Math.exp(p[10]))), f0: fr.f0 }, ext: e }
      },
    }
  }
  const nn = kind === 'len' ? 47 : n
  const A0 = nn === n ? Float64Array.from(fr.A) : resample(fr.A, nn)
  for (let i = 0; i < nn; i++) A0[i] = Math.max(AMIN, Math.min(AMAX, A0[i]))
  const B = cosBasis(J, nn)
  const nSrc = kind === 'src' || kind === 'tilt' ? 4 : 0 // tilt: as src, with the breath noise held at 0
  const nExt = kind === 'lat' ? 1 : 0
  const p0 = [...new Array(J).fill(0), Math.log(fr.Rd), ...(nSrc ? [0, Math.log(0.05), Math.log(2500), 0] : []), ...(nExt ? [Math.log(0.3)] : [])]
  const sc = [...new Array(J).fill(0.1), 0.2, ...(nSrc ? [0.1, 0.5, 0.2, 0.2] : []), ...(nExt ? [0.3] : [])]
  const A = new Float64Array(nn)
  return {
    p0, sc, n: nn,
    map(p, ext) {
      for (let i = 0; i < nn; i++) {
        let s = 0
        for (let j = 0; j < J; j++) s += p[j] * B[j][i]
        A[i] = Math.max(AMIN, Math.min(AMAX, A0[i] * Math.exp(s)))
      }
      const src = { Rd: Math.max(0.3, Math.min(2.7, Math.exp(p[J]))), f0: fr.f0 }
      if (nSrc) {
        src.tilt = Math.max(-0.8, Math.min(0.8, p[J + 1]))
        src.noise = kind === 'tilt' ? 0 : Math.min(1e3, Math.exp(p[J + 2]))
        src.noiseHz = Math.max(500, Math.min(6000, Math.exp(p[J + 3])))
        src.ret = Math.max(0.3, Math.min(3, Math.exp(p[J + 4])))
      }
      let e = null
      if (nExt && ext) e = { at: ext.at, m: ext.m, area: Math.max(0.02, Math.min(3, Math.exp(p[J + 1]))) }
      return { A, src, ext: e }
    },
  }
}

// ---------- LM per frame ----------
function solveSym(M, b) {
  const n = b.length
  const A = M.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    ;[A[c], A[p]] = [A[p], A[c]]
    const piv = A[c][c] || 1e-12
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / piv
      for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]
    }
  }
  const x = new Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let s = A[r][n]
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]
    x[r] = s / (A[r][r] || 1e-12)
  }
  return x
}

function fitFrame(fr, par, ana, bias, iters, ext = null, prior = 1e-3) {
  const target = centre(fr.R).map((v, m) => v - bias[m])
  const resid = (p) => {
    const { A, src, ext: e } = par.map(p, ext)
    const M = centre(modelFrame(A, src, ana, e))
    const r = M.map((v, m) => v - target[m])
    for (let j = 0; j < p.length; j++) r.push(Math.sqrt(prior) * ((p[j] - par.p0[j]) / par.sc[j]))
    return r
  }
  const cost = (r) => r.reduce((s, v) => s + v * v, 0)
  let p = [...par.p0]
  let r = resid(p)
  let c = cost(r)
  let mu = 1e-2
  for (let it = 0; it < iters; it++) {
    const J = par.sc.map((s, j) => {
      const q = [...p]
      const h = 0.05 * s
      q[j] += h
      const rq = resid(q)
      return rq.map((v, i) => (v - r[i]) / h)
    })
    const P = p.length
    const JtJ = Array.from({ length: P }, (_, a) => Array.from({ length: P }, (_, b) => {
      let s = 0
      for (let i = 0; i < r.length; i++) s += J[a][i] * J[b][i]
      return s
    }))
    const g = J.map((col) => -col.reduce((s, v, i) => s + v * r[i], 0))
    let improved = false
    for (let tries = 0; tries < 6; tries++) {
      const M = JtJ.map((row, a) => row.map((v, b) => v + (a === b ? mu * (JtJ[a][a] + 1e-9) : 0)))
      const st = solveSym(M, g)
      const q = p.map((v, j) => v + st[j])
      const rq = resid(q)
      const cq = cost(rq)
      if (cq < c) {
        p = q
        r = rq
        c = cq
        mu = Math.max(1e-6, mu / 3)
        improved = true
        break
      }
      mu *= 4
    }
    if (!improved) break
  }
  const rr = r.slice(0, N_MEL)
  return { p, dB: Math.sqrt(rr.reduce((s, v) => s + v * v, 0) / N_MEL), res: rr }
}

function summarise(frames, key = 'dB') {
  const acc = {}
  for (const fr of frames) for (const k of ['all', fr.cl]) {
    acc[k] = acc[k] || { s: 0, n: 0, band: new Float64Array(4), bn: new Float64Array(4) }
    acc[k].s += fr[key]
    acc[k].n++
  }
  return Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, { dB: +(v.s / v.n).toFixed(2), frames: v.n }]))
}

// ---------- main ----------
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const flag = (nm, d) => {
    const i = args.indexOf('--' + nm)
    return i >= 0 ? +args[i + 1] : d
  }
  const [cmd, dir, a2, a3] = args
  if (cmd === 'check') {
    const n = sectionsFor(VOICE.tractCm, FS)
    const A = Float64Array.from({ length: n }, (_, i) => 1 + 3 * Math.sin(i / 5) ** 2)
    let m = 0
    for (let f = 50; f < 8000; f += 37) m = Math.max(m, Math.abs(20 * Math.log10(respX(A, f, FS) / responseAt(A, f, FS))))
    console.log('respX vs transfer.js responseAt, max dB:', m)
    // Tract impulse response vs responseAt, offset removed
    const tr = new Tract(n, FS)
    tr.setAreas(A, 0); tr.interpolate(1); tr.setAreas(A, 0); tr.interpolate(1)
    const N = 1 << 16
    const y = new Float64Array(N)
    for (let s = 0; s < N; s++) y[s] = tr.step(s === 0 ? 1 : 0, 0, 0)
    let off = null
    let w = 0
    for (let f = 100; f <= 7600; f += 50) {
      let re = 0, im = 0
      const th = (2 * Math.PI * f) / (2 * FS)
      for (let s = 0; s < N; s++) { re += y[s] * Math.cos(th * s); im -= y[s] * Math.sin(th * s) }
      const d = 20 * Math.log10(Math.hypot(re, im) / responseAt(A, f, FS))
      if (off === null) off = d
      w = Math.max(w, Math.abs(d - off))
    }
    console.log('Tract (tract-core.js) impulse response vs transfer.js, max dB (offset removed):', w)
    // Lateral branch (ACOUSTIC latAt, latLen; Tract.setAreas latArea; transfer.js o.lat): the same two checks, branch open.
    for (const la of [0.05, 0.3, 1]) {
      const o = { ...DEFAULTS, lat: la }
      const ext = { at: latJunction(n), m: latSections(n), area: la }
      let mx = 0
      for (let f = 50; f < 8000; f += 37) mx = Math.max(mx, Math.abs(20 * Math.log10(respX(A, f, FS, ext) / responseAt(A, f, FS, o))))
      const t2 = new Tract(n, FS)
      t2.setAreas(A, 0, la); t2.interpolate(1); t2.setAreas(A, 0, la); t2.interpolate(1)
      const y2 = new Float64Array(N)
      for (let s = 0; s < N; s++) y2[s] = t2.step(s === 0 ? 1 : 0, 0, 0)
      let off2 = null
      let w2 = 0
      let zero = 0
      for (let f = 100; f <= 7600; f += 50) {
        let re = 0, im = 0
        const th = (2 * Math.PI * f) / (2 * FS)
        for (let s = 0; s < N; s++) { re += y2[s] * Math.cos(th * s); im -= y2[s] * Math.sin(th * s) }
        const d = 20 * Math.log10(Math.hypot(re, im) / responseAt(A, f, FS, o))
        if (off2 === null) off2 = d
        w2 = Math.max(w2, Math.abs(d - off2))
        zero = Math.min(zero, 20 * Math.log10(responseAt(A, f, FS, o) / responseAt(A, f, FS)))
      }
      console.log(`lateral ${la} cm^2 (junction ${ext.at}, ${ext.m} sections): respX vs transfer.js ${mx.toExponential(2)} dB; Tract vs transfer.js ${w2.toExponential(2)} dB; deepest dip vs shut ${zero.toFixed(1)} dB`)
    }
  } else if (cmd === 'framedist') {
    // Render vs recording on the closed-form fit's frames (voiced vowels and sonorants, no closure, every 20 ms):
    // 40-band log-mel, per-frame mean removed, one static offset per band (mean over the class's frames) removed.
    // node geckopeach/tools/freearea-cf.mjs framedist <dir> <cf.json> <cond,...> --frames <frames.json> [--out f.json]
    const cf = JSON.parse(readFileSync(a2, 'utf8'))
    const frames = JSON.parse(readFileSync(args[args.indexOf('--frames') + 1], 'utf8'))
    const fm = new Map(frames.map((f) => [f.id + ':' + f.f, f]))
    const res = {}
    for (const c of a3.split(',')) {
      const cache = new Map()
      const by = {}
      for (const o of cf.frames) {
        const fr = fm.get(o.id + ':' + o.f)
        if (!cache.has(o.id)) cache.set(o.id, logMel(readWav16(join(dir, c, o.id + '.wav')).x, FS))
        const S = centre(cache.get(o.id)[o.f])
        const R = centre(fr.R)
        for (const k of ['all', fr.cl]) (by[k] = by[k] || []).push(S.map((v, m) => v - R[m]))
      }
      res[c] = {}
      for (const [k, L] of Object.entries(by)) {
        const mu = new Float64Array(N_MEL)
        for (const d of L) for (let m = 0; m < N_MEL; m++) mu[m] += d[m] / L.length
        const v = L.map((d) => {
          const e = d.map((x, m) => x - mu[m])
          const lm = e.reduce((a, x) => a + x, 0) / N_MEL
          return Math.sqrt(e.reduce((a, x) => a + (x - lm) ** 2, 0) / N_MEL)
        })
        res[c][k] = { dB: +(v.reduce((a, x) => a + x, 0) / v.length).toFixed(2), frames: v.length }
      }
      console.log(c.padEnd(12), Object.entries(res[c]).map(([k, v]) => `${k} ${v.dB}`).join('  '))
    }
    const oi = args.indexOf('--out')
    if (oi >= 0) writeFileSync(args[oi + 1], JSON.stringify({ frames: a2, res }, null, 1))
  } else if (cmd === 'cfrender') {
    // Render closed-form fits through tract-core.js: per fitted frame, log(A_fit / A_B) and Rd_fit / Rd_B, linear in
    // time between fitted frames 20 ms apart, ramped to 0 over 20 ms at the ends of a run; the rule areas elsewhere.
    // Stage src: also the tilt and the LF return phase (not the breath noise: its level is not calibrated to the engine).
    // node geckopeach/tools/freearea-cf.mjs cfrender <dir> <cf.json> <tag> --frames <frames.json>
    const cf = JSON.parse(readFileSync(a2, 'utf8'))
    const frames = JSON.parse(readFileSync(args[args.indexOf('--frames') + 1], 'utf8'))
    const key = (fr) => fr.id + ':' + fr.f
    const fmap = new Map(frames.map((fr) => [key(fr), fr]))
    const n = sectionsFor(VOICE.tractCm, FS)
    const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
    const outDir = join(dir, a3)
    mkdirSync(outDir, { recursive: true })
    const isSrc = cf.stage.startsWith('src') || cf.stage.startsWith('tilt')
    const J = +(cf.stage.match(/\d+$/)?.[0] ?? 12)
    for (const ref of refs) {
      const pts = []
      const nrm = (F) => {
        const st = normStats(F)
        return F.map((r) => Array.from(r, (v, mm) => Math.max(v, st.floor) - st.mean[mm]))
      }
      const rec = readWav16(join(dir, ref.wav))
      const Rn = nrm(logMel(rec.x, rec.fs))
      const Bn = nrm(logMel(readWav16(join(dir, 'B', ref.id + '.wav')).x, FS))
      for (const o of cf.frames) {
        if (o.id !== ref.id) continue
        const fr = fmap.get(key(o))
        const par = makeParam(cf.stage, fr, n)
        const m = par.map(o.par)
        const lr = Float64Array.from(m.A, (v, i) => Math.log(v / Math.max(1e-3, fr.A[i])))
        // Level: the closed form ignores it (per-frame mean removed). Gain (dB) = the recording's normalised level
        // minus B's at this frame, minus the level change the fitted shape makes in the closed form.
        const Mf = modelFrame(m.A, m.src, ANA16 || (ANA16 = makeAna(16000)), m.ext)
        const Mb = modelFrame(Float64Array.from(fr.A), { Rd: fr.Rd, f0: fr.f0 }, ANA16)
        const mean = (r) => r.reduce((x, v) => x + v, 0) / r.length
        const gdB = Math.max(-15, Math.min(15, mean(Rn[fr.f]) - mean(Bn[fr.f]) - (mean(Mf) - mean(Mb))))
        pts.push({ t: fr.t, lr, rd: Math.log(m.src.Rd / fr.Rd), tilt: m.src.tilt || 0, ret: Math.log(m.src.ret || 1), g: gdB })
      }
      pts.sort((a, b) => a.t - b.t)
      // --smooth h: moving average over +-h fitted points of the same run (points <= 31 ms apart), for the area
      // log-ratios, Rd, gain, tilt and return phase (the per-frame fits are independent, so their tracks are rough).
      const hS = args.includes('--smooth') ? +args[args.indexOf('--smooth') + 1] : 0
      if (hS > 0) {
        const sm = pts.map((p, i) => {
          const grp = [p]
          for (let d = 1; d <= hS; d++) {
            if (pts[i - d] && pts[i - d + 1].t - pts[i - d].t <= 0.031 && grp.length) grp.push(pts[i - d])
            else break
          }
          for (let d = 1; d <= hS; d++) {
            if (pts[i + d] && pts[i + d].t - pts[i + d - 1].t <= 0.031) grp.push(pts[i + d])
            else break
          }
          const avg = (f) => grp.reduce((a, q) => a + f(q), 0) / grp.length
          return { t: p.t, lr: p.lr.map((_, k) => avg((q) => q.lr[k])), rd: avg((q) => q.rd), tilt: avg((q) => q.tilt), ret: avg((q) => q.ret), g: avg((q) => q.g) }
        })
        pts.splice(0, pts.length, ...sm)
      }
      const zero = { lr: new Float64Array(n), rd: 0, tilt: 0, ret: 0, g: 0 }
      const at = (t) => {
        // bracketing points
        let j = pts.findIndex((p) => p.t > t)
        if (j < 0) j = pts.length
        const a = pts[j - 1]
        const b = pts[j]
        const mix = (p, q, w) => ({ lr: p.lr.map((v, i) => v * (1 - w) + q.lr[i] * w), g: p.g * (1 - w) + q.g * w, rd: p.rd * (1 - w) + q.rd * w, tilt: p.tilt * (1 - w) + q.tilt * w, ret: p.ret * (1 - w) + q.ret * w })
        if (a && b && b.t - a.t <= 0.031) return mix(a, b, (t - a.t) / (b.t - a.t))
        if (a && t - a.t < 0.02) return mix(a, zero, (t - a.t) / 0.02)
        if (b && b.t - t < 0.02) return mix(zero, b, 1 - (b.t - t) / 0.02)
        return null
      }
      const e = new FreeEngine(FS, VOICE, 7, 1)
      const noJit = args.includes('--nojit')
      const noAsp = args.includes('--noasp')
      e.areaHook = (eng, t) => {
        const v = at(t)
        // Ablations (diagnosis only): no jitter and shimmer, no breath noise, inside the fitted runs.
        if (noJit) {
          eng.core.glottis.target.jitter = v ? 0 : VOICE.jitter
          eng.core.glottis.target.shimmer = v ? 0 : VOICE.shimmer
        }
        if (noAsp && v) eng.src.aspiration = 0
        eng.gainMul = v ? 10 ** (v.g / 20) : 1
        if (!v) {
          if (isSrc) {
            eng.tz[1] = 0
            eng.core.glottis.returnScale = VOICE.returnScale ?? 1
          }
          return 1
        }
        for (let i = 0; i < n; i++) eng.areas[i] = Math.max(0.02, Math.min(12, eng.areas[i] * Math.exp(v.lr[i])))
        if (isSrc) {
          eng.tz[1] = v.tilt
          eng.core.glottis.returnScale = (VOICE.returnScale ?? 1) * Math.exp(v.ret)
        }
        return Math.exp(v.rd)
      }
      const base = planB(ref)
      e.play(base)
      const y = new Float32Array(Math.ceil((base.duration + 0.1) * FS))
      e.render(y)
      writeWav(join(outDir, ref.id + '.wav'), norm07(y), FS)
    }
    console.log(`${refs.length} files in ${outDir}`)
  } else if (cmd === 'calib' || cmd === 'fit') {
    const nS = flag('n', 25)
    const every = flag('every', 2)
    const t0 = performance.now()
    const fi = args.indexOf('--frames')
    const fpath = fi >= 0 ? args[fi + 1] : null
    let frames
    if (fpath && existsSync(fpath)) frames = JSON.parse(readFileSync(fpath, 'utf8'))
    else {
      frames = framesOf(dir, nS, every)
      if (fpath) writeFileSync(fpath, JSON.stringify(frames))
    }
    const ana16 = makeAna(16000)
    const n = sectionsFor(VOICE.tractCm, FS)
    console.error(`${frames.length} frames in ${((performance.now() - t0) / 1000).toFixed(0)} s`)
    if (cmd === 'calib') {
      // Closed form at B's state vs the B render (48 kHz analysis), per-frame mean removed, static band offset removed.
      const ana48 = makeAna(48000)
      const cache = new Map()
      const rows = frames.map((fr) => {
        if (!cache.has(fr.id)) cache.set(fr.id, logMel(readWav16(join(dir, 'B', fr.id + '.wav')).x, FS))
        const S = cache.get(fr.id)[fr.f]
        const M = modelFrame(Float64Array.from(fr.A), { Rd: fr.Rd, f0: fr.f0e }, ana48)
        const Mr = modelFrame(Float64Array.from(fr.A), { Rd: fr.Rd, f0: fr.f0 }, ana16)
        return { fr, d: centre(M).map((v, m) => v - centre(S)[m]), dr: centre(Mr).map((v, m) => v - centre(fr.R)[m]), nasal: fr.velum > 0.05 }
      }).filter((r) => {
        const ok = r.d.every(Number.isFinite) && r.dr.every(Number.isFinite)
        if (!ok) console.error('non-finite model frame', r.fr.id, r.fr.f, r.fr.p, 'min area', Math.min(...r.fr.A))
        return ok
      })
      for (const key of ['d', 'dr']) {
        const bias = new Float64Array(N_MEL)
        for (const r of rows) for (let m = 0; m < N_MEL; m++) bias[m] += r[key][m] / rows.length
        for (const r of rows) r.fr[key] = Math.sqrt(r[key].reduce((s, v, m) => s + (v - bias[m]) ** 2, 0) / N_MEL)
        console.log(key === 'd' ? 'closed form (B state) vs B render:' : 'closed form (B state) vs recording:', JSON.stringify(summarise(rows.filter((r) => !r.nasal).map((r) => r.fr), key)))
      }
      process.exit(0)
    }
    const stage = a2
    const si = args.indexOf('--sub')
    if (si >= 0) frames = frames.filter((_, i) => i % +args[si + 1] === 0)
    const ci = args.indexOf('--classes')
    if (ci >= 0) {
      const keep = new Set(args[ci + 1].split(','))
      frames = frames.filter((fr) => keep.has(fr.cl))
    }
    const iters = flag('iters', 25)
    // Static band offset (recording channel vs model), shared by all stages: from a free24 pre-pass (biasFrom) or 0.
    let bias = new Float64Array(N_MEL)
    const bi = args.indexOf('--bias')
    if (bi >= 0) bias = Float64Array.from(JSON.parse(readFileSync(args[bi + 1], 'utf8')).bias)
    const passes = flag('passes', 1)
    const fit1 = (fr) => {
      if (stage === 'shapelat') {
        // fixed-geometry grid: every (place, length) fitted on every frame; per-geometry dB kept (fr.grid)
        const grid = []
        let best = null
        for (const u of LAT_U) for (const len of LAT_LEN) {
          let at = Math.round(u * n)
          if (wallJunctions(n).includes(at) || at === sideJunction(n)) at++
          const m = Math.max(1, Math.round(len / (VOICE.tractCm / n)))
          const r = fitFrame(fr, makeParam(stage, fr, n), ana16, bias, iters, { at, m })
          grid.push([u, len, +r.dB.toFixed(3), +Math.exp(r.p[11]).toFixed(3)])
          if (!best || r.dB < best.dB) best = { ...r, ext: { u, len } }
        }
        best.grid = grid
        return best
      }
      if (stage.startsWith('lat')) {
        // grid over branch place and length; the area is fitted
        let best = null
        for (const u of [0.6, 0.7, 0.8, 0.9]) for (const len of [1.5, 3, 4.5]) {
          let at = Math.round(u * n)
          if (wallJunctions(n).includes(at) || at === sideJunction(n)) at++
          const m = Math.max(1, Math.round(len / (VOICE.tractCm / n)))
          const r = fitFrame(fr, makeParam(stage, fr, n), ana16, bias, iters, { at, m })
          if (!best || r.dB < best.dB) best = { ...r, ext: { u, len } }
        }
        return best
      }
      return fitFrame(fr, makeParam(stage, fr, n), ana16, bias, iters)
    }
    let out = []
    for (let pass = 0; pass < passes; pass++) {
      out = frames.map((fr) => {
        const r = fit1(fr)
        return { id: fr.id, f: fr.f, p: fr.p, cl: fr.cl, dB: r.dB, res: r.res, ext: r.ext, grid: r.grid, par: r.p.map((v) => +v.toFixed(3)) }
      })
      if (pass < passes - 1) {
        // update the static offset: mean residual (model - target) over vowel frames
        const v = out.filter((o) => o.cl === 'vowel')
        const nb = new Float64Array(N_MEL)
        for (const o of v) for (let m = 0; m < N_MEL; m++) nb[m] += o.res[m] / v.length
        for (let m = 0; m < N_MEL; m++) bias[m] -= nb[m]
        console.error('pass', pass, JSON.stringify(summarise(out)))
      }
    }
    const sum = summarise(out)
    const bandRes = {}
    const cen = [0, 1000, 2500, 4500, 8000]
    const mel = (f) => 2595 * Math.log10(1 + f / 700)
    const inv = (m) => 700 * (10 ** (m / 2595) - 1)
    const fc = Array.from({ length: N_MEL }, (_, i) => inv(mel(60) + ((mel(7600) - mel(60)) * (i + 1)) / (N_MEL + 1)))
    for (const cl of ['all', ...Object.keys(FCLASS)]) {
      const fs2 = out.filter((o) => cl === 'all' || o.cl === cl)
      if (!fs2.length) continue
      bandRes[cl] = [0, 1, 2, 3].map((b) => {
        let s = 0, c = 0
        for (const o of fs2) for (let m = 0; m < N_MEL; m++) if (fc[m] >= cen[b] && fc[m] < cen[b + 1]) { s += o.res[m] ** 2; c++ }
        return +Math.sqrt(s / c).toFixed(2)
      })
    }
    const secs = Math.round((performance.now() - t0) / 1000)
    console.log(stage, JSON.stringify(sum), 'bands', JSON.stringify(bandRes), secs + ' s')
    writeFileSync(a3, JSON.stringify({ stage, iters, every, sentences: nS, bias: [...bias].map((v) => +v.toFixed(3)), summary: sum, bands: bandRes, secs, frames: out.map(({ res, ...o }) => ({ ...o, dB: +o.dB.toFixed(2) })) }))
  }
}
