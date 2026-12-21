// Planner phone times AND the planned f0 contour for CMU ARCTIC texts (copy of duration-20261216 dur-plan.mjs + f0).
//   VOICE=man|woman node aplan.mjs <repo> <refdir> <out.json> [knobs.json] [--wav <dir>]
// <refdir> holds ann.json (duration-20261216). Out: ann.json format with engine t0/t1 per phone, plus f0: [[t, Hz]]
// (the planner's 10 ms pitch targets, moved back by VOICE_KNOBS.f0Smooth, i.e. on the contour's own time line).
// knobs.json: {"TABLE.key": v}. --wav: also render at 48 kHz (for align.py and Praat). Record: docs/geckopeach-accent-20261221.md.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
const args = process.argv.slice(2)
const wi = args.indexOf('--wav')
const wavDir = wi >= 0 ? args.splice(wi, 2)[1] : null
const [repo, refDir, outFile, knobFile] = args
const G = join(repo, 'geckopeach')
const g2p = await import(join(G, 'src/g2p.js'))
const { plan } = await import(join(G, 'src/planner.js'))
const { VOICES, vowelsFor, VOICE_KNOBS } = await import(join(G, 'src/voices.js'))
const mods = [await import(join(G, 'src/phonemes.js')), await import(join(G, 'src/tract-core.js')), await import(join(G, 'src/voices.js')), await import(join(G, 'src/planner.js')), await import(join(G, 'src/articulators.js'))]
g2p.loadLexicon(readFileSync(join(G, 'data/cmudict.txt'), 'utf8'))
if (knobFile) {
  const tables = {}
  for (const m of mods) for (const [k, v] of Object.entries(m)) if (/_KNOBS$/.test(k)) tables[k] = v
  for (const [name, val] of Object.entries(JSON.parse(readFileSync(knobFile, 'utf8')))) {
    const [t, key] = name.split('.')
    if (!tables[t] || !(key in tables[t])) throw new Error('unknown knob ' + name)
    tables[t][key] = val
  }
}
const VOICE = VOICES[process.env.VOICE || 'man']
const TABLE = vowelsFor(JSON.parse(readFileSync(join(G, 'data/vowels.json'), 'utf8')), VOICE)
let renderScore, writeWav
if (wavDir) {
  mkdirSync(wavDir, { recursive: true })
  renderScore = (await import(join(G, 'src/engine.js'))).renderScore
  writeWav = (await import(join(G, 'tools/analysis.mjs'))).writeWav
}
const lag = (VOICE.plan && VOICE.plan.VOICE_KNOBS && VOICE.plan.VOICE_KNOBS.f0Smooth) || VOICE_KNOBS.f0Smooth
const ann = JSON.parse(readFileSync(join(refDir, 'ann.json'), 'utf8'))
const out = []
for (const r of ann) {
  const sc = plan(g2p.textToPhrases(r.text), VOICE, TABLE)
  if (sc.segments.length !== r.phones.length) { console.error('seg mismatch', r.id); continue }
  const f0 = sc.events.filter((e) => e.f0 !== undefined && !e.a && !e.s && e.t > 0).map((e) => [+(e.t + lag).toFixed(4), +e.f0.toFixed(2)])
  out.push({ id: r.id, text: r.text, wav: r.id + '.wav', f0, phones: sc.segments.map((s, i) => ({ ...r.phones[i], t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) })) })
  if (wavDir) {
    const sig = renderScore(sc, VOICE, 48000)
    let peak = 0
    for (const v of sig) peak = Math.max(peak, Math.abs(v))
    for (let i = 0; i < sig.length; i++) sig[i] *= 0.7 / (peak || 1)
    writeWav(join(wavDir, r.id + '.wav'), sig, 48000)
  }
}
writeFileSync(outFile, JSON.stringify(out))
console.log(out.length, 'sentences')
