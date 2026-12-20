// Free-area copy synthesis: the copysynth.mjs fit, with the articulatory shape model replaced by a free (smoothed)
// area function, to split the shape model from the tube and the source.
//   nice -n 10 node geckopeach/tools/freearea.mjs fit <dir> <i> free|freesrc [--J 12] [--iters 4] [--prior 0.1] [--smooth 0.5] [--tag t]
//   node geckopeach/tools/freearea.mjs render <dir> <tag>       # <dir>/<tag>/<id>.wav from fit-<tag>-<i>.json
//   node geckopeach/tools/freearea.mjs dist <dir> B,son2,free <out.json>   # per class (vowel, L, R, W Y, nasal), band groups, envelope / fine
//   node geckopeach/tools/freearea.mjs areas <dir> <tag> <out.json>        # fitted area tracks every 20 ms (cm^2 per section)
//   node geckopeach/tools/freearea.mjs same                                # FreeEngine with no override == Engine, byte for byte
// <dir> as copysynth.mjs (ceiling-ref.py output). Base score: ceiling.mjs condition B. Knots every 20 ms in vowels and
// sonorants (copysynth stage son). Per knot: J log-area offsets on a cosine basis over all sections (A = A_rule x
// exp(sum c_j cos(pi j x)), clamped to [AMIN, AMAX] cm^2), velum, Rd, log effort, aspiration; stage freesrc adds the
// LF return phase (log factor), an output tilt (y = x - c x[-1], the same as a source tilt while the tube is linear) and
// the centre of the breath-noise band (log factor). The engine itself is not changed: FreeEngine (below) overrides
// Engine.control and must be kept in step with engine.js (`same` checks it). Method, results:
// docs/geckopeach-freearea-20261220.md; the geckopeach skill, "Copy synthesis".
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { planB, logMel, normStats } from './ceiling.mjs'
import { buildScore, copyEngine, readWav16, norm07, solve, melFrame, SON } from './copysynth.mjs'
import { Engine, renderScore } from '../src/engine.js'
import { VOICES, VOICE_KNOBS } from '../src/voices.js'
import { shapeDiameters, diametersToAreas, IDX } from '../src/articulators.js'
import { writeWav } from './analysis.mjs'

const VOICE = VOICES.man
const FS = 48000
const HOP = 0.01
const N_MEL = 40
export const AMIN = 0.1
export const AMAX = 10
const SMOOTH = { expand: 0.01, gclose: 0.01, effort: 0.02, voicing: 0.008, aspiration: 0.008, abduct: 0.012, fricGain: 0.006, Rd: 0.03, lung: 0.025, vibratoDepth: 0.15, lateral: 0.012 }
const OV_TAU = 0.008 // s, smoothing of the free-area and source overrides between knots

const basisCache = new Map()
function basis(J, n) {
  const key = J + ',' + n
  if (!basisCache.has(key)) {
    const B = new Float64Array(J * n)
    for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) B[j * n + i] = Math.cos((Math.PI * j * (i + 0.5)) / n)
    basisCache.set(key, B)
  }
  return basisCache.get(key)
}

// Engine with a free-area and source override. With fa and xs zero it renders byte-identical to Engine.
export class FreeEngine extends Engine {
  constructor(fs, voice, seed = 7, J = 12) {
    super(fs, voice, seed)
    this.J = J
    this.fa = new Float64Array(J)
    this.faS = new Float64Array(J)
    this.xs = new Float64Array(3) // log returnScale, tilt c, log aspiration-band centre
    this.xsS = new Float64Array(3)
    this.tz = new Float64Array(2) // tilt: last input sample, c per sample
    this.aspOn = 0
  }
  apply(e) {
    super.apply(e)
    if (e.fa) this.fa.set(e.fa)
    if (e.xs) this.xs.set(e.xs)
  }
  // Copy of Engine.control (engine.js) with the area and source override after diametersToAreas.
  control() {
    const dt = this.core.blockLen / this.fs
    while (this.ei < this.events.length && this.events[this.ei].t <= this.time) this.apply(this.events[this.ei++])
    this.art.step(dt)
    for (const k in SMOOTH) this.src[k] += (this.srcT[k] - this.src[k]) * (1 - Math.exp(-dt / SMOOTH[k]))
    this.f0 += (this.f0T - this.f0) * (1 - Math.exp(-dt / VOICE_KNOBS.f0Smooth))
    shapeDiameters(this.art.x, this.n, this.diam, this.geom)
    diametersToAreas(this.diam, this.areas)
    const a = 1 - Math.exp(-dt / OV_TAU)
    let any = false
    for (let j = 0; j < this.J; j++) {
      this.faS[j] += (this.fa[j] - this.faS[j]) * a
      if (Math.abs(this.faS[j]) > 1e-7) any = true
    }
    if (any) {
      const n = this.n
      const B = basis(this.J, n)
      for (let i = 0; i < n; i++) {
        let s = 0
        for (let j = 0; j < this.J; j++) s += this.faS[j] * B[j * n + i]
        const A0 = this.areas[i]
        let v = Math.min(AMAX, A0 * Math.exp(s))
        v = Math.max(v, Math.min(A0, AMIN))
        this.areas[i] = v
      }
    }
    let anyS = false
    for (let j = 0; j < 3; j++) {
      this.xsS[j] += (this.xs[j] - this.xsS[j]) * a
      if (Math.abs(this.xsS[j]) > 1e-7) anyS = true
    }
    if (anyS || this.aspOn) {
      this.core.glottis.returnScale = (this.voice.returnScale ?? 1) * Math.exp(this.xsS[0])
      this.tz[1] = Math.max(-0.8, Math.min(0.8, this.xsS[1]))
      this.core.glottis.aspBp.set(2500 * Math.exp(this.xsS[2]), 3000, this.fs)
      this.aspOn = anyS ? 1 : 0
    }
    // Optional per-time hook (freearea-cf.mjs cfrender: closed-form fitted area tracks); not used by the fit.
    let rdMul = 1
    if (this.areaHook) rdMul = this.areaHook(this, this.time) ?? 1
    const velum = Math.max(0, this.art.x[IDX.velum])
    this.core.setControl({
      areas: this.areas,
      velum: velum * velum * 1.2,
      f0: this.f0,
      Rd: this.src.Rd * rdMul,
      voicing: Math.max(0, this.src.voicing) * Math.max(0, this.src.effort),
      aspiration: Math.max(0, this.src.aspiration),
      abduct: Math.max(0, this.src.abduct),
      fricGain: Math.max(0, this.src.fricGain) * (this.voice.fricLevel ?? 1),
      fricFreq: this.srcT.fricFreq,
      pkHz: this.srcT.pkHz,
      pkDb: this.srcT.pkDb,
      lpHz: this.srcT.lpHz,
      burstGain: this.srcT.burstGain,
      teeth: this.srcT.teeth,
      lips: this.srcT.lips,
      jaw: this.srcT.jaw,
      lung: Math.max(0, this.src.lung),
      expand: Math.max(0, this.src.expand),
      gclose: Math.max(0, this.src.gclose),
      vibratoHz: this.srcT.vibratoHz,
      vibratoDepth: this.src.vibratoDepth,
      lateral: this.src.lateral > 1e-4 ? this.src.lateral : 0,
    })
    this.time += dt
    if (this.playing && this.time > this.endAt && this.ei >= this.events.length) this.playing = false
  }
  render(out, offset = 0, count = out.length) {
    // The tilt filter runs per block of 32 samples with the block's c (core blocks, so c changes with control()).
    const bl = this.core.blockLen
    let s = 0
    while (s < count) {
      const m = Math.min(count - s, bl - this.core.blockPos || bl)
      this.core.render(out, offset + s, m, () => this.control())
      const c = this.tz[1]
      const g1 = this.gainMul ?? 1 // cfrender only: output gain per block, ramped from the last block's
      if (c !== 0 || this.tz[0] !== 0 || g1 !== 1 || (this.gainLast ?? 1) !== 1) {
        let x1 = this.tz[0]
        const g0 = this.gainLast ?? 1
        for (let i = offset + s; i < offset + s + m; i++) {
          const x = out[i]
          const w = (i - offset - s + 1) / m
          out[i] = (x - c * x1) * (g0 + (g1 - g0) * w)
          x1 = x
        }
        this.tz[0] = c !== 0 ? x1 : 0
        this.gainLast = g1
      }
      s += m
    }
  }
}

export function renderFree(score, J, fs = FS, seed = 7) {
  const e = new FreeEngine(fs, VOICE, seed, J)
  e.play(score)
  const out = new Float32Array(Math.ceil((score.duration + 0.1) * fs))
  e.render(out)
  return out
}

// ---------- dims ----------

export function dimsFor(stage, J) {
  const d = []
  for (let j = 0; j < J; j++) d.push({ name: 'fa' + j, step: 0.15, bound: 1.2 })
  d.push({ name: 'velum', step: 0.15, bound: 0.375, d15: 10 }, { name: 'Rd', step: 0.3, bound: 0.75, d15: 11 }, { name: 'logEffort', step: 0.3, bound: 0.75, d15: 12 }, { name: 'asp', step: 0.05, bound: 0.125, d15: 14 })
  if (stage === 'freesrc') d.push({ name: 'logRet', step: 0.3, bound: 1, xs: 0 }, { name: 'tilt', step: 0.15, bound: 0.6, xs: 1 }, { name: 'logAspHz', step: 0.3, bound: 1, xs: 2 })
  return d
}

// Score with free-area knots: copysynth buildScore for velum, Rd, effort, aspiration, plus fa and xs on every knot event.
export function buildFree(base, H, D, dims, J) {
  const D15 = D.map((d) => {
    if (!d) return null
    const v = new Array(15).fill(0)
    dims.forEach((x, j) => { if (x.d15 !== undefined) v[x.d15] = d[j] })
    return v
  })
  const sc = buildScore(base, H, D15)
  const zJ = new Array(J).fill(0)
  for (const e of sc.events) {
    if (e.pri !== 1.5 || !e.a || e.fa) continue
    const k = Math.round((e.t - 0.0002) / H)
    if (Math.abs(e.t - (k * H + 0.0002)) > 1e-9) continue
    const d = D[k]
    e.fa = d ? d.slice(0, J) : zJ
    const xs = [0, 0, 0]
    if (d) dims.forEach((x, j) => { if (x.xs !== undefined) xs[x.xs] = d[j] })
    e.xs = xs
  }
  return sc
}

// ---------- fit (copysynth.mjs fit, generalised dims) ----------

function fit(dir, idx, stage, opt) {
  const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
  const ref = refs[idx]
  const H = opt.knot
  const W = opt.win
  const J = opt.J
  const dims = dimsFor(stage, J)
  const ND = dims.length
  const { x, fs } = readWav16(join(dir, ref.wav))
  const R = logMel(x, fs)
  const rst = normStats(R)
  const Rn = R.map((r) => r.map((v, m) => Math.max(v, rst.floor) - rst.mean[m]))
  const base = planB(ref)
  const b0 = renderScore(base, VOICE, FS)
  const sst = normStats(logMel(b0, FS))
  const nK = Math.ceil(base.duration / H)
  const segAt = (t) => ref.phones.find((p) => t >= p.t0 && t < p.t1)
  const active = []
  for (let k = 0; k < nK; k++) {
    const s = segAt(k * H + 0.02)
    active.push(!!s && SON.has(s.p))
  }
  const fw = Rn.map((_, f) => {
    const s = segAt(f * HOP)
    if (!s || s.p === 'sil') return 0.3
    return SON.has(s.p) ? 1 : 0.3
  })
  const D = new Array(nK).fill(null)
  const master = new FreeEngine(FS, VOICE, 7, J)
  const scratch = new FreeEngine(FS, VOICE, 7, J)
  master.play(buildFree(base, H, D, dims, J))
  const pre = Math.round(0.0125 * FS) + 2
  const hist = new Float32Array(Math.ceil((base.duration + 0.2) * FS))
  let pos = 0
  let evals = 0
  const t0 = performance.now()
  const log = []
  const winLoss = (k, d, wantRes) => {
    const Dc = D.slice()
    for (let j = k; j < Math.min(nK, k + Math.ceil(W / H) + 1); j++) Dc[j] = d
    const e = copyEngine(scratch, master, 1000 + k)
    e.events = buildFree(base, H, Dc, dims, J).events.map((ev) => ({ ...ev }))
    const nW = Math.round(W * FS)
    const y = new Float32Array(pre + nW)
    y.set(hist.subarray(pos - pre, pos), 0)
    e.render(y, pre, nW)
    evals++
    const tStart = pos / FS
    const f0 = Math.floor(tStart / HOP) + 1
    const f1 = Math.min(Rn.length, Math.floor((tStart + W - 0.0125) / HOP) + 1)
    const res = []
    let wsum = 0
    for (let f = f0; f < f1; f++) {
      const c = f * HOP - tStart + pre / FS
      const row = melFrame(y, c)
      const w = fw[f]
      wsum += w
      for (let m = 0; m < N_MEL; m++) res.push(Math.sqrt(w) * (Math.max(row[m], sst.floor) - sst.mean[m] - Rn[f][m]))
    }
    const sc = 1 / Math.sqrt(Math.max(1e-9, wsum * N_MEL))
    for (let i = 0; i < res.length; i++) res[i] *= sc
    const dPrev = k > 0 && D[k - 1] ? D[k - 1] : new Array(ND).fill(0)
    for (let j = 0; j < ND; j++) {
      res.push(Math.sqrt(opt.prior) * (d[j] / dims[j].step))
      res.push(Math.sqrt(opt.smooth) * ((d[j] - dPrev[j]) / dims[j].step))
    }
    let L = 0
    for (const v of res) L += v * v
    return wantRes ? { L, res } : L
  }
  const advance = (k) => {
    master.events = buildFree(base, H, D, dims, J).events
    const n = Math.min(Math.round((k + 1) * H * FS), hist.length) - pos
    if (n > 0) master.render(hist, pos, n)
    pos += Math.max(0, n)
  }
  const clampD = (j, v) => Math.max(-dims[j].bound, Math.min(dims[j].bound, v))
  for (let k = 0; k < nK; k++) {
    if (!active[k] || pos < pre) {
      advance(k)
      continue
    }
    let d = k > 0 && D[k - 1] ? [...D[k - 1]] : new Array(ND).fill(0)
    let cur = winLoss(k, d, true)
    const start = winLoss(k, new Array(ND).fill(0), false)
    if (start < cur.L) {
      d = new Array(ND).fill(0)
      cur = winLoss(k, d, true)
    }
    for (let it = 0; it < opt.iters; it++) {
      const J2 = []
      for (let j = 0; j < ND; j++) {
        const h = 0.25 * dims[j].step
        const c = [...d]
        c[j] = d[j] + h > dims[j].bound ? d[j] - h : d[j] + h
        const { res } = winLoss(k, c, true)
        const dh = c[j] - d[j]
        J2.push(res.map((v, i) => (v - cur.res[i]) / dh))
      }
      const JtJ = Array.from({ length: ND }, (_, a) => Array.from({ length: ND }, (_, b) => {
        let s = 0
        for (let i = 0; i < cur.res.length; i++) s += J2[a][i] * J2[b][i]
        return s
      }))
      const g = J2.map((col) => {
        let s = 0
        for (let i = 0; i < cur.res.length; i++) s += col[i] * cur.res[i]
        return -s
      })
      let best = null
      for (const mu of [1e-3, 1e-1]) {
        const A = JtJ.map((r, a) => r.map((v, b) => v + (a === b ? mu * (JtJ[a][a] + 1e-6) + 1e-9 : 0)))
        const step = solve(A, g)
        const c = d.map((v, j) => clampD(j, v + step[j]))
        const r = winLoss(k, c, true)
        if (r.L < cur.L && (!best || r.L < best.r.L)) best = { c, r }
      }
      if (!best) break
      d = best.c
      cur = best.r
    }
    D[k] = d.map((v) => +v.toFixed(4))
    log.push({ k, p: segAt(k * H + 0.02)?.p, start: +start.toFixed(2), end: +cur.L.toFixed(2) })
    advance(k)
  }
  const secs = (performance.now() - t0) / 1000
  const meanStart = log.reduce((s, r) => s + r.start, 0) / Math.max(1, log.length)
  const meanEnd = log.reduce((s, r) => s + r.end, 0) / Math.max(1, log.length)
  writeFileSync(join(dir, `fit-${opt.tag}-${idx}.json`), JSON.stringify({ id: ref.id, stage, J, knot: H, win: W, opt, dims: dims.map((x) => x.name), D, evals, secs: Math.round(secs), meanStart, meanEnd, log }))
  console.log(JSON.stringify({ id: ref.id, stage, tag: opt.tag, knots: log.length, evals, secs: Math.round(secs), meanStart: +meanStart.toFixed(2), meanEnd: +meanEnd.toFixed(2) }))
}

// ---------- distance with finer classes ----------

export const FCLASS = { vowel: 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX', L: 'L', R: 'R', WY: 'W Y', nasal: 'M N NG' }
const FCLASS_OF = Object.fromEntries(Object.entries(FCLASS).flatMap(([k, v]) => v.split(' ').map((p) => [p, k])))
const BANDS = [[0, 1000], [1000, 2500], [2500, 4500], [4500, 8000]]
function melCentres() {
  const mel = (f) => 2595 * Math.log10(1 + f / 700)
  const inv = (m) => 700 * (10 ** (m / 2595) - 1)
  return Array.from({ length: N_MEL }, (_, i) => inv(mel(60) + ((mel(7600) - mel(60)) * (i + 1)) / (N_MEL + 1)))
}
// Envelope part of a 40-band difference: the first NE DCT-II coefficients (cepstral liftering); fine = the rest.
const NE = 13
const dct = Array.from({ length: N_MEL }, (_, q) => Array.from({ length: N_MEL }, (_, m) => Math.cos((Math.PI * q * (m + 0.5)) / N_MEL) * Math.sqrt((q ? 2 : 1) / N_MEL)))

function dist(dir, conds, outPath) {
  const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
  const ok = refs.filter((r) => conds.every((c) => existsSync(join(dir, c, r.id + '.wav'))))
  const nrm = (F) => {
    const st = normStats(F)
    return F.map((r) => r.map((v, m) => Math.max(v, st.floor) - st.mean[m]))
  }
  const cen = melCentres()
  const bandOf = cen.map((f) => BANDS.findIndex(([a, b]) => f >= a && f < b))
  const out = { sentences: ok.length, ids: ok.map((r) => r.id), classes: Object.keys(FCLASS), bands: BANDS, conds: {} }
  const recCache = new Map()
  for (const c of conds) {
    const acc = {}
    for (const r of ok) {
      if (!recCache.has(r.id)) {
        const a = readWav16(join(dir, r.wav))
        recCache.set(r.id, nrm(logMel(a.x, a.fs)))
      }
      const R = recCache.get(r.id)
      const b = readWav16(join(dir, c, r.id + '.wav'))
      const S = nrm(logMel(b.x, b.fs))
      for (let f = 0; f < Math.min(R.length, S.length); f++) {
        const ph = r.phones.find((q) => f * HOP >= q.t0 && f * HOP < q.t1)
        if (!ph || ph.p === 'sil') continue
        const cl = FCLASS_OF[ph.p] || 'other'
        const diff = R[f].map((v, m) => v - S[f][m])
        let d = 0
        for (let m = 0; m < N_MEL; m++) d += diff[m] ** 2
        // Envelope / fine split (Parseval: env^2 + fine^2 = d^2).
        let e2 = 0
        for (let q = 0; q < NE; q++) {
          let s = 0
          for (let m = 0; m < N_MEL; m++) s += dct[q][m] * diff[m]
          e2 += s * s
        }
        const tot = Math.sqrt(d / N_MEL)
        // Level-free: the per-frame mean over bands of the difference removed (the closed-form fits' measure).
        const mu = diff.reduce((a, v) => a + v, 0) / N_MEL
        const lvl = Math.sqrt(Math.max(0, d / N_MEL - mu * mu))
        const env = Math.sqrt(e2 / N_MEL)
        const fine = Math.sqrt(Math.max(0, d - e2) / N_MEL)
        for (const k of ['all', cl]) {
          const A = (acc[k] = acc[k] || { diffs: [], s: 0, n: 0, env: 0, fine: 0, lvl: 0, band: new Float64Array(4), bn: new Float64Array(4) })
          A.s += tot
          A.n++
          A.env += env
          A.lvl += lvl
          A.diffs.push(diff)
          A.fine += fine
          for (let m = 0; m < N_MEL; m++) if (bandOf[m] >= 0) {
            A.band[bandOf[m]] += diff[m] ** 2
            A.bn[bandOf[m]]++
          }
        }
      }
    }
    // Static-free: the per-frame mean AND the class's mean difference per band (over all sentences; the closed-form
    // fits' static offset) removed. The per-band utterance means of the dist normalisation include the unfitted
    // consonants, so a static offset in a fitted class is not reachable by a fit of that class alone.
    for (const [k, A] of Object.entries(acc)) {
      const mu = new Float64Array(N_MEL)
      for (const d of A.diffs) for (let m = 0; m < N_MEL; m++) mu[m] += d[m] / A.diffs.length
      let s2 = 0
      for (const d of A.diffs) {
        const dm = d.map((v, m) => v - mu[m])
        const lm = dm.reduce((a, v) => a + v, 0) / N_MEL
        s2 += Math.sqrt(dm.reduce((a, v) => a + (v - lm) ** 2, 0) / N_MEL)
      }
      A.stat = s2 / A.diffs.length
    }
    out.conds[c] = Object.fromEntries(Object.entries(acc).map(([k, A]) => [k, { dB: +(A.s / A.n).toFixed(2), lvlFree: +(A.lvl / A.n).toFixed(2), staticFree: +A.stat.toFixed(2), env: +(A.env / A.n).toFixed(2), fine: +(A.fine / A.n).toFixed(2), frames: A.n, band: [...A.band].map((v, i) => +Math.sqrt(v / A.bn[i]).toFixed(2)) }]))
    console.log(c.padEnd(10), ['all', ...Object.keys(FCLASS)].map((k) => `${k} ${out.conds[c][k]?.dB}/${out.conds[c][k]?.lvlFree}/${out.conds[c][k]?.staticFree}`).join('  '))
  }
  if (outPath) writeFileSync(outPath, JSON.stringify(out, null, 1))
}

// ---------- main ----------

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const flag = (n, dflt) => {
    const i = args.indexOf('--' + n)
    return i >= 0 ? +args[i + 1] : dflt
  }
  const [cmd, dir, a2, a3] = args
  if (cmd === 'fit') {
    const ti = args.indexOf('--tag')
    fit(dir, +a2, a3, { tag: ti >= 0 ? args[ti + 1] : a3, J: flag('J', 12), knot: flag('knot', 0.02), win: flag('win', 0.1), iters: flag('iters', 4), prior: flag('prior', 0.1), smooth: flag('smooth', 0.5) })
  } else if (cmd === 'render') {
    const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
    const out = join(dir, a2)
    mkdirSync(out, { recursive: true })
    let n = 0
    refs.forEach((ref, i) => {
      const f = join(dir, `fit-${a2}-${i}.json`)
      if (!existsSync(f)) return
      const fj = JSON.parse(readFileSync(f, 'utf8'))
      const dims = dimsFor(fj.stage, fj.J)
      const sc = buildFree(planB(ref), fj.knot, fj.D, dims, fj.J)
      writeWav(join(out, ref.id + '.wav'), norm07(renderFree(sc, fj.J)), FS)
      n++
    })
    console.log(`${n} files in ${out}`)
  } else if (cmd === 'dist') {
    dist(dir, a2.split(','), a3)
  } else if (cmd === 'areas') {
    // Area function (cm^2, glottis to lips) and velum as the engine had them, every 20 ms, with the phone.
    const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
    const out = { what: 'Geckopeach man voice: area functions of copy-synthesis fits to CMU ARCTIC bdl (tools/freearea.mjs areas; free-area fits: freearea.mjs fit, shape-model fits: copysynth.mjs fit)', tag: a2, hop: 0.02, sectionCm: 15.8 / 43,
      fields: 'areas: cm^2 per section, glottis (0) to lips; velum: port area cm^2; Rd; fitted: 1 where the knot was fitted', sentences: [] }
    const oi = args.indexOf('--ids')
    const only = oi >= 0 ? new Set(args[oi + 1].split(',')) : null
    const fittedOnly = args.includes('--fitted')
    refs.forEach((ref, i) => {
      const f = join(dir, `fit-${a2}-${i}.json`)
      if (!existsSync(f) || (only && !only.has(ref.id))) return
      const fj = JSON.parse(readFileSync(f, 'utf8'))
      // copysynth.mjs fits (no J: the shape model's offsets) and free-area fits
      const sc = fj.J ? buildFree(planB(ref), fj.knot, fj.D, dimsFor(fj.stage, fj.J), fj.J) : buildScore(planB(ref), fj.knot, fj.D)
      const e = new FreeEngine(FS, VOICE, 7, fj.J || 1)
      e.play(sc)
      const step = Math.round(0.02 * FS)
      const buf = new Float32Array(step)
      const rows = []
      for (let t = 0, k = 0; t < sc.duration; t += 0.02, k++) {
        e.render(buf, 0, step)
        const ph = ref.phones.find((q) => t + 0.01 >= q.t0 && t + 0.01 < q.t1)
        if (fittedOnly && !fj.D[k]) continue
        rows.push({ t: +t.toFixed(2), p: ph ? ph.p : 'sil', fitted: fj.D[k] ? 1 : 0, areas: [...e.core.tract.A].map((v) => +v.toFixed(2)), velum: +e.core.tract.velumArea.toFixed(3), Rd: +e.src.Rd.toFixed(3) })
      }
      out.sentences.push({ id: ref.id, text: ref.text, frames: rows })
    })
    writeFileSync(a3, JSON.stringify(out))
    console.log(`${out.sentences.length} sentences to ${a3}`)
  } else if (cmd === 'same') {
    const refs = JSON.parse(readFileSync(join(dir || 'geckopeach/research/copysynth-20261220', 'ref.json'), 'utf8'))
    const base = planB(refs[0])
    const H = 0.02
    const D = new Array(Math.ceil(base.duration / H)).fill(null)
    const a = renderScore(buildScore(base, H, D), VOICE, FS)
    const b = renderFree(buildFree(base, H, D, dimsFor('freesrc', 12), 12), 12)
    let m = 0
    for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]))
    console.log('max |Engine - FreeEngine| with no override:', m, m === 0 ? 'SAME' : 'DIFFERENT')
  } else console.error('usage: fit|render|dist|areas|same (see header)')
}
