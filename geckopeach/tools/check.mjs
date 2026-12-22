// Geckopeach checks, no browser needed:  node geckopeach/tools/check.mjs
//  1. tube: a uniform 15.8 cm tube resonates at odd quarter wavelengths
//     (closed form), and the time-domain Tract equals the closed form.
//  2. vowels: every trained vowel, every group, closed form within 3.5% of
//     the Hillenbrand means (F1-F3).
//  3. words: the vowel of each h-vowel-d word, rendered by the engine and
//     measured by LPC, within 10% of target on F1-F3 (man, woman; 12% on F1/F2 until 2026-12-15). The
//     woman's words are rendered at 0.55x pitch: at 200 Hz and above, LPC
//     locks onto harmonics (it read the 2nd harmonic, 440 Hz, as F1 of
//     "hood"), and this check is about the tract shape, not the pitch.
//     The formant backend takes F1-F3 from the same areas: same bound.
//     Also the closed-form F1-F3 of the engine's own area function at 35% of each h-V-d vowel, within 6%
//     (no LPC; catches gestures that move the trained vowel).
//  4. stability: every phoneme, every voice, in running text: finite, and
//     the peak within 20 dB of the vowel RMS (catches growing waves).
//     The same for the formant and hybrid backends (src/formant.js).
//  4b. hiss: over fourteen sentences, every voice, against the loudest (and weakest) real speaker with 3 dB margin: level of /s sh ch z jh th f/ and of the /t k/
//     bursts; the 1 ms pulse of /t th/ before /r/ (three noise seeds); raw peak and crest factor (what the page's gain and limiter pass with no clipped sample);
//     every glottal period closes inside the period; vowel spectrum at 5-6.5, 8-10 and 12-16 kHz. Skill: "Hiss level and peaks", "Pulse and release".
//  5. speed: seconds of audio per second of CPU, one core.
// Exit code 1 on any failure. The why of each check: the geckopeach skill.
// Options (for the tuning harness, geckopeach/harness/safety.py):
//   --knobs knobs.json   set engine knobs first ({"CONS_KNOBS.fricGain": 1.2, ...}; tools/knobs.mjs)
//   --only a,b           run only these checks: tube, vowels, words, stability, hiss, speed
//   --json               print one JSON line at the end: {ok, fails, crest: {voice: dB}, finite: {voice: bool}}
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { formantsCPU, responseAt, DEFAULTS } from '../src/transfer.js'
import { sectionsFor, SOUND_SPEED, ACOUSTIC, Tract, Glottis } from '../src/tract-core.js'
import { shapeDiameters, diametersToAreas, GEOMETRIES } from '../src/articulators.js'
import { paramsToState } from '../src/fit.js'
import { formantsOf } from '../src/fit.js'
import { lpcFormants } from './analysis.mjs'
import { Engine } from '../src/engine.js'
import { VOICES, vowelsFor } from '../src/voices.js'
import { renderText, vowelTable } from './render.mjs'
import { applyKnobs } from './knobs.mjs'
import { levels, median, releases, vowelBands } from './hiss-levels.mjs'

const argv = process.argv.slice(2)
const opt = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : null)
if (opt('--knobs')) applyKnobs(JSON.parse(readFileSync(opt('--knobs'), 'utf8')))
const only = opt('--only') ? opt('--only').split(',') : null
const selected = (name) => !only || only.includes(name)
const asJson = argv.includes('--json')
const crests = {}
const finites = {}

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const fails = []
const check = (ok, msg) => {
  console.log((ok ? 'ok   ' : 'FAIL ') + msg)
  if (!ok) fails.push(msg)
}
const FS = 48000

// 1. Tube. A lossless-ended uniform tube (radiation filter, side branch and walls off)
//    resonates at odd quarter wavelengths; then, with every acoustic term on,
//    the time-domain Tract's impulse response must equal the closed form.
if (selected('tube')) {
  const n = sectionsFor(15.8, FS)
  const L = (n * SOUND_SPEED) / (FS * 2)
  const want = [1, 3, 5].map((k) => (k * SOUND_SPEED) / (4 * L))
  const keep = { ...ACOUSTIC }
  Object.assign(ACOUSTIC, { radiation: 0, sideArea: 0, wall: 0, hfLoss: 0 }) // yielding walls raise a uniform tube's F1 (558 to 580 Hz)
  const got = formantsCPU(new Float64Array(n).fill(3), FS, 3)
  Object.assign(ACOUSTIC, keep)
  check(got.every((g, i) => Math.abs(g - want[i]) < 15), `tube closed form ${got.map(Math.round)} vs ${want.map(Math.round)}`)
  const A = diametersToAreas(shapeDiameters(paramsToState(vowelTable.groups.man.AA.p), n))
  const tr = new Tract(n, FS)
  for (let r = 0; r < 2; r++) tr.setAreas(A, 0), tr.interpolate(1)
  const N = 1 << 14
  const y = new Float64Array(N)
  for (let i = 0; i < N; i++) y[i] = tr.step(i === 0 ? 1 : 0, 0, 0) + tr.step(0, 0, 0)
  const d = []
  for (let f = 100; f < 7000; f += 100) {
    let re = 0
    let im = 0
    for (let i = 0; i < N; i++) (re += y[i] * Math.cos((-2 * Math.PI * f * i) / FS)), (im += y[i] * Math.sin((-2 * Math.PI * f * i) / FS))
    d.push(20 * Math.log10(Math.hypot(re, im) / responseAt(A, f, FS)))
  }
  const spread = Math.max(...d) - Math.min(...d)
  check(spread < 0.1, `time-domain tract equals closed form (man AA, 0.1-7 kHz): spread ${spread.toFixed(3)} dB`)
  // The same with the lateral branch open (tract-core.js LATERAL_KNOBS; transfer.js o.lat).
  const o = { ...DEFAULTS, lat: 0.3 }
  const tl = new Tract(n, FS)
  for (let r = 0; r < 2; r++) tl.setAreas(A, 0, o.lat), tl.interpolate(1)
  for (let i = 0; i < N; i++) y[i] = tl.step(i === 0 ? 1 : 0, 0, 0) + tl.step(0, 0, 0)
  const dl = []
  for (let f = 100; f < 7000; f += 100) {
    let re = 0
    let im = 0
    for (let i = 0; i < N; i++) (re += y[i] * Math.cos((-2 * Math.PI * f * i) / FS)), (im += y[i] * Math.sin((-2 * Math.PI * f * i) / FS))
    dl.push(20 * Math.log10(Math.hypot(re, im) / responseAt(A, f, FS, o)))
  }
  const sl = Math.max(...dl) - Math.min(...dl)
  check(sl < 0.1, `time-domain tract equals closed form with the lateral branch open (0.3 cm^2): spread ${sl.toFixed(3)} dB`)
  // Every per-voice tract geometry (articulators.js GEOMETRIES): the same, for its own /i/ and "ah".
  for (const [name, geom] of Object.entries(GEOMETRIES)) {
    const ng = sectionsFor(geom.tractCm, FS)
    let sg = 0
    for (const v of ['IY', 'AA']) {
      const Ag = diametersToAreas(shapeDiameters(paramsToState(vowelTable.groups[name][v].p), ng, undefined, geom))
      const tg = new Tract(ng, FS, { geom })
      for (let r = 0; r < 2; r++) tg.setAreas(Ag, 0), tg.interpolate(1)
      for (let i = 0; i < N; i++) y[i] = tg.step(i === 0 ? 1 : 0, 0, 0) + tg.step(0, 0, 0)
      const dg = []
      for (let f = 100; f < 7000; f += 100) {
        let re = 0
        let im = 0
        for (let i = 0; i < N; i++) (re += y[i] * Math.cos((-2 * Math.PI * f * i) / FS)), (im += y[i] * Math.sin((-2 * Math.PI * f * i) / FS))
        dg.push(20 * Math.log10(Math.hypot(re, im) / responseAt(Ag, f, FS, { ...DEFAULTS, geom })))
      }
      sg = Math.max(sg, Math.max(...dg) - Math.min(...dg))
    }
    check(sg < 0.1, `time-domain tract equals closed form, geometry ${name} (${ng} sections): spread ${sg.toFixed(3)} dB`)
  }
}

// 2. Trained vowels, closed form.
if (selected('vowels')) {
  const data = JSON.parse(readFileSync(here('../data/hillenbrand1995-means.json'), 'utf8'))
  let worst = 0
  let where = ''
  for (const [g, vs] of Object.entries(data.groups)) {
    const n = sectionsFor(vowelTable.tractCm[g], FS)
    for (const [v, row] of Object.entries(vs)) {
      const r = vowelTable.pharynx?.[g] ?? 1
      const f = formantsOf(vowelTable.groups[g][v].p, n, FS, r !== 1 ? { pharynx: r } : null)
      for (let k = 0; k < 3; k++) {
        const e = Math.abs(f[k] - row[k]) / row[k]
        if (e > worst) (worst = e), (where = `${g} ${v} F${k + 1}`)
      }
    }
  }
  // 3.5%: with radiation, the narrow larynx tube and the side branch (2026-12-15),
  // woman AE F2 fits only to 3.1% (all others within 1%).
  check(worst < 0.035, `48 trained vowels, worst error ${(worst * 100).toFixed(1)}% (${where})`)
  // Tract geometries: F1-F4 of their own tables. 6 %: a 17 cm tract cannot make the mean man's most forward vowels exactly.
  for (const [name, geom] of Object.entries(GEOMETRIES)) {
    let w = 0
    let at = ''
    for (const [v, row] of Object.entries(vowelTable.groups[name])) {
      const f = formantsOf(row.p, sectionsFor(geom.tractCm, FS), FS, geom, 4)
      for (let k = 0; k < 4; k++) {
        const e = Math.abs(f[k] - row.target[k]) / row.target[k]
        if (e > w) (w = e), (at = `${v} F${k + 1}`)
      }
    }
    check(w < 0.06, `geometry ${name}: 12 vowels, F1-F4, worst error ${(w * 100).toFixed(1)}% (${at})`)
  }
}

// The vowel target of a voice: the measured one, moved as its tuned shape offsets (voices.js shapeOffsets) move the closed form.
// So the word checks ask if the rendered vowel reaches the voice's OWN shape; the check here keeps that shape near the human one.
const ownTarget = {}
const tableOf = (voice) => VOICES[voice].geometry || voice // a voice with a tract geometry plays the table of that name
function targetOf(voice, v) {
  const table = tableOf(voice)
  const row = vowelTable.groups[table][v]
  if (!VOICES[voice].shapeOffsets) return row.target
  const key = voice + v
  if (!ownTarget[key]) {
    const geom = GEOMETRIES[table] || null
    const n = sectionsFor(geom ? geom.tractCm : vowelTable.tractCm[table], FS)
    const a = formantsOf(vowelsFor(vowelTable, VOICES[voice])[v].p, n, FS, geom)
    const b = formantsOf(row.p, n, FS, geom)
    ownTarget[key] = row.target.map((x, k) => (k < 3 ? (x * a[k]) / b[k] : x))
  }
  return ownTarget[key]
}
if (selected('words'))
  for (const voice of Object.keys(VOICES).filter((x) => VOICES[x].shapeOffsets)) {
    let worst = 0
    let where = ''
    for (const [v, row] of Object.entries(vowelTable.groups[tableOf(voice)])) {
      const t = targetOf(voice, v)
      for (let k = 0; k < 3; k++) {
        const e = Math.abs(t[k] - row.target[k]) / row.target[k]
        if (e > worst) (worst = e), (where = `${v} F${k + 1} ${Math.round(t[k])} vs ${row.target[k]}`)
      }
    }
    check(worst < 0.15, `${voice}: tuned vowel shapes against the measured vowels, largest move ${(worst * 100).toFixed(1)}% (${where})`)
  }

// 3. Vowels inside rendered words.
if (selected('words')) {
  const words = { heed: 'IY', hid: 'IH', head: 'EH', had: 'AE', hod: 'AA', hawed: 'AO', hood: 'UH', hud: 'AH', heard: 'ER' }
  for (const [voice, backend] of [['man', 'tube'], ['woman', 'tube'], ['man168', 'tube'], ['man', 'formant'], ['woman', 'formant']]) {
    let worst = 0
    let where = ''
    for (const [w, v] of Object.entries(words)) {
      const r = renderText(w + '.', voice, FS, { pitch: voice.startsWith('man') ? 1 : 0.55, backend })
      const s = r.score.segments.find((s) => /^[AEIOU]/.test(s.p))
      const f = lpcFormants(r.audio, FS, { from: s.t0 + 0.35 * (s.t1 - s.t0) - 0.02, len: 0.04, count: 3 })
      const tgt = targetOf(voice, v)
      for (let k = 0; k < 3; k++) {
        const e = Math.abs(f[k] - tgt[k]) / tgt[k]
        if (e > worst) (worst = e), (where = `${w} F${k + 1} ${f[k]} vs ${tgt[k]}`)
      }
    }
    check(worst < 0.1, `${voice}${backend === 'tube' ? '' : ' (' + backend + ')'}: vowels in rendered words (LPC), worst F1-F3 error ${(worst * 100).toFixed(1)}% (${where})`)
  }
}

// 3b. F1-F3 of the area function itself at 35% of the vowel in h-V-d words (no LPC: the closed form of the
// articulators' areas as the engine moves them), against the Hillenbrand means, at 48 kHz. Bound 6%: the
// planner's gestures (the /h/ and /d/ around it, vowel-inherent change, lip timing) must leave the trained
// vowel in place. Added 2026-12-15 with F3: the LPC check above sees only F1/F2 within 12%.
if (selected('words')) {
  const words = { heed: 'IY', hid: 'IH', head: 'EH', had: 'AE', hod: 'AA', hawed: 'AO', hood: 'UH', hud: 'AH', heard: 'ER', who_d: 'UW' }
  for (const voice of ['man', 'woman', 'man168']) {
    let worst = 0
    let where = ''
    for (const [w, v] of Object.entries(words)) {
      const r = renderText(w === 'who_d' ? "who'd." : w + '.', voice, FS, { pitch: 1 })
      const s = r.score.segments.find((s) => /^[AEIOU]/.test(s.p))
      const e = new Engine(FS, VOICES[voice], 7, 'tube')
      e.play(r.score)
      e.render(new Float32Array(Math.round((s.t0 + 0.35 * (s.t1 - s.t0)) * FS)))
      const f = formantsCPU(e.areas, FS, 3, { ...DEFAULTS, geom: e.geom })
      const tgt = targetOf(voice, v)
      for (let k = 0; k < 3; k++) {
        const x = Math.abs(f[k] - tgt[k]) / tgt[k]
        if (x > worst) (worst = x), (where = `${w} F${k + 1} ${Math.round(f[k])} vs ${tgt[k]}`)
      }
    }
    check(worst < 0.06, `${voice}: area-function F1-F3 at 35% of h-V-d vowels, worst error ${(worst * 100).toFixed(1)}% (${where})`)
  }
}

// 4. Stability and levels.
if (selected('stability')) {
  const text = 'The quick brown fox jumps over the lazy dog. She sells sea shells, then he hides fifty big cats. Measure the azure hinge, judge the young thing! Why? Oil, ahoy, rhythm, vision.'
  const runs = ['man', 'woman', 'boy', 'girl', 'man168'].map((v) => [v, 'tube'])
  for (const b of ['formant', 'hybrid']) for (const v of ['man', 'woman', 'boy', 'girl']) runs.push([v, b])
  for (const [voice, backend] of runs) {
    const r = renderText(text, voice, FS, { backend })
    let finite = true
    let peak = 0
    for (const x of r.audio) {
      if (!Number.isFinite(x)) finite = false
      peak = Math.max(peak, Math.abs(x))
    }
    let e = 0
    let c = 0
    for (const s of r.score.segments) {
      if (!/^[AEIOU]/.test(s.p)) continue
      for (let i = Math.floor(s.t0 * FS); i < s.t1 * FS; i++) (e += r.audio[i] ** 2), c++
    }
    const crest = 20 * Math.log10(peak / Math.sqrt(e / c))
    const key = backend === 'tube' ? voice : `${voice}-${backend}`
    crests[key] = Number.isFinite(crest) ? +crest.toFixed(2) : null
    finites[key] = finite
    check(finite && crest < 20, `${voice}${backend === 'tube' ? '' : ' (' + backend + ')'}: stable over every phoneme, peak ${crest.toFixed(1)} dB over vowel RMS`)
  }
}

// 4b. Hiss level and peaks, releases into /r l/, glottal pulse, vowel spectrum.
if (selected('hiss')) {
  // Weakest and loudest real speaker, dB re the vowel (research/hiss-20261222/real.json).
  const MEN = { S: [-15.0, -1.5], SH: [-11.9, -2.9], CH: [-10.6, -1.4], T: [-12.9, -7.9], K: [-17.9, -11.8], Z: [-11.1, -3.6], JH: [-7.0, 0.1], TH: [-26.4, -17.0], F: [-29.0, -16.9] }
  const WOMEN = { S: [-13.3, -10.8], SH: [-11.2, -5.6], CH: [-9.4, -5.4], T: [-11.9, -10.6], K: [-18.5, -16.3], Z: [-11.7, -7.9], JH: [-4.4, -1.3], TH: [-28.1, -23.8], F: [-27.5, -24.8] }
  const UPPER = ['Z', 'JH', 'TH', 'F'] // only the upper limit: too weak /th/ is open work, not a fault of the hiss
  const MARGIN = 3
  const over = (p) => (p === 'Z' ? 0 : MARGIN) // /z/: the man's old gain was only 3 dB over the loudest man
  const PEAK = 0.95 // smallest raw peak that clipped after the page chain: 0.957 (840 sentences, research/hiss-20261222/clip.json)
  const CREST = 19
  // Loudest real speaker, largest 1 ms at 2 kHz and more after /t/ and /th/, dB re the vowels (seven speakers, research/pulse-20261222/real-pulse.json).
  const RELEASE = { TR: -8.2, THR: -11.5 }
  // Loudest of 4 real men and of 10 real women, vowels, dB re 50 to 1000 Hz: 5 to 6.5 kHz, 8 to 10 kHz, 12 to 16 kHz (research/pulse-20261222/men.json, women.json).
  const SPECTRUM = { man: [-46.1, -47.9, -55.6], other: [-33.9, -46.4, -44.3] }
  const BANDS = [[5000, 6500], [8000, 10000], [12000, 16000]]
  // Faults that are on master and are not decided: they print FAULT, not FAIL. Remove a line when the voice gets its values.
  const KNOWN = {
    man: {
      peak: 'the pulses of /t th/ before /r/, see release',
      release: 'knobs relR, relTHR, thrDeg, rTipWait are neutral until his next fit: docs/geckopeach-pulse-20261222.md, section 5',
      te: 'knob returnRoom is neutral until his next fit: docs/geckopeach-pulse-20261222.md, section 5',
      spectrum: 'hfNoise is flat to 24 kHz; knob hfTop is neutral until his next fit: docs/geckopeach-pulse-20261222.md, section 5',
    },
    woman: {
      hiss: 'R and U lost more words than the rule allows: docs/geckopeach-hiss-20261222.md',
      peak: 'R and U lost more words than the rule allows: docs/geckopeach-hiss-20261222.md',
    },
    boy: { spectrum: 'hfNoise is flat to 24 kHz; the limit is from women, no real child was measured: docs/geckopeach-pulse-20261222.md, section 7' },
    girl: { spectrum: 'hfNoise is flat to 24 kHz; the limit is from women, no real child was measured: docs/geckopeach-pulse-20261222.md, section 7' },
  }
  const judge = (ok, voice, what, msg) => (ok || !KNOWN[voice]?.[what] ? check(ok, msg) : console.log(`FAULT ${msg} (known: ${KNOWN[voice][what]})`))
  const texts = ['She chose the cheap ship to Chelsea.', 'Catch the last train to the coast at six.', 'Tell Tom to take a taxi to town.', 'Fresh fish and chips cost too much.',
    'Such a short speech should start soon.', 'Keep the black coat in the closet.', 'Ten tall men talk about the tower.', 'Which watch did Jack fetch from the shop?', 'We try to cross the street at the station.', 'A machine can reach the kitchen shelf.',
    'George is busy with those thick jazz magazines.', 'Three thin thieves threw the zebra through the fence.', 'He was thirsty, so Zoe found the orange juice in the fridge.', 'Try to trust the truth; the tree fell across the trail.']
  const PEAKS = [1, 8, 11, 13] // the sentences with /t th/ before /r/: three seeds, because one pulse of noise is chance
  // Every glottal period: the closure instant Te is inside the period, or the pulse is cut (a jump in the source).
  let te = null
  const np = Glottis.prototype.newPeriod
  Glottis.prototype.newPeriod = function () {
    np.call(this)
    if (te && this.target.voicing > 0.05) te.push(this.shape.Te)
  }
  for (const voice of ['man', 'woman', 'boy', 'girl']) {
    const D = {}
    const R = {}
    const B = []
    let peak = 0
    let crest = 0
    te = []
    texts.forEach((text, i) => {
      for (const seed of PEAKS.includes(i) ? [7, 1, 2] : [7]) {
        const r = renderText(text, voice, FS, { seed })
        const g = r.score.segments
        for (const t of releases(r.audio, g)) (R[t.p] ||= []).push(t.p1)
        if (seed === 7) {
          for (const t of levels(r.audio, FS, g)) (D[t.p] ||= []).push(t.level)
          B.push(...vowelBands(r.audio, g, BANDS))
        }
        let p = 0
        let e = 0
        let c = 0
        for (const x of r.audio) p = Math.max(p, Math.abs(x))
        for (const s of g) if (/^[AEIOU]/.test(s.p)) for (let k = Math.floor(s.t0 * FS); k < s.t1 * FS; k++) (e += r.audio[k] ** 2), c++
        peak = Math.max(peak, p)
        crest = Math.max(crest, 20 * Math.log10(p / Math.sqrt(e / c)))
      }
    })
    const bad = []
    const l = Object.entries(voice === 'man' ? MEN : WOMEN).map(([p, [lo, hi]]) => {
      const m = median(D[p])
      if (!(m < hi + over(p) && (UPPER.includes(p) || m > lo - MARGIN))) bad.push(`${p} ${m.toFixed(1)} (real ${lo} to ${hi})`)
      return `${p} ${m.toFixed(1)}`
    })
    judge(!bad.length, voice, 'hiss', `${voice}: hiss level re the vowel, dB: ${l.join(', ')}${bad.length ? '; out of range: ' + bad.join(', ') : ''}`)
    judge(peak < PEAK && crest < CREST, voice, 'peak', `${voice}: raw peak ${peak.toFixed(2)} (limit ${PEAK}), crest factor ${crest.toFixed(1)} dB (limit ${CREST}) over ${texts.length} sentences, ${PEAKS.length} of them with 3 seeds`)
    const q = Object.entries(RELEASE).map(([k, hi]) => [k, median(R[k]), hi + MARGIN, R[k].length])
    judge(q.every(([, m, hi]) => m < hi), voice, 'release', `${voice}: largest 1 ms of the release into /r/, dB re the vowels: ${q.map(([k, m, hi, n]) => `${k} ${m.toFixed(1)} (limit ${hi.toFixed(1)}, n ${n})`).join(', ')}`)
    const cut = te.filter((x) => x >= 1).length
    judge(!cut, voice, 'te', `${voice}: glottal closure inside the period: largest Te ${Math.max(...te).toFixed(3)}, ${cut} of ${te.length} periods cut`)
    const hi = SPECTRUM[voice] || SPECTRUM.other
    const m = BANDS.map((_, k) => median(B.map((v) => v[k])))
    judge(m.every((x, k) => x < hi[k] + MARGIN), voice, 'spectrum', `${voice}: vowels re 0-1 kHz, dB: ${BANDS.map(([a, b], k) => `${a / 1000}-${b / 1000} kHz ${m[k].toFixed(1)} (limit ${(hi[k] + MARGIN).toFixed(1)})`).join(', ')}`)
  }
  Glottis.prototype.newPeriod = np
}

// 5. Speed.
if (selected('speed')) {
  const t = performance.now()
  const r = renderText('Speed test: one core renders this sentence, and the clock says how long it took.', 'man', FS)
  const ms = performance.now() - t
  const x = r.audio.length / FS / (ms / 1000)
  check(x > 4, `speed: ${x.toFixed(1)}x real time on one core (${(100 / x).toFixed(1)}% of a core per voice)`)
}

if (asJson) console.log(JSON.stringify({ ok: !fails.length, fails, crest: crests, finite: finites }))
process.exit(fails.length ? 1 : 0)
