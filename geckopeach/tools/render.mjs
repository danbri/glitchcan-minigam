// Render text (or a song) to a WAV with the Geckopeach engine, offline.
//   node geckopeach/tools/render.mjs "Hello world." out.wav [man|woman|boy|girl] [tube|formant|hybrid|rule|rulef|rule-esp|formant-esp|tube-esp]
//   node geckopeach/tools/render.mjs --song out.wav [voice]     # a short test tune
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadLexicon, textToPhrases, wordPhones } from '../src/g2p.js'
import { plan, planSong } from '../src/planner.js'
import { renderScore } from '../src/engine.js'
import { VOICES, vowelsFor } from '../src/voices.js'
import { writeWav } from './analysis.mjs'
import { RULE_VARIANTS, renderVariant } from './rule-variants.mjs'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
export const vowelTable = JSON.parse(readFileSync(here('../data/vowels.json'), 'utf8'))
loadLexicon(readFileSync(here('../data/cmudict.txt'), 'utf8'))

export function renderText(text, voiceName = 'man', fs = 48000, opts = {}) {
  // Synthesis-by-rule diagnostic variants (tools/rule-variants.mjs): rule, rulef, rule-esp, formant-esp, tube-esp.
  if (RULE_VARIANTS.includes(opts.backend)) return renderVariant(text, voiceName, fs, opts.backend, opts)
  const voice = VOICES[voiceName]
  // GECKO_WEAKFORMS=1 or 0 turns the g2p weak forms on or off for every render (A/B); unset: FRONT_KNOBS.weakForms.
  const env = typeof process !== 'undefined' ? process.env.GECKO_WEAKFORMS : undefined
  const weakForms = opts.weakForms ?? (env === undefined || env === '' ? undefined : env === '1')
  const score = plan(textToPhrases(text, { weakForms }), voice, vowelsFor(vowelTable, voice), opts)
  return { score, audio: renderScore(score, voice, fs, { backend: opts.backend || 'tube', seed: opts.seed }) }
}

export const TEST_SONG = [
  { lyric: 'twin', midi: 60, beats: 1 }, { lyric: 'kle', midi: 60, beats: 1 },
  { lyric: 'twin', midi: 67, beats: 1 }, { lyric: 'kle', midi: 67, beats: 1 },
  { lyric: 'lit', midi: 69, beats: 1 }, { lyric: 'tle', midi: 69, beats: 1 },
  { lyric: 'star', midi: 67, beats: 2 },
]

export function renderSong(notes, voiceName = 'woman', fs = 48000, bpm = 100) {
  const voice = VOICES[voiceName]
  const score = planSong(notes, voice, vowelsFor(vowelTable, voice), wordPhones, { bpm })
  return { score, audio: renderScore(score, voice, fs) }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2)
  const fs = 48000
  const t = performance.now()
  const r = a[0] === '--song' ? renderSong(TEST_SONG, a[2] || 'woman', fs) : renderText(a[0], a[2] || 'man', fs, { backend: a[3] || 'tube' })
  const ms = performance.now() - t
  let peak = 0
  for (const x of r.audio) peak = Math.max(peak, Math.abs(x))
  for (let i = 0; i < r.audio.length; i++) r.audio[i] *= 0.9 / Math.max(peak, 1e-6)
  writeWav(a[1], r.audio, fs)
  console.log(`${(r.audio.length / fs).toFixed(2)} s rendered in ${ms.toFixed(0)} ms (x${((r.audio.length / fs) * 1000 / ms).toFixed(1)} real time), peak ${peak.toFixed(3)}`)
  console.log(r.score.segments.map((s) => s.p).join(' '))
}
