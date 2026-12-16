// Prosody transfer from a neural teacher (Kokoro-82M) to Geckopeach: the Node side.
//   node geckopeach/tools/prosody-transfer.mjs phones <texts.json>                   # our segments, for kokoro-prosody.py
//   node geckopeach/tools/prosody-transfer.mjs render <prosody.json> <outdir> <cond> [voice]
// cond: A (rules), D (teacher durations and pauses), V (D for vowels only), N (D scaled to the rule's sentence length), F (teacher F0
// contour), H (F at half its excursions), E (teacher effort), or a combination (DF, DFE, NH, VF); D, V and N also take the
// teacher's phrase breaks. prosody.json is written by tools/kokoro-prosody.py: [{id, text, voice, dur, pause, f0, effort}].
// The engine reads the teacher through plan()'s opts.prosody (src/planner.js); with no prosody the plan is the
// rules, byte for byte. WAVs: 48 kHz, peak 0.7 (as render-batch.mjs). Method and results: the geckopeach skill,
// "Prosody from a teacher"; docs/geckopeach-text-to-control-20261215.md, section 9.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { textToPhrases } from '../src/g2p.js'
import { renderText, vowelTable } from './render.mjs'
import { writeWav } from './analysis.mjs'
import { VOICE_KNOBS, VOICES, vowelsFor } from '../src/voices.js'
import { plan } from '../src/planner.js'

export function prosodyFor(item, cond) {
  const p = {}
  if (cond.includes('D')) Object.assign(p, { dur: item.dur, pause: item.pause, breaks: item.breaks })
  if (cond.includes('N')) {
    // N: the teacher's durations and pauses scaled so the sentence lasts as long as the rule plan (relative timing
    // only, the rule tempo).
    const v = VOICES[item.voice]
    const segs = plan(textToPhrases(item.text), v, vowelsFor(vowelTable, v)).segments
    const rule = segs[segs.length - 1].t1 - segs[0].t0
    const teach = item.dur.reduce((a, b) => a + b, 0) + item.pause.reduce((a, b) => a + (b || 0), 0)
    const k = rule / teach
    Object.assign(p, { dur: item.dur.map((d) => d * k), pause: item.pause.map((x) => (x == null ? x : x * k)), breaks: item.breaks })
  }
  if (cond.includes('V')) {
    // V: the teacher's vowel durations and pauses only; consonants keep the rule durations (Kokoro's consonant
    // durations are coarse: a quarter are one 25 ms frame, correlation with the rule 0.1).
    const VW = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW', 'AX'])
    Object.assign(p, { dur: item.dur.map((d, k) => (VW.has(item.phones[k]) ? d : null)), pause: item.pause, breaks: item.breaks })
  }
  if (cond.includes('F')) p.f0 = item.f0
  if (cond.includes('H')) p.f0 = { ...item.f0, range: 0.5 } // H: the teacher contour at half its excursions (semitones)
  if (cond.includes('E')) p.effort = item.effort
  return Object.keys(p).length ? p : undefined
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, a1, a2, a3, a4] = process.argv.slice(2)
  if (cmd === 'phones') {
    // renderText (imported above) loads the lexicon.
    const texts = JSON.parse(readFileSync(a1, 'utf8'))
    const out = texts.map((t) =>
      textToPhrases(t).map((ph) => ({ end: ph.end, words: ph.words.map((w) => ({ text: w.text, func: w.func, phones: w.phones.map((p) => [p.p, p.stress]) })) })),
    )
    // The rule's syllable efforts (dB), for scaling the teacher's.
    const prom = { func: VOICE_KNOBS.promFunc, s2: VOICE_KNOBS.promSecondary, s0: VOICE_KNOBS.promUnstressed }
    console.log(JSON.stringify({ phrases: out, prom }))
  } else if (cmd === 'render') {
    const items = JSON.parse(readFileSync(a1, 'utf8')).filter((it) => !a4 || it.voice === a4)
    mkdirSync(a2, { recursive: true })
    const meta = []
    for (const it of items) {
      const r = renderText(it.text, it.voice, 48000, { prosody: prosodyFor(it, a3) })
      let pk = 1e-9
      for (const x of r.audio) pk = Math.max(pk, Math.abs(x))
      const a = new Float32Array(r.audio.length)
      for (let i = 0; i < a.length; i++) a[i] = (r.audio[i] * 0.7) / pk
      const f = `${it.id}-${it.voice}.wav`
      writeWav(join(a2, f), a, 48000)
      meta.push({ id: it.id, voice: it.voice, text: it.text, wav: f, seconds: +(a.length / 48000).toFixed(3) })
    }
    writeFileSync(join(a2, 'manifest.json'), JSON.stringify(meta))
    console.log(`${meta.length} files in ${a2}`)
  } else console.error('usage: phones <texts.json> | render <prosody.json> <outdir> <A|D|F|E|DF|DFE> [voice]')
}
