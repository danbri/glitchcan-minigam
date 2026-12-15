// Synthesis-by-rule variants of the formant backend, for the control
// diagnosis (which of timing, articulatory formant mapping or transitions
// makes Geckopeach hard to understand). Method and results: the geckopeach
// skill, "Backends", and docs/geckopeach-20261215.md, "Synthesis by rule".
//
// Backends (also accepted by tools/render.mjs, render-batch.mjs and tune.py --backend):
//   rule          formant targets + rule transitions + rule sources, our planner's timing and F0 (A)
//   rulef         rule formants only; sources, gating and noise from our articulators (A, formants only)
//   rule-esp      as rule, with eSpeak NG's phone durations (B)
//   formant-esp   the articulatory formant backend on a score warped to eSpeak NG's durations (C)
//   tube-esp      the tube on the same warped score
//   formant-x110  the articulatory formant backend with F1-F3 x 1.1 (the area model's formants are ~9% low)
// eSpeak timing: the en-us voice's phoneme events (tools/espeak-timing.py, libespeak-ng; only the phone
// durations are read, nothing of eSpeak NG is copied), aligned to our phones by edit distance.
//
//   node geckopeach/tools/rule-variants.mjs render "Text." out.wav [variant] [voice]
//   node geckopeach/tools/rule-variants.mjs calibrate          # noise levels of the formant backend per phone
//   node geckopeach/tools/rule-variants.mjs tracks [out.json] [fs]  # F1-F3 of rule vs articulators, 50 sentences (fs 48000)
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { textToPhrases, loadLexicon, lexiconSize } from '../src/g2p.js'
import { plan } from '../src/planner.js'
import { Engine } from '../src/engine.js'
import { VOICES, vowelsFor } from '../src/voices.js'
import { VOWELS, CONS } from '../src/phonemes.js'
import { FormantCore } from '../src/formant.js'
import { ruleSegments, ruleTrack, RuleCore, ScaledFormantCore } from '../src/formant-rules.js'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const vowelTable = JSON.parse(readFileSync(here('../data/vowels.json'), 'utf8'))
const H95 = JSON.parse(readFileSync(here('../data/hillenbrand1995-means.json'), 'utf8')).groups
if (!lexiconSize()) loadLexicon(readFileSync(here('../data/cmudict.txt'), 'utf8'))

export const RULE_VARIANTS = ['rule', 'rulef', 'rule-esp', 'formant-esp', 'tube-esp', 'formant-x110']

// eSpeak NG en-us phoneme mnemonics -> ARPAbet; r-coloured vowels split into vowel + R.
const ESP = {
  '@': 'AH', '@2': 'AH', 'a#': 'AH', V: 'AH', I: 'IH', I2: 'IH', 'I#': 'IH', 'i:': 'IY', i: 'IY', E: 'EH', a: 'AE', aa: 'AE',
  0: 'AA', 'O:': 'AO', O2: 'AO', 'u:': 'UW', U: 'UH', oU: 'OW', eI: 'EY', aI: 'AY', aU: 'AW', OI: 'OY', '3:': 'ER', 3: 'ER',
  D: 'DH', T: 'TH', S: 'SH', Z: 'ZH', tS: 'CH', dZ: 'JH', N: 'NG', j: 'Y', h: 'HH', 'r-': 'R', 'n-': 'N', 't#': 'T', '?': 'T',
}
const ESP2 = { 'A@': ['AA', 'R'], 'O@': ['AO', 'R'], 'o@': ['AO', 'R'], 'e@': ['EH', 'R'], 'i@3': ['IH', 'R'], 'i@': ['IH', 'R'], 'U@': ['UH', 'R'], aI3: ['AY', 'ER'] }

// eSpeak NG phone durations for a text (the en-us voice's phoneme events,
// tools/espeak-timing.py): [{p (ARPAbet), dur (s)}], pauses dropped.
export function espeakPhones(text) {
  const out = JSON.parse(execFileSync('python3', ['-I', here('espeak-timing.py'), text], { encoding: 'utf8' }))
  const r = []
  for (const [m, , ms] of out) {
    if (m.startsWith('_')) continue
    if (m === ';' && r.length) {
      r[r.length - 1].dur += ms / 1000
      continue
    }
    if (ESP2[m]) {
      r.push({ p: ESP2[m][0], dur: (0.65 * ms) / 1000 }, { p: ESP2[m][1], dur: (0.35 * ms) / 1000 })
      continue
    }
    r.push({ p: ESP[m] || m.toUpperCase(), dur: ms / 1000 })
  }
  return r
}

// Needleman-Wunsch alignment of our phones (a) with eSpeak's (b): pairs [i|-1, j|-1].
function align(a, b) {
  const isV = (p) => VOWELS.has(p)
  const sim = (x, y) => (x === y ? 3 : isV(x) && isV(y) ? 1 : !isV(x) && !isV(y) ? (CONS[x]?.manner === CONS[y]?.manner ? 1 : 0.3) : -2)
  const G = -1.5
  const n = a.length
  const m = b.length
  const S = Array.from({ length: n + 1 }, () => new Float64Array(m + 1))
  for (let i = 1; i <= n; i++) S[i][0] = i * G
  for (let j = 1; j <= m; j++) S[0][j] = j * G
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) S[i][j] = Math.max(S[i - 1][j - 1] + sim(a[i - 1], b[j - 1]), S[i - 1][j] + G, S[i][j - 1] + G)
  const pairs = []
  let i = n
  let j = m
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && S[i][j] === S[i - 1][j - 1] + sim(a[i - 1], b[j - 1])) pairs.push([--i, --j])
    else if (i > 0 && S[i][j] === S[i - 1][j] + G) pairs.push([--i, -1])
    else pairs.push([-1, --j])
  }
  return pairs.reverse()
}

// New segment durations for our segments from eSpeak's: matched phones take
// eSpeak's duration; our extra phones keep ours, scaled by the overall ratio;
// eSpeak's extra phones add their time to the previous matched phone.
export function espeakDurations(segs, text) {
  const esp = espeakPhones(text)
  const a = segs.map((s) => s.p)
  const pairs = align(a, esp.map((x) => x.p))
  const oursTot = segs.reduce((x, s) => x + s.t1 - s.t0, 0)
  const espTot = esp.reduce((x, e) => x + e.dur, 0)
  const ratio = espTot / oursTot
  const dur = segs.map((s) => (s.t1 - s.t0) * ratio)
  let last = -1
  let pending = 0
  let matched = 0
  for (const [i, j] of pairs) {
    if (i >= 0 && j >= 0) {
      dur[i] = esp[j].dur + pending
      pending = 0
      last = i
      matched++
    } else if (j >= 0) {
      if (last >= 0) dur[last] += esp[j].dur
      else pending += esp[j].dur
    } else last = i
  }
  return { dur, matched, ours: segs.length, esp: esp.length, ratio }
}

// Warp a score to new segment durations: knots at every segment edge, pauses
// between phrases kept, piecewise linear in between, so every event keeps its
// place relative to its segment (leads scale with the segment they fall in).
export function warpScore(score, dur) {
  const segs = score.segments
  const knots = []
  let tn = segs[0].t0
  for (let i = 0; i < segs.length; i++) {
    if (i > 0) tn += segs[i].t0 - segs[i - 1].t1 // pause (or 0)
    knots.push([segs[i].t0, tn])
    tn += dur[i]
    knots.push([segs[i].t1, tn])
  }
  const warp = (t) => {
    if (t <= knots[0][0]) return t + knots[0][1] - knots[0][0]
    for (let k = 1; k < knots.length; k++) {
      const [a0, b0] = knots[k - 1]
      const [a1, b1] = knots[k]
      if (t <= a1) return a1 > a0 ? b0 + ((t - a0) / (a1 - a0)) * (b1 - b0) : b1
    }
    const [aL, bL] = knots[knots.length - 1]
    return t + bL - aL
  }
  const events = score.events.map((e) => ({ ...e, t: Math.max(0, warp(e.t)) })).sort((x, y) => x.t - y.t || x.pri - y.pri)
  const segments = segs.map((s, i) => ({ ...s, t0: knots[2 * i][1], t1: knots[2 * i + 1][1] }))
  return { events, duration: warp(score.duration), segments }
}

function runEngine(score, voice, fs, backend, makeCore, seed = 7) {
  const e = new Engine(fs, voice, seed, backend)
  if (makeCore) {
    e.core = makeCore(e.n)
    e.core.glottis.target.jitter = voice.jitter
    e.core.glottis.target.shimmer = voice.shimmer
  }
  e.play(score)
  const out = new Float32Array(Math.ceil((score.duration + 0.1) * fs))
  e.render(out)
  return { audio: out, core: e.core }
}

// Render text with a variant. Returns { score, audio, segs, track }.
export function renderVariant(text, voiceName = 'man', fs = 48000, variant = 'rule', opts = {}) {
  const voice = VOICES[voiceName]
  const phrases = textToPhrases(text)
  let score = plan(phrases, voice, vowelsFor(vowelTable, voice), opts)
  const esp = variant.endsWith('-esp')
  if (esp) score = warpScore(score, espeakDurations(score.segments, text).dur)
  if (variant === 'formant-x110') return { score, ...runEngine(score, voice, fs, 'formant', (n) => new ScaledFormantCore(fs, n, 7, 1.1)) }
  if (variant === 'formant-esp' || variant === 'tube-esp') {
    return { score, ...runEngine(score, voice, fs, variant.split('-')[0]) }
  }
  const segs = ruleSegments(phrases, score.segments)
  const track = ruleTrack(segs, voice, H95[voice.group], score.duration + 0.1)
  const mode = variant === 'rulef' ? 'formants' : 'full'
  const r = runEngine(score, voice, fs, 'formant', (n) => new RuleCore(fs, n, 7, track, mode))
  return { score, segs, track, ...r }
}

// --- CLI ---------------------------------------------------------------
async function sentences() {
  const py = `import sys,json; sys.path.insert(0, ${JSON.stringify(here('../..'))}); from geckopeach.harness.sentences import TRAIN,HELDOUT,HELDOUT2; print(json.dumps(TRAIN+HELDOUT+HELDOUT2))`
  return JSON.parse(execFileSync('python3', ['-c', py], { encoding: 'utf8' }))
}

// Mean parallel-branch drive of the articulatory formant backend per phone
// (frication) and per burst, to set RULE_KNOBS.af, fricScale and burst.
async function calibrate() {
  const fs = 16000
  const voice = VOICES.man
  const fric = {}
  const bursts = []
  for (const text of (await sentences()).slice(0, 20)) {
    const score = plan(textToPhrases(text), voice, vowelTable.groups.man)
    const log = []
    runEngine(score, voice, fs, 'formant', (n) => {
      const c = new FormantCore(fs, n, 7)
      const sc = c.setControl.bind(c)
      let t = 0
      c.setControl = (x) => {
        const b0 = c.par.burst
        sc(x)
        log.push([t, c.par.fric, c.par.burst > b0 + 1e-6 ? c.par.burst : 0, c.glottis.target.aspiration, c.glottis.target.voicing])
        t += c.blockLen / fs
      }
      return c
    })
    for (const s of score.segments) {
      const rows = log.filter((r) => r[0] >= s.t0 && r[0] < s.t1 + (CONS[s.p]?.manner === 'stop' ? 0.03 : 0))
      if (!rows.length) continue
      // 90th percentile within the segment (stops: and 30 ms after the release)
      const m = (k) => rows.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(rows.length * 0.9)]
      ;(fric[s.p] ||= []).push([m(1), m(3), m(4)])
    }
    for (const r of log) if (r[2] > 0) bursts.push(r[2])
  }
  const out = {}
  for (const [p, v] of Object.entries(fric)) {
    const avg = (k) => v.reduce((a, r) => a + r[k], 0) / v.length
    out[p] = { n: v.length, fric: +avg(0).toFixed(4), asp: +avg(1).toFixed(3), voicing: +avg(2).toFixed(3) }
  }
  console.log(JSON.stringify(out, null, 0).replace(/},/g, '},\n'))
  console.log('bursts n', bursts.length, 'mean', (bursts.reduce((a, b) => a + b, 0) / bursts.length).toFixed(4))
}

// F1-F3 tracks of rule vs articulator synthesis on the same (our) timing:
// vowel midpoints (articulatory vs Hillenbrand targets: undershoot), vowel
// onsets after each consonant place (loci), and time to reach the midpoint.
// fs 48 kHz as the renders: at 16 kHz the tract has its minimum of 16 sections
// (17.5 cm, not 15.8), and every formant came out 7-8% low (that was the "9%").
async function tracks(outFile, fs = 48000) {
  const voice = VOICES.man
  const H = H95.man
  const rows = []
  const all = await sentences()
  for (const text of all) {
    const phrases = textToPhrases(text)
    const score = plan(phrases, voice, vowelTable.groups.man)
    const segs = ruleSegments(phrases, score.segments)
    const track = ruleTrack(segs, voice, H, score.duration + 0.1)
    // Articulatory formants: the formant backend's smoothed F1-F3 per control block.
    const log = []
    runEngine(score, voice, fs, 'formant', (n) => {
      const c = new FormantCore(fs, n, 7)
      const sc = c.setControl.bind(c)
      let t = 0
      c.setControl = (x) => {
        sc(x)
        log.push([t, c.Fs[0], c.Fs[1], c.Fs[2], c.air.m])
        t += c.blockLen / fs
      }
      return c
    })
    const art = (t) => log[Math.min(log.length - 1, Math.max(0, Math.round(t / (32 / fs))))] // 32-sample blocks
    const rule = (t) => {
      const i = Math.min(track.N - 1, Math.round(t / track.dt))
      return [t, track.F[0][i], track.F[1][i], track.F[2][i]]
    }
    for (const s of segs) {
      if (!VOWELS.has(s.p)) continue
      const d = s.t1 - s.t0
      const mid = s.t0 + d / 2
      const on = s.t0 + Math.min(0.01, d / 4)
      const reach = (fn) => {
        // first time F2 is within 15% of its midpoint distance from the onset value
        const f0 = fn(on)[2]
        const fm = fn(mid)[2]
        const span = Math.abs(fm - f0)
        if (span < 60) return null
        for (let t = on; t <= mid; t += 0.002) if (Math.abs(fn(t)[2] - fm) <= 0.2 * span) return t - s.t0
        return mid - s.t0
      }
      const prevC = s.prev && !VOWELS.has(s.prev.p) ? s.prev.p : null
      const nextC = s.next && !VOWELS.has(s.next.p) ? s.next.p : null
      const off = s.t1 - Math.min(0.01, d / 4)
      const off25 = s.t1 - Math.min(0.025, d / 3)
      // Whole-vowel track distance: mean |ln(art/rule)| per formant, 5 ms frames.
      const dist = [0, 0, 0]
      let nf = 0
      for (let t = s.t0 + 0.0025; t < s.t1; t += 0.005, nf++) {
        const r = rule(t)
        const x = art(t)
        for (let k = 0; k < 3; k++) dist[k] += Math.abs(Math.log(x[k + 1] / r[k + 1]))
      }
      rows.push({
        dist: dist.map((x) => x / Math.max(1, nf)),
        ruleOff25: rule(off25).slice(1).map(Math.round), artOff25: art(off25).slice(1, 4).map(Math.round),
        text, p: s.p, stress: s.stress, dur: +d.toFixed(3), prevC, nextC,
        target: H[s.p] ? H[s.p].slice(0, 3) : null,
        ruleMid: rule(mid).slice(1).map(Math.round), artMid: art(mid).slice(1, 4).map(Math.round),
        ruleOn: rule(on).slice(1).map(Math.round), artOn: art(on).slice(1, 4).map(Math.round),
        ruleOff: rule(off).slice(1).map(Math.round), artOff: art(off).slice(1, 4).map(Math.round),
        ruleReach: reach(rule), artReach: reach((t) => art(t).slice(0, 4)),
      })
    }
  }
  if (outFile) writeFileSync(outFile, JSON.stringify(rows))
  summarise(rows)
}

function summarise(rows) {
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN)
  const SCH = [500, 1500, 2500]
  console.log('Vowel midpoints, stressed (stress 1), man: mean F1/F2/F3, rule (= Hillenbrand target) vs articulatory; undershoot = distance from schwa, art/rule')
  const byV = {}
  for (const r of rows) if (r.stress === 1 && r.target && r.dur > 0.06) (byV[r.p] ||= []).push(r)
  for (const [p, v] of Object.entries(byV).sort()) {
    const rm = [0, 1, 2].map((k) => mean(v.map((r) => r.ruleMid[k])))
    const am = [0, 1, 2].map((k) => mean(v.map((r) => r.artMid[k])))
    const dist = (f) => Math.hypot((f[0] - SCH[0]) / 1, (f[1] - SCH[1]) / 3)
    console.log(`  ${p.padEnd(3)} n=${String(v.length).padStart(3)}  rule ${rm.map(Math.round).join('/')}  art ${am.map(Math.round).join('/')}  ratio ${(dist(am) / dist(rm)).toFixed(2)}`)
  }
  const placeOf = (c) => (['P', 'B', 'M', 'F', 'V', 'W'].includes(c) ? 'labial' : ['T', 'D', 'N', 'S', 'Z', 'TH', 'DH', 'L'].includes(c) ? 'alveolar/dental' : ['K', 'G', 'NG'].includes(c) ? 'velar' : ['SH', 'ZH', 'CH', 'JH', 'Y'].includes(c) ? 'palatal' : c === 'R' ? 'R' : 'other')
  console.log('Vowel onset after a consonant (10 ms in): mean F2 onset - F2 mid (Hz), rule vs art; and F2 onset abs difference')
  const byP = {}
  for (const r of rows) if (r.prevC && r.dur > 0.06) (byP[placeOf(r.prevC)] ||= []).push(r)
  for (const [p, v] of Object.entries(byP)) {
    const dr = mean(v.map((r) => r.ruleOn[1] - r.ruleMid[1]))
    const da = mean(v.map((r) => r.artOn[1] - r.artMid[1]))
    const d1r = mean(v.map((r) => r.ruleOn[0] - r.ruleMid[0]))
    const d1a = mean(v.map((r) => r.artOn[0] - r.artMid[0]))
    const d3r = mean(v.map((r) => r.ruleOn[2] - r.ruleMid[2]))
    const d3a = mean(v.map((r) => r.artOn[2] - r.artMid[2]))
    const ad = mean(v.map((r) => Math.abs(r.ruleOn[1] - r.artOn[1])))
    console.log(`  ${p.padEnd(16)} n=${String(v.length).padStart(3)}  dF1 rule ${d1r.toFixed(0)} art ${d1a.toFixed(0)}   dF2 rule ${dr.toFixed(0)} art ${da.toFixed(0)}   dF3 rule ${d3r.toFixed(0)} art ${d3a.toFixed(0)}   |F2on rule-art| ${ad.toFixed(0)}`)
  }
  console.log('Vowel offset before a consonant (10 ms before end): dF2 = offset - mid')
  const byN = {}
  const mannerOf = (c) => (CONS[c] ? (CONS[c].manner === 'affr' ? 'stop' : CONS[c].manner) : '?')
  for (const r of rows) if (r.nextC && r.dur > 0.06) (byN[placeOf(r.nextC) + ' ' + mannerOf(r.nextC)] ||= []).push(r)
  for (const [p, v] of Object.entries(byN)) {
    const dr = mean(v.map((r) => r.ruleOff[1] - r.ruleMid[1]))
    const da = mean(v.map((r) => r.artOff[1] - r.artMid[1]))
    const d1r = mean(v.map((r) => r.ruleOff[0] - r.ruleMid[0]))
    const d1a = mean(v.map((r) => r.artOff[0] - r.artMid[0]))
    const e1r = mean(v.map((r) => r.ruleOff25[0] - r.ruleMid[0]))
    const e1a = mean(v.map((r) => r.artOff25[0] - r.artMid[0]))
    const e2r = mean(v.map((r) => r.ruleOff25[1] - r.ruleMid[1]))
    const e2a = mean(v.map((r) => r.artOff25[1] - r.artMid[1]))
    console.log(`  ${p.padEnd(16)} n=${String(v.length).padStart(3)}  dF1 rule ${d1r.toFixed(0)} art ${d1a.toFixed(0)}   dF2 rule ${dr.toFixed(0)} art ${da.toFixed(0)}   at -25 ms: dF1 rule ${e1r.toFixed(0)} art ${e1a.toFixed(0)}  dF2 rule ${e2r.toFixed(0)} art ${e2a.toFixed(0)}`)
  }
  const dd = rows.filter((r) => r.dur > 0.05)
  console.log(`Track distance, all vowels (mean |ln art/rule| x 100, 5 ms frames, n=${dd.length}): F1 ${(100 * mean(dd.map((r) => r.dist[0]))).toFixed(1)} F2 ${(100 * mean(dd.map((r) => r.dist[1]))).toFixed(1)} F3 ${(100 * mean(dd.map((r) => r.dist[2]))).toFixed(1)}`)
  const rr = rows.filter((r) => r.ruleReach != null && r.artReach != null)
  console.log(`F2 reach time (onset to within 20% of the midpoint value), n=${rr.length}: rule ${(1000 * mean(rr.map((r) => r.ruleReach))).toFixed(0)} ms, art ${(1000 * mean(rr.map((r) => r.artReach))).toFixed(0)} ms; vowel dur mean ${(1000 * mean(rr.map((r) => r.dur))).toFixed(0)} ms`)
  // Vowel space spread: std of F2 midpoints across all vowels.
  const sd = (a) => Math.sqrt(mean(a.map((x) => (x - mean(a)) ** 2)))
  const all = rows.filter((r) => r.dur > 0.05)
  console.log(`Spread of vowel midpoints (sd, all vowels, n=${all.length}): F1 rule ${sd(all.map((r) => r.ruleMid[0])).toFixed(0)} art ${sd(all.map((r) => r.artMid[0])).toFixed(0)}; F2 rule ${sd(all.map((r) => r.ruleMid[1])).toFixed(0)} art ${sd(all.map((r) => r.artMid[1])).toFixed(0)}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...a] = process.argv.slice(2)
  if (cmd === 'render') {
    const { writeWav } = await import('./analysis.mjs')
    const r = renderVariant(a[0], a[3] || 'man', 48000, a[2] || 'rule')
    let pk = 1e-9
    for (const x of r.audio) pk = Math.max(pk, Math.abs(x))
    for (let i = 0; i < r.audio.length; i++) r.audio[i] *= 0.9 / pk
    writeWav(a[1], r.audio, 48000)
    console.log(r.score.segments.map((s) => `${s.p}:${Math.round((s.t1 - s.t0) * 1000)}`).join(' '))
  } else if (cmd === 'calibrate') await calibrate()
  else if (cmd === 'tracks') {
    // GECKO_KNOBS='{"CONS_KNOBS.closureLead": 0.04}' measures the tracks with those knobs (tools/knobs.mjs).
    if (process.env.GECKO_KNOBS) (await import('./knobs.mjs')).applyKnobs(JSON.parse(process.env.GECKO_KNOBS))
    await tracks(a[0], +(a[1] || 48000))
  }
  else if (cmd === 'esp') {
    const score = plan(textToPhrases(a[0]), VOICES.man, vowelTable.groups.man)
    const r = espeakDurations(score.segments, a[0])
    console.log(JSON.stringify({ ...r, dur: undefined }), score.segments.map((s, i) => `${s.p}:${Math.round((s.t1 - s.t0) * 1000)}->${Math.round(r.dur[i] * 1000)}`).join(' '))
  } else console.log('commands: render, calibrate, tracks, esp')
}
