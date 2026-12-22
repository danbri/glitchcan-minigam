// Ceiling experiment: how good can the man voice get if its control is right?
//   node geckopeach/tools/ceiling.mjs phones <texts.json>                 # our g2p words and phones (for ceiling-ref.py)
//   node geckopeach/tools/ceiling.mjs render <dir> A|Bt|B|C               # WAVs for one condition into <dir>/<cond>/
//   nice -n 10 node geckopeach/tools/ceiling.mjs search <dir> <i> [evals-per-segment]   # condition C, sentence i
// <dir> is made by tools/ceiling-ref.py: ref.json (text, phrased text, phones with recorded times, f0 track) and
// the recordings. Conditions: A = rule planner (src/planner.js, unchanged); B = the same plan with its events
// moved onto the recorded phone times (piecewise linear map) and the pitch events replaced by the recorded f0;
// Bt = B with the rule pitch contour (moved with the timing) in place of the recorded f0; C = B plus a
// per-segment correction of 12 numbers (DIMS) found by coordinate search against the log-mel distance to the
// recording. Nothing in src/ is changed: the score is edited after plan().
// Method, numbers and decision: docs/geckopeach-control-model-20261215.md; the geckopeach skill, "Ceiling".
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadLexicon, textToPhrases } from '../src/g2p.js'
import { plan, speedEvents } from '../src/planner.js'
import { renderScore } from '../src/engine.js'
import { VOICES, vowelsFor } from '../src/voices.js'
import { writeWav } from './analysis.mjs'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
loadLexicon(readFileSync(here('../data/cmudict.txt'), 'utf8'))
const vowelTable = JSON.parse(readFileSync(here('../data/vowels.json'), 'utf8'))
const VOICE = VOICES.man
const TABLE = vowelsFor(vowelTable, VOICE)
const FS = 48000

// The correction per segment: articulator target offsets (added to the rule target over the segment's window),
// log factor on fricGain, offset on Rd. STEP is the first search step, the bound is BOUND x STEP.
export const DIMS = ['q0', 'q1', 'q2', 'q3', 'lipAp', 'lipLen', 'tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg', 'logFric', 'Rd']
const STEP = [0.4, 0.15, 0.15, 0.2, 0.5, 0.04, 0.08, 0.4, 0.08, 0.4, 0.8, 0.3]
const BOUND = 2.5
const ART_DIMS = DIMS.slice(0, 10)
const WIN_LEAD = 0.05 // s: a segment's window starts this long before its recorded start (gestures lead)

// ---------- score editing ----------

// Piecewise-linear map from rule time to recorded time, knots at every segment edge.
function timeMap(ruleSegs, refPh) {
  const xs = []
  const ys = []
  ruleSegs.forEach((s, i) => {
    xs.push(s.t0, s.t1)
    ys.push(refPh[i].t0, refPh[i].t1)
  })
  return (t) => {
    if (t <= xs[0]) return ys[0] + (t - xs[0])
    if (t >= xs[xs.length - 1]) return ys[ys.length - 1] + (t - xs[xs.length - 1])
    let i = 1
    while (xs[i] < t) i++
    const x0 = xs[i - 1]
    const x1 = xs[i]
    if (x1 - x0 < 1e-9) return ys[i]
    return ys[i - 1] + ((t - x0) / (x1 - x0)) * (ys[i] - ys[i - 1])
  }
}

function checkPhones(ruleSegs, refPh, tag) {
  const a = ruleSegs.map((s) => s.p).join(' ')
  const b = refPh.map((s) => s.p).join(' ')
  if (a !== b) throw new Error(`${tag}: phone mismatch\n rule ${a}\n ref  ${b}`)
}

// Condition A: the plan as the rules make it.
export function planA(ref) {
  return plan(textToPhrases(ref.text), VOICE, TABLE)
}

// Condition B: recorded timing (phrased text: a recorded pause becomes a comma) and recorded f0.
// keepRulePitch: condition Bt (recorded timing, the rule pitch contour moved with it).
export function planB(ref, keepRulePitch = false) {
  const sc = plan(textToPhrases(ref.phrased), VOICE, TABLE)
  checkPhones(sc.segments, ref.phones, ref.id)
  const map = timeMap(sc.segments, ref.phones)
  const ev = []
  for (const e of sc.events) {
    const o = { ...e, t: Math.max(0, map(e.t)) }
    if (!keepRulePitch) delete o.f0
    if (o.a || o.s || o.label || o.f0 !== undefined) ev.push(o)
  }
  // RATE_KNOBS.artRateK on: the articulator speed follows the recorded phone times (off: no speed event, as before).
  if (sc.artRate) ev.push(...speedEvents(ref.phones.map((p, i) => ({ t0: p.t0, t1: p.t1, ref: sc.artRef[i] })), sc.artRate, ref.phones[ref.phones.length - 1].t1 + 0.1))
  if (keepRulePitch) {
    ev.sort((x, y) => x.t - y.t || x.pri - y.pri)
    return { events: ev, duration: Math.max(ref.phones[ref.phones.length - 1].t1 + 0.25, map(sc.duration)), segments: ref.phones.map((p) => ({ ...p })) }
  }
  // f0: the recorded track every 10 ms, unvoiced gaps bridged linearly (the engine smooths with f0Smooth).
  const f = ref.f0 // [[t, hz|0], ...]
  const voiced = f.filter(([, hz]) => hz > 0)
  for (const [t] of f) {
    let hz
    const j = voiced.findIndex(([tv]) => tv >= t)
    if (j === 0) hz = voiced[0][1]
    else if (j < 0) hz = voiced[voiced.length - 1][1]
    else {
      const [ta, ha] = voiced[j - 1]
      const [tb, hb] = voiced[j]
      hz = tb - ta < 1e-9 ? hb : ha + ((t - ta) / (tb - ta)) * (hb - ha)
    }
    ev.push({ t, pri: 0, f0: hz })
  }
  const last = ref.phones[ref.phones.length - 1].t1
  const duration = Math.max(last + 0.25, map(sc.duration))
  ev.sort((x, y) => x.t - y.t || x.pri - y.pri)
  return { events: ev, duration, segments: ref.phones.map((p) => ({ ...p })) }
}

// Window of segment i in recorded time.
const winStart = (ref, i) => (i === 0 ? 0 : ref.phones[i].t0 - WIN_LEAD)

// Condition C: B with corrections deltas[i] (arrays of DIMS length, or null) applied per segment window.
export function planC(ref, base, deltas) {
  const n = ref.phones.length
  const starts = ref.phones.map((_, i) => winStart(ref, i))
  const segAt = (t) => {
    let i = 0
    while (i + 1 < n && starts[i + 1] <= t) i++
    return i
  }
  const cur = {} // rule targets so far
  const ev = []
  let si = -1
  const startWindow = (i, t) => {
    const d = deltas[i]
    if (!d) return
    const a = {}
    for (let k = 0; k < ART_DIMS.length; k++) if (ART_DIMS[k] in cur) a[ART_DIMS[k]] = cur[ART_DIMS[k]] + d[k]
    ev.push({ t, pri: 1.5, a, s: { Rd: VOICE.Rd + d[11] } })
  }
  for (const e of base.events) {
    const i = segAt(e.t)
    while (si < i) {
      si++
      if (si > 0 && !deltas[si] && deltas[si - 1]) {
        // Leaving a corrected window into an uncorrected one: restore the rule targets.
        ev.push({ t: starts[si], pri: 1.5, a: pick(cur, ART_DIMS), s: { Rd: VOICE.Rd } })
      }
      startWindow(si, Math.max(0, starts[si]))
    }
    const o = { ...e }
    if (e.a) {
      Object.assign(cur, e.a)
      const d = deltas[i]
      if (d) {
        o.a = { ...e.a }
        for (let k = 0; k < ART_DIMS.length; k++) if (ART_DIMS[k] in o.a) o.a[ART_DIMS[k]] += d[k]
      }
    }
    if (e.s && 'fricGain' in e.s && deltas[i]) o.s = { ...e.s, fricGain: e.s.fricGain * Math.exp(deltas[i][10]) }
    if (e.s && 'Rd' in e.s && deltas[i]) o.s = { ...(o.s || e.s), Rd: e.s.Rd + deltas[i][11] }
    ev.push(o)
  }
  ev.sort((x, y) => x.t - y.t || x.pri - y.pri)
  return { ...base, events: ev }
}
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]))

// ---------- log-mel ----------

const N_MEL = 40
const HOP = 0.01
const WIN = 0.025
const FMIN = 60
const FMAX = 7600

function fft(re, im) {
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

const melCache = new Map()
function melBank(fs, nfft) {
  const key = fs + ':' + nfft
  if (melCache.has(key)) return melCache.get(key)
  const mel = (f) => 2595 * Math.log10(1 + f / 700)
  const inv = (m) => 700 * (10 ** (m / 2595) - 1)
  const pts = []
  for (let i = 0; i < N_MEL + 2; i++) pts.push(inv(mel(FMIN) + ((mel(FMAX) - mel(FMIN)) * i) / (N_MEL + 1)))
  const bank = []
  for (let m = 0; m < N_MEL; m++) {
    const w = new Float64Array(nfft / 2 + 1)
    for (let k = 0; k <= nfft / 2; k++) {
      const f = (k * fs) / nfft
      if (f > pts[m] && f < pts[m + 2]) w[k] = f <= pts[m + 1] ? (f - pts[m]) / (pts[m + 1] - pts[m]) : (pts[m + 2] - f) / (pts[m + 2] - pts[m + 1])
    }
    bank.push(w)
  }
  melCache.set(key, bank)
  return bank
}

// Log-mel frames (dB, power) of x at fs, frames centred at k*HOP, from frame f0 to f1 (exclusive).
export function logMel(x, fs, f0 = 0, f1 = Math.floor(x.length / fs / HOP)) {
  const win = Math.round(WIN * fs)
  let nfft = 1
  while (nfft < win) nfft <<= 1
  const bank = melBank(fs, nfft)
  const han = new Float64Array(win).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (win - 1)))
  const out = []
  const re = new Float64Array(nfft)
  const im = new Float64Array(nfft)
  const pw = new Float64Array(nfft / 2 + 1)
  for (let f = f0; f < f1; f++) {
    const c = Math.round(f * HOP * fs) - (win >> 1)
    re.fill(0)
    im.fill(0)
    for (let i = 0; i < win; i++) {
      const j = c + i
      re[i] = j >= 0 && j < x.length ? x[j] * han[i] : 0
    }
    fft(re, im)
    for (let k = 0; k <= nfft / 2; k++) pw[k] = re[k] * re[k] + im[k] * im[k]
    const row = new Float64Array(N_MEL)
    for (let m = 0; m < N_MEL; m++) {
      let s = 1e-10
      const w = bank[m]
      for (let k = 0; k <= nfft / 2; k++) if (w[k]) s += w[k] * pw[k]
      row[m] = 10 * Math.log10(s)
    }
    out.push(row)
  }
  return out
}

// Normalise: subtract the per-band mean over frames within 50 dB of the loudest frame (speaker and channel),
// and floor at 60 dB below the loudest frame.
export function normStats(frames) {
  const lvl = frames.map((r) => Math.max(...r))
  const top = Math.max(...lvl)
  const mean = new Float64Array(N_MEL)
  let n = 0
  frames.forEach((r, i) => {
    if (lvl[i] > top - 50) {
      for (let m = 0; m < N_MEL; m++) mean[m] += r[m]
      n++
    }
  })
  for (let m = 0; m < N_MEL; m++) mean[m] /= Math.max(1, n)
  return { mean, floor: top - 60, top }
}
const applyNorm = (r, st) => r.map((v, m) => Math.max(v, st.floor) - st.mean[m])

// Mean frame distance (RMS over bands, dB) between two normalised frame lists, frame by frame.
function frameDist(a, b) {
  let s = 0
  for (let i = 0; i < a.length; i++) {
    let d = 0
    for (let m = 0; m < N_MEL; m++) d += (a[i][m] - b[i][m]) ** 2
    s += Math.sqrt(d / N_MEL)
  }
  return s / Math.max(1, a.length)
}

// ---------- I/O ----------

function readWav16(path) {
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

function norm07(audio) {
  let pk = 1e-9
  for (const v of audio) pk = Math.max(pk, Math.abs(v))
  const a = new Float32Array(audio.length)
  for (let i = 0; i < a.length; i++) a[i] = (audio[i] * 0.7) / pk
  return a
}

const loadRefs = (dir) => JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))

// ---------- search ----------

function search(dir, idx, perSeg) {
  const refs = loadRefs(dir)
  const ref = refs[idx]
  const { x, fs } = readWav16(join(dir, ref.wav))
  const R = logMel(x, fs)
  const rst = normStats(R)
  const Rn = R.map((r) => applyNorm(r, rst))
  const base = planB(ref)
  // Synthesis statistics are fixed from the B render, so a window's loss depends on that window only.
  const b = renderScore(base, VOICE, FS)
  const S = logMel(b, FS)
  const sst = normStats(S)
  const n = ref.phones.length
  const deltas = new Array(n).fill(null)
  let evals = 0
  const t0 = performance.now()
  const lossWin = (i, d) => {
    deltas[i] = d
    const p = ref.phones[i]
    const a0 = Math.max(0, Math.floor((p.t0 - 0.02) / HOP))
    const a1 = Math.min(R.length, Math.ceil((p.t1 + 0.06) / HOP))
    const sc = planC(ref, base, deltas)
    // Render only up to the end of the scored frames.
    const sc2 = { ...sc, duration: Math.min(sc.duration, a1 * HOP + 0.05) }
    const y = renderScore(sc2, VOICE, FS)
    evals++
    const Y = logMel(y, FS, a0, a1).map((r) => applyNorm(r, sst))
    let reg = 0
    for (let k = 0; k < DIMS.length; k++) reg += (d[k] / STEP[k]) ** 2
    return frameDist(Y, Rn.slice(a0, a1)) + 0.05 * reg
  }
  const log = []
  // Two sweeps over the segments: a coarse one, then a finer one (later segments' corrections now in place).
  const sweeps = [Math.ceil(perSeg * 0.65), Math.floor(perSeg * 0.35)]
  for (let sw = 0; sw < sweeps.length; sw++) {
    for (let i = 0; i < n; i++) {
      if (ref.phones[i].p === 'sil') continue
      let d = deltas[i] ? [...deltas[i]] : new Array(DIMS.length).fill(0)
      let best = lossWin(i, d)
      const start = best
      // Cyclic coordinate search: try +step then -step on each dimension in turn; a success keeps the
      // direction and grows the step by 1.5, a full cycle without success halves it.
      let step = sw === 0 ? 1.5 : 0.5
      let used = 1
      let k = 0
      let sinceGain = 0
      while (used < sweeps[sw] && step > 0.05) {
        let gained = false
        for (const sgn of [1, -1]) {
          const c = [...d]
          c[k] = Math.max(-BOUND * STEP[k], Math.min(BOUND * STEP[k], c[k] + sgn * step * STEP[k]))
          if (c[k] === d[k]) continue
          const l = lossWin(i, c)
          used++
          if (l < best) {
            best = l
            d = c
            gained = true
            break
          }
        }
        if (gained) {
          sinceGain = 0
          step = Math.min(2, step * 1.5)
        } else if (++sinceGain >= DIMS.length) {
          sinceGain = 0
          step *= 0.5
        }
        k = (k + 1) % DIMS.length
      }
      deltas[i] = d
      log.push({ sweep: sw, seg: i, p: ref.phones[i].p, start: +start.toFixed(3), end: +best.toFixed(3), evals: used })
      console.error(`${ref.id} sweep ${sw} seg ${i}/${n} ${ref.phones[i].p}: ${start.toFixed(2)} -> ${best.toFixed(2)} (${used})`)
    }
  }
  const secs = (performance.now() - t0) / 1000
  writeFileSync(join(dir, `deltas-${idx}.json`), JSON.stringify({ id: ref.id, dims: DIMS, deltas, evals, secs, log }))
  console.log(JSON.stringify({ id: ref.id, evals, secs: Math.round(secs) }))
}

// ---------- main ----------

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, a1, a2, a3] = process.argv.slice(2)
  if (cmd === 'phones') {
    const texts = JSON.parse(readFileSync(a1, 'utf8'))
    console.log(JSON.stringify(texts.map((t) => textToPhrases(t).map((ph) => ({ end: ph.end, words: ph.words.map((w) => ({ text: w.text, source: w.source, phones: w.phones.map((p) => p.p) })) })))))
  } else if (cmd === 'render') {
    const refs = loadRefs(a1)
    const out = join(a1, a2)
    mkdirSync(out, { recursive: true })
    refs.forEach((ref, i) => {
      let sc
      if (a2 === 'A') sc = planA(ref)
      else if (a2 === 'B') sc = planB(ref)
      else if (a2 === 'Bt') sc = planB(ref, true)
      else {
        const f = join(a1, `deltas-${i}.json`)
        const d = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).deltas : []
        sc = planC(ref, planB(ref), ref.phones.map((_, k) => d[k] || null))
      }
      writeWav(join(out, ref.id + '.wav'), norm07(renderScore(sc, VOICE, FS)), FS)
    })
    console.log(`${refs.length} files in ${out}`)
  } else if (cmd === 'search') search(a1, +a2, +(a3 || 120))
  else console.error('usage: phones <texts.json> | render <dir> A|B|C | search <dir> <i> [evals-per-segment]')
}
