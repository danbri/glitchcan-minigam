// Render CMU ARCTIC texts with the engine at 48 kHz and write the phone times (planner), or annotate the recordings.
//   node geckopeach/tools/errors/vowel-render.mjs <repo> <refdir> --annotate          (writes <refdir>/ann.json)
//   VOICE=man|woman [VOWELS=vowels.json] node geckopeach/tools/errors/vowel-render.mjs <repo> <refdir> <outdir> [n] [knobs.json]
// <refdir>: tools/ceiling-ref.py output (bdl or slt). Then vowel-formants.py. Method: the geckopeach skill, "Stressed vowels".
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
const [repo, refDir, outDir, nArg, knobFile] = process.argv.slice(2)
const VNAME = process.env.VOICE || 'man'
const G = join(repo, 'geckopeach')
const g2p = await import(join(G, 'src/g2p.js'))
const { plan } = await import(join(G, 'src/planner.js'))
const { renderScore } = await import(join(G, 'src/engine.js'))
const { VOICES, vowelsFor } = await import(join(G, 'src/voices.js'))
const mods = [await import(join(G, 'src/phonemes.js')), await import(join(G, 'src/tract-core.js')), await import(join(G, 'src/voices.js')), await import(join(G, 'src/planner.js')), await import(join(G, 'src/articulators.js'))]
const { writeWav } = await import(join(G, 'tools/analysis.mjs'))
g2p.loadLexicon(readFileSync(join(G, 'data/cmudict.txt'), 'utf8'))
const vt = JSON.parse(readFileSync(process.env.VOWELS || join(G, 'data/vowels.json'), 'utf8'))
if (knobFile) {
  const tables = {}
  for (const m of mods) for (const [k, v] of Object.entries(m)) if (/_KNOBS$/.test(k)) tables[k] = v
  for (const [name, val] of Object.entries(JSON.parse(readFileSync(knobFile, 'utf8')))) {
    const [t, key] = name.split('.')
    if (!tables[t] || !(key in tables[t])) throw new Error('unknown knob ' + name)
    tables[t][key] = val
  }
}
const VOICE = VOICES[VNAME]
const TABLE = vowelsFor(vt, VOICE)
let refs = JSON.parse(readFileSync(join(refDir, 'ref.json'), 'utf8'))
if (nArg) refs = refs.slice(0, +nArg)
const VOW = new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split(' '))
function annotate(text) {
  const phr = g2p.textToPhrases(text)
  const flat = []
  phr.forEach((ph, pi) => ph.words.forEach((w, wi) => w.phones.forEach((p) => flat.push({ p: p.p, stress: p.stress ?? null, func: !!w.func, word: w.text, wi, phrase: pi }))))
  // phrase-final vowel: last vowel of each phrase
  const lastV = {}
  flat.forEach((s, i) => VOW.has(s.p) && (lastV[s.phrase] = i))
  flat.forEach((s, i) => {
    s.final = lastV[s.phrase] === i
    s.prevP = flat[i - 1]?.p || null
    s.nextP = flat[i + 1]?.p || null
    s.nextSameWord = !!flat[i + 1] && flat[i + 1].wi === s.wi && flat[i + 1].phrase === s.phrase
  })
  return flat
}
const out = []
if (outDir === '--annotate') {
  for (const r of refs) {
    const a = annotate(r.phrased)
    if (a.length !== r.phones.length || a.some((x, i) => x.p !== r.phones[i].p && !(x.p === 'AX' && r.phones[i].p === 'AH'))) { console.error('mismatch', r.id); continue }
    out.push({ id: r.id, text: r.phrased, wav: r.wav, phones: r.phones.map((p, i) => ({ ...a[i], t0: p.t0, t1: p.t1 })) })
  }
  writeFileSync(join(refDir, 'ann.json'), JSON.stringify(out))
  console.log(out.length, 'annotated')
} else {
  mkdirSync(outDir, { recursive: true })
  for (const r of refs) {
    const a = annotate(r.phrased)
    const sc = plan(g2p.textToPhrases(r.phrased), VOICE, TABLE)
    if (sc.segments.length !== a.length) { console.error('seg mismatch', r.id); continue }
    const sig = renderScore(sc, VOICE, 48000)
    let peak = 0
    for (const v of sig) peak = Math.max(peak, Math.abs(v))
    for (let i = 0; i < sig.length; i++) sig[i] *= 0.7 / (peak || 1)
    writeWav(join(outDir, r.id + '.wav'), sig, 48000)
    out.push({ id: r.id, text: r.phrased, wav: r.id + '.wav', phones: sc.segments.map((s, i) => ({ ...a[i], t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) })) })
  }
  writeFileSync(join(outDir, 'ann.json'), JSON.stringify(out))
  console.log(out.length, 'renders in', outDir)
}
