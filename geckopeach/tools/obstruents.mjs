// Engine side of the obstruent measurement (tools/obstruents.py): render the sentences of a ceiling-ref.py
// directory with the rule planner and write the planner's own segment times, in the same ref.json format.
//   node geckopeach/tools/obstruents.mjs <refdir> <outdir> [man|woman] [knobs.json]
//   node geckopeach/tools/obstruents.mjs words:cat,hat,fat <outdir> [man|woman|espeak] [knobs.json]
// words: renders each word alone (a phrase-initial onset after silence); ref.json carries the dictionary phones
// for `obstruents.py onset`. With voice espeak it runs espeak-ng (en-us) instead.
// knobs.json: {"CONS_KNOBS.name": value, "CONS.S.gain": value, "VOICES.woman.fricScale": value, ...} applied first.
// Then: python3 -I geckopeach/tools/obstruents.py <refdir> <outdir> ...  Method and numbers: the geckopeach
// skill, "Obstruents by measurement".
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadLexicon, textToPhrases } from '../src/g2p.js'
import { plan } from '../src/planner.js'
import { renderScore } from '../src/engine.js'
import { VOICES, vowelsFor } from '../src/voices.js'
import * as phon from '../src/phonemes.js'
import * as core from '../src/tract-core.js'
import * as voices from '../src/voices.js'
import { writeWav } from './analysis.mjs'
import { execFileSync } from 'node:child_process'
import { wordPhones } from '../src/g2p.js'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
loadLexicon(readFileSync(here('../data/cmudict.txt'), 'utf8'))
const vowelTable = JSON.parse(readFileSync(here('../data/vowels.json'), 'utf8'))
const [refDir, outDir, voiceName = 'man', knobFile] = process.argv.slice(2)
const tables = {}
for (const mod of [phon, core, voices, await import('../src/planner.js')]) for (const [k, v] of Object.entries(mod)) if (/_KNOBS$/.test(k)) tables[k] = v
if (knobFile) {
  for (const [name, val] of Object.entries(JSON.parse(readFileSync(knobFile, 'utf8')))) {
    const [t, key, sub] = name.split('.')
    if (t === 'CONS') phon.CONS[key][sub] = val // per-phoneme values, e.g. "CONS.S.gain"
    else if (t === 'VOICES') VOICES[key][sub] = val // e.g. "VOICES.woman.fricScale"
    else {
      if (!tables[t] || !(key in tables[t])) throw new Error('unknown knob ' + name)
      tables[t][key] = val
    }
  }
}
const VOICE = VOICES[voiceName]
const TABLE = VOICE && vowelsFor(vowelTable, VOICE)
const FS = 48000
const words = refDir.startsWith('words:') ? refDir.slice(6).split(',') : null
const refs = words ? words.map((w) => ({ id: w, text: w + '.' })) : JSON.parse(readFileSync(join(refDir, 'ref.json'), 'utf8'))
mkdirSync(outDir, { recursive: true })
const out = []
for (const ref of refs) {
  if (voiceName === 'espeak') {
    execFileSync('espeak-ng', ['-v', 'en-us', '-w', join(outDir, ref.id + '.wav'), ref.id])
    out.push({ id: ref.id, text: ref.text, wav: ref.id + '.wav', phones: wordPhones(ref.id).phones.map((q) => ({ p: q.p })) })
    continue
  }
  const sc = plan(textToPhrases(ref.text), VOICE, TABLE)
  const sig = renderScore(sc, VOICE, FS)
  let peak = 0
  for (const v of sig) peak = Math.max(peak, Math.abs(v))
  for (let i = 0; i < sig.length; i++) sig[i] *= 0.7 / (peak || 1)
  writeWav(join(outDir, ref.id + '.wav'), sig, FS)
  out.push({ id: ref.id, text: ref.text, wav: ref.id + '.wav', phones: sc.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4), word: s.word })) })
}
writeFileSync(join(outDir, 'ref.json'), JSON.stringify(out))
console.log(`${out.length} renders (${voiceName}) in ${outDir}`)
