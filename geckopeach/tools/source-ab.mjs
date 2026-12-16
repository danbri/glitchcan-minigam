// Render the 30 held-out Harvard sentences (harness HELDOUT + HELDOUT2) for man and woman with a set of knobs, for
// A/B scoring of voice-source changes with tools/prosody-score.py (UTMOS22 and the four ASR judges).
//   node geckopeach/tools/source-ab.mjs <workdir> <cond> [knobs.json | '{"SOURCE_KNOBS.rdF0": 0.5}'] [voices]
// Knob names as tools/knobs.mjs ('SOURCE_KNOBS.drift', 'VOICE_KNOBS.breathiness'), plus per-voice fields as
// 'VOICES.man.creak'. Writes <workdir>/<cond>/{s00-man.wav,...,manifest.json}, 48 kHz, peak 0.7 (as
// prosody-transfer.mjs, so ids and levels match its condition A). Texts: research/source-20261216/texts.json.
// Method and results: the geckopeach skill, "Voice source"; docs/geckopeach-source-20261216.md.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderText } from './render.mjs'
import { writeWav } from './analysis.mjs'
import { VOICES } from '../src/voices.js'
import { applyKnobs } from './knobs.mjs'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const [work, cond, spec, voiceList] = process.argv.slice(2)
const knobs = !spec ? {} : existsSync(spec) ? JSON.parse(readFileSync(spec, 'utf8')) : JSON.parse(spec)
const engineKnobs = {}
for (const [k, v] of Object.entries(knobs)) {
  if (k.startsWith('VOICES.')) {
    const [, voice, field] = k.split('.')
    VOICES[voice][field] = v
  } else engineKnobs[k] = v
}
applyKnobs(engineKnobs)
const texts = JSON.parse(readFileSync(here('../research/source-20261216/texts.json'), 'utf8'))
const dir = join(work, cond)
mkdirSync(dir, { recursive: true })
const meta = []
for (const voice of (voiceList || 'man,woman').split(','))
  texts.forEach((text, i) => {
    const id = `s${String(i).padStart(2, '0')}`
    const r = renderText(text, voice, 48000)
    let pk = 1e-9
    for (const x of r.audio) pk = Math.max(pk, Math.abs(x))
    const a = new Float32Array(r.audio.length)
    for (let k = 0; k < a.length; k++) a[k] = (r.audio[k] * 0.7) / pk
    const f = `${id}-${voice}.wav`
    writeWav(join(dir, f), a, 48000)
    meta.push({ id, voice, text, wav: f, seconds: +(a.length / 48000).toFixed(3) })
  })
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(meta))
writeFileSync(join(dir, 'knobs.json'), JSON.stringify(knobs))
console.log(`${meta.length} files in ${dir}`)
