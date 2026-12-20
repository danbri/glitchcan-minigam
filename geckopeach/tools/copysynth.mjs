// Copy synthesis (analysis by synthesis): fit the man voice's control, frame by frame, to a CMU ARCTIC bdl recording.
//   nice -n 10 node geckopeach/tools/copysynth.mjs fit <dir> <i> <stage> [--knot 0.02] [--win 0.1] [--iters 2]
//   node geckopeach/tools/copysynth.mjs render <dir> <stage>          # <dir>/<stage>/<id>.wav from fit-<stage>-<i>.json
// <dir>: made by tools/ceiling-ref.py (ref.json, recordings, phone times, f0). Base score: ceiling.mjs condition B
// (the planner's score on the recorded phone times, recorded f0). On top of it, a correction vector every `knot` s
// (DIMS: articulator target offsets, velum, Rd, log effort, log fricGain, aspiration) is fitted left to right by
// Gauss-Newton / Levenberg-Marquardt on the log-mel distance to the recording, with a receding horizon (the knot's
// value is held over the next `win` s while it is scored), a prior towards the rule score and a smoothness term.
// stage 'son': only knots in vowels and sonorants (L R W Y M N NG; the planner's consonants unchanged);
// stage 'full': every knot that is not silence; stage 'art': every knot, but not the frication and aspiration dims. The engine state is cloned at each knot, so a candidate renders only
// its window. Nothing in src/ is changed. Method, numbers: docs/geckopeach-copysynth-20261220.md; skill "Copy synthesis".
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { planB, logMel, normStats } from './ceiling.mjs'
import { Engine, renderScore } from '../src/engine.js'
import { VOICES } from '../src/voices.js'
import { NEUTRAL } from '../src/articulators.js'
import { makeRng } from '../src/tract-core.js'
import { writeWav } from './analysis.mjs'

const VOICE = VOICES.man
const FS = 48000
const HOP = 0.01
const N_MEL = 40

export const DIMS = ['q0', 'q1', 'q2', 'q3', 'lipAp', 'lipLen', 'tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg', 'velum', 'Rd', 'logEffort', 'logFric', 'asp']
const STEP = [0.4, 0.15, 0.15, 0.2, 0.5, 0.04, 0.08, 0.4, 0.08, 0.4, 0.15, 0.3, 0.3, 0.8, 0.05]
const BOUND = 2.5
const ART_N = 11 // DIMS[0..10] are articulator targets
export const SON = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW', 'AX', 'L', 'R', 'W', 'Y', 'M', 'N', 'NG'])
const SON_DIMS = new Set(DIMS.filter((d) => d !== 'logFric' && d !== 'asp'))

// Phone classes for the distance table.
export const CLASS = {
  vowel: 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX',
  liquid: 'L R', glide: 'W Y', nasal: 'M N NG',
  vstop: 'B D G', ustop: 'P T K', vfric: 'V DH Z ZH', ufric: 'F TH S SH HH', affr: 'CH JH',
}
const CLASS_OF = Object.fromEntries(Object.entries(CLASS).flatMap(([k, v]) => v.split(' ').map((p) => [p, k])))
const classOf = (p) => CLASS_OF[p] || 'sil'

// ---------- score with knot corrections ----------

// Every knot gets an event (value 0 when uncorrected), so every candidate list has the same times in the same order
// and an engine clone can switch lists without moving its event index.
export function buildScore(base, H, D) {
  const nK = D.length
  const kOf = (t) => Math.max(0, Math.min(nK - 1, Math.floor(t / H)))
  const curA = { ...NEUTRAL }
  const curS = { Rd: VOICE.Rd, effort: 1, fricGain: 0, aspiration: 0 }
  const raw = base.events.map((e, i) => ({ e, t: e.t, pri: e.pri ?? 0, ord: i }))
  for (let k = 0; k < nK; k++) raw.push({ knot: k, t: k * H + 0.0002, pri: 1.5, ord: 1e9 + k })
  raw.sort((x, y) => x.t - y.t || x.pri - y.pri || x.ord - y.ord)
  const out = []
  const sVal = (key, v, d) => {
    if (!d) return v
    if (key === 'Rd') return v + d[11]
    if (key === 'effort') return v * Math.exp(d[12])
    if (key === 'fricGain') return v * Math.exp(d[13])
    if (key === 'aspiration') return Math.max(0, v + d[14])
    return v
  }
  for (const r of raw) {
    if (r.knot !== undefined) {
      const d = D[r.knot]
      const a = {}
      for (let j = 0; j < ART_N; j++) a[DIMS[j]] = curA[DIMS[j]] + (d ? d[j] : 0)
      const s = {}
      for (const key of ['Rd', 'effort', 'fricGain', 'aspiration']) s[key] = sVal(key, curS[key], d)
      out.push({ t: r.t, pri: 1.5, a, s })
      continue
    }
    const e = r.e
    const d = D[kOf(e.t)]
    const o = { ...e }
    if (e.a) {
      Object.assign(curA, e.a)
      o.a = { ...e.a }
      if (d) for (let j = 0; j < ART_N; j++) if (DIMS[j] in o.a) o.a[DIMS[j]] += d[j]
    }
    if (e.s) {
      Object.assign(curS, e.s)
      o.s = { ...e.s }
      for (const key of ['Rd', 'effort', 'fricGain', 'aspiration']) if (key in o.s) o.s[key] = sVal(key, e.s[key], d)
    }
    out.push(o)
  }
  return { ...base, events: out }
}

// ---------- engine clone ----------

// Copy the state of src into dst, an engine built by the same constructor: the objects keep their hidden classes
// (a prototype-preserving deep clone made renders 3x slower). The only functions in the engine are the xorshift noise
// sources (closures); dst gets one fresh generator with a fixed seed, so a candidate's loss is deterministic.
export function copyEngine(dst, src, seed) {
  const seen = new Set()
  const rng = makeRng(seed)
  const cp = (d, s) => {
    if (seen.has(s)) return
    seen.add(s)
    for (const k of Object.keys(s)) {
      if (k === 'events') continue
      const v = s[k]
      if (typeof v === 'function') d[k] = rng
      else if (v === null || typeof v !== 'object') d[k] = v
      else if (ArrayBuffer.isView(v)) {
        if (d[k] && d[k].length === v.length && d[k] !== v) d[k].set(v)
        else d[k] = v.slice()
      } else if (d[k] && typeof d[k] === 'object' && d[k] !== v) {
        if (Array.isArray(v) && (!Array.isArray(d[k]) || d[k].length !== v.length)) d[k] = structuredClone(v)
        else cp(d[k], v)
      } else d[k] = v
    }
  }
  cp(dst, src)
  dst.events = src.events
  return dst
}

// ---------- I/O ----------

export function readWav16(path) {
  const b = readFileSync(path)
  let p = 12
  let fs = 16000
  let data = null
  while (p < b.length) {
    const id = b.toString('ascii', p, p + 4)
    const len = b.readUInt32LE(p + 4)
    if (id === 'fmt ') fs = b.readUInt32LE(p + 12)
    if (id === 'data') data = b.subarray(p + 8, p + 8 + len)
    p += 8 + len + (len & 1)
  }
  const x = new Float64Array(data.length / 2)
  for (let i = 0; i < x.length; i++) x[i] = data.readInt16LE(i * 2) / 32768
  return { x, fs }
}

export function norm07(audio) {
  let pk = 1e-9
  for (const v of audio) pk = Math.max(pk, Math.abs(v))
  const a = new Float32Array(audio.length)
  for (let i = 0; i < a.length; i++) a[i] = (audio[i] * 0.7) / pk
  return a
}

// ---------- linear algebra ----------

export function solve(A, b) {
  const n = b.length
  const M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    const piv = M[c][c] || 1e-12
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / piv
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]
    }
  }
  const x = new Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n]
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]
    x[r] = s / (M[r][r] || 1e-12)
  }
  return x
}

// ---------- fit ----------

function fit(dir, idx, stage, opt) {
  const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
  const ref = refs[idx]
  const H = opt.knot
  const W = opt.win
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
    active.push(!!s && s.p !== 'sil' && (stage !== 'son' || SON.has(s.p)))
  }
  const dimOn = DIMS.map((d) => stage === 'full' || SON_DIMS.has(d))
  const fw = Rn.map((_, f) => {
    // Frame weight: in stage son, frames outside sonorants count less (the planner's consonants stay as they are).
    const s = segAt(f * HOP)
    if (!s || s.p === 'sil') return 0.3
    return stage !== 'son' || SON.has(s.p) ? 1 : 0.3
  })
  const D = new Array(nK).fill(null)
  const master = new Engine(FS, VOICE)
  const scratch = new Engine(FS, VOICE)
  let sc = buildScore(base, H, D)
  master.play(sc)
  const pre = Math.round(0.0125 * FS) + 2
  const hist = new Float32Array(Math.ceil((base.duration + 0.2) * FS))
  let pos = 0 // samples rendered by master
  let evals = 0
  const t0 = performance.now()
  const log = []
  const winLoss = (k, d, wantRes) => {
    const Dc = D.slice()
    for (let j = k; j < Math.min(nK, k + Math.ceil(W / H) + 1); j++) Dc[j] = d
    const e = copyEngine(scratch, master, 1000 + k)
    e.events = buildScore(base, H, Dc).events.map((ev) => ({ ...ev })) // same times as master's list
    const nW = Math.round(W * FS)
    const y = new Float32Array(pre + nW)
    y.set(hist.subarray(pos - pre, pos), 0)
    e.render(y, pre, nW)
    evals++
    // Frames whose centre lies in (k*H, k*H + W - 12.5 ms].
    const tStart = pos / FS
    const f0 = Math.floor(tStart / HOP) + 1
    const f1 = Math.min(Rn.length, Math.floor((tStart + W - 0.0125) / HOP) + 1)
    const res = []
    let wsum = 0
    for (let f = f0; f < f1; f++) {
      // logMel on y: frame f centred at f*HOP - (tStart - pre/FS) in y's clock.
      const c = f * HOP - tStart + pre / FS
      const row = melFrame(y, c)
      const w = fw[f]
      wsum += w
      for (let m = 0; m < N_MEL; m++) res.push(Math.sqrt(w) * (Math.max(row[m], sst.floor) - sst.mean[m] - Rn[f][m]))
    }
    const sc = 1 / Math.sqrt(Math.max(1e-9, wsum * N_MEL))
    for (let i = 0; i < res.length; i++) res[i] *= sc
    const dPrev = k > 0 && D[k - 1] ? D[k - 1] : new Array(DIMS.length).fill(0)
    for (let j = 0; j < DIMS.length; j++) {
      if (!dimOn[j]) continue
      res.push(Math.sqrt(opt.prior) * (d[j] / STEP[j]))
      res.push(Math.sqrt(opt.smooth) * ((d[j] - dPrev[j]) / STEP[j]))
    }
    let L = 0
    for (const v of res) L += v * v
    return wantRes ? { L, res } : L
  }
  const advance = (k) => {
    // Commit knot k and render master over it.
    sc = buildScore(base, H, D)
    master.events = sc.events
    const n = Math.min(Math.round((k + 1) * H * FS), hist.length) - pos
    if (n > 0) master.render(hist, pos, n)
    pos += Math.max(0, n)
  }
  for (let k = 0; k < nK; k++) {
    if (!active[k] || pos < pre) {
      advance(k)
      continue
    }
    let d = k > 0 && D[k - 1] ? [...D[k - 1]] : new Array(DIMS.length).fill(0)
    let cur = winLoss(k, d, true)
    const start = winLoss(k, new Array(DIMS.length).fill(0), false)
    if (start < cur.L) {
      d = new Array(DIMS.length).fill(0)
      cur = winLoss(k, d, true)
    }
    for (let it = 0; it < opt.iters; it++) {
      const on = DIMS.map((_, j) => j).filter((j) => dimOn[j])
      const J = []
      for (const j of on) {
        const h = 0.25 * STEP[j]
        const c = [...d]
        c[j] = d[j] + h > BOUND * STEP[j] ? d[j] - h : d[j] + h
        const { res } = winLoss(k, c, true)
        const dh = c[j] - d[j]
        J.push(res.map((v, i) => (v - cur.res[i]) / dh))
      }
      const n = on.length
      const JtJ = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => {
        let s = 0
        for (let i = 0; i < cur.res.length; i++) s += J[a][i] * J[b][i]
        return s
      }))
      const g = J.map((col) => {
        let s = 0
        for (let i = 0; i < cur.res.length; i++) s += col[i] * cur.res[i]
        return -s
      })
      let best = null
      for (const mu of [1e-3, 1e-1]) {
        const A = JtJ.map((r, a) => r.map((v, b) => v + (a === b ? mu * (JtJ[a][a] + 1e-6) + 1e-9 : 0)))
        const step = solve(A, g)
        const c = [...d]
        on.forEach((j, a) => (c[j] = Math.max(-BOUND * STEP[j], Math.min(BOUND * STEP[j], d[j] + step[a]))))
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
  writeFileSync(join(dir, `fit-${opt.tag}-${idx}.json`), JSON.stringify({ id: ref.id, stage, knot: H, win: W, opt, dims: DIMS, D, evals, secs: Math.round(secs), meanStart, meanEnd, log }))
  console.log(JSON.stringify({ id: ref.id, stage, tag: opt.tag, knots: log.length, evals, secs: Math.round(secs), meanStart: +meanStart.toFixed(2), meanEnd: +meanEnd.toFixed(2) }))
}

// One log-mel frame (dB) of y centred at time c (s), same analysis as ceiling.mjs logMel.
const WINS = 0.025
let melBankC = null
let hanC = null
export function melFrame(y, c) {
  const win = Math.round(WINS * FS)
  let nfft = 1
  while (nfft < win) nfft <<= 1
  if (!melBankC) {
    const mel = (f) => 2595 * Math.log10(1 + f / 700)
    const inv = (m) => 700 * (10 ** (m / 2595) - 1)
    const pts = []
    for (let i = 0; i < N_MEL + 2; i++) pts.push(inv(mel(60) + ((mel(7600) - mel(60)) * i) / (N_MEL + 1)))
    melBankC = []
    for (let m = 0; m < N_MEL; m++) {
      const w = []
      for (let k = 0; k <= nfft / 2; k++) {
        const f = (k * FS) / nfft
        if (f > pts[m] && f < pts[m + 2]) w.push([k, f <= pts[m + 1] ? (f - pts[m]) / (pts[m + 1] - pts[m]) : (pts[m + 2] - f) / (pts[m + 2] - pts[m + 1])])
      }
      melBankC.push(w)
    }
    hanC = new Float64Array(win).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (win - 1)))
  }
  const re = new Float64Array(nfft)
  const im = new Float64Array(nfft)
  const s0 = Math.round(c * FS) - (win >> 1)
  for (let i = 0; i < win; i++) {
    const j = s0 + i
    re[i] = j >= 0 && j < y.length ? y[j] * hanC[i] : 0
  }
  fftIn(re, im)
  const row = new Float64Array(N_MEL)
  for (let m = 0; m < N_MEL; m++) {
    let s = 1e-10
    for (const [k, w] of melBankC[m]) s += w * (re[k] * re[k] + im[k] * im[k])
    row[m] = 10 * Math.log10(s)
  }
  return row
}

function fftIn(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < len / 2; k++) {
        const a = i + k
        const b = a + len / 2
        const tr = re[b] * cr - im[b] * ci
        const ti = re[b] * ci + im[b] * cr
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
        const nr = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = nr
      }
    }
  }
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
    fit(dir, +a2, a3, { tag: ti >= 0 ? args[ti + 1] : a3, knot: flag('knot', 0.02), win: flag('win', 0.1), iters: flag('iters', 2), prior: flag('prior', 0.5), smooth: flag('smooth', 1) })
  } else if (cmd === 'render') {
    const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
    const out = join(dir, a2)
    mkdirSync(out, { recursive: true })
    let n = 0
    refs.forEach((ref, i) => {
      const f = join(dir, `fit-${a2}-${i}.json`)
      if (!existsSync(f)) return
      const fj = JSON.parse(readFileSync(f, 'utf8'))
      const sc = buildScore(planB(ref), fj.knot, fj.D)
      writeWav(join(out, ref.id + '.wav'), norm07(renderScore(sc, VOICE, FS)), FS)
      n++
    })
    console.log(`${n} files in ${out}`)
  } else if (cmd === 'export') {
    // Absolute control tracks of the fitted renders, every 20 ms (training data for a text-to-control model):
    // the articulator state (ART), the smoothed source values and f0 as the engine had them, and the phone.
    const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
    const stage = a2
    const ARTK = ['q0', 'q1', 'q2', 'q3', 'lipAp', 'lipLen', 'tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg', 'velum']
    const SRCK = ['voicing', 'effort', 'aspiration', 'abduct', 'fricGain', 'Rd', 'lung']
    const out = { what: 'Geckopeach man voice: control tracks fitted to CMU ARCTIC bdl by copy synthesis (tools/copysynth.mjs)', stage, hop: 0.02,
      fields: [...ARTK, ...SRCK, 'f0', 'fricFreq'], source: 'CMU ARCTIC bdl (BSD-style licence), phone times by PocketSphinx forced alignment on the planner phones', sentences: [] }
    refs.forEach((ref, i) => {
      const f = join(dir, `fit-${stage}-${i}.json`)
      if (!existsSync(f)) return
      const fj = JSON.parse(readFileSync(f, 'utf8'))
      const sc = buildScore(planB(ref), fj.knot, fj.D)
      const e = new Engine(FS, VOICE)
      e.play(sc)
      const step = Math.round(0.02 * FS)
      const buf = new Float32Array(step)
      const rows = []
      for (let t = 0; t < sc.duration; t += 0.02) {
        e.render(buf, 0, step)
        rows.push([...ARTK.map((k, j) => +e.art.x[j].toFixed(3)), ...SRCK.map((k) => +e.src[k].toFixed(3)), +e.f0.toFixed(1), Math.round(e.srcT.fricFreq)])
      }
      out.sentences.push({ id: ref.id, text: ref.text, phones: ref.phones.map((p) => [p.p, p.t0, p.t1]), frames: rows })
    })
    writeFileSync(a3, JSON.stringify(out))
    console.log(`${out.sentences.length} sentences to ${a3}`)
  } else if (cmd === 'dist') {
    // Log-mel distance (dB, RMS over 40 bands, frame by frame on the recording's clock) per phone class, per condition.
    const conds = a2.split(',')
    const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
    const ok = refs.filter((r) => conds.every((c) => existsSync(join(dir, c, r.id + '.wav'))))
    const nrm = (F) => {
      const st = normStats(F)
      return F.map((r) => r.map((v, m) => Math.max(v, st.floor) - st.mean[m]))
    }
    const out = { sentences: ok.length, classes: Object.keys(CLASS), conds: {} }
    for (const c of conds) {
      const acc = {}
      for (const r of ok) {
        const a = readWav16(join(dir, r.wav))
        const b = readWav16(join(dir, c, r.id + '.wav'))
        const R = nrm(logMel(a.x, a.fs))
        const S = nrm(logMel(b.x, b.fs))
        for (let f = 0; f < Math.min(R.length, S.length); f++) {
          const ph = r.phones.find((q) => f * HOP >= q.t0 && f * HOP < q.t1)
          if (!ph) continue
          let d = 0
          for (let m = 0; m < N_MEL; m++) d += (R[f][m] - S[f][m]) ** 2
          d = Math.sqrt(d / N_MEL)
          for (const k of ['all', classOf(ph.p)]) {
            acc[k] = acc[k] || [0, 0, new Float64Array(N_MEL)]
            acc[k][0] += d
            acc[k][1]++
            for (let m = 0; m < N_MEL; m++) acc[k][2][m] += (R[f][m] - S[f][m]) ** 2
          }
        }
      }
      // band: RMS difference (dB) per mel band over the class's frames (40 bands, 60-7600 Hz).
      out.conds[c] = Object.fromEntries(Object.entries(acc).map(([k, [s, n, b]]) => [k, { dB: +(s / n).toFixed(2), frames: n, band: [...b].map((v) => +Math.sqrt(v / n).toFixed(2)) }]))
      console.log(c, Object.entries(out.conds[c]).map(([k, v]) => `${k} ${v.dB}`).join('  '))
    }
    if (a3) writeFileSync(a3, JSON.stringify(out, null, 1))
  } else console.error('usage: fit <dir> <i> son|full [--knot s] [--win s] [--iters n] [--prior w] [--smooth w] | render <dir> <stage>')
}
