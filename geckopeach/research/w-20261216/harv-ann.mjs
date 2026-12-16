// Planner phone times for a tools/errors/render.py dir (50 Harvard sentences), so wl.py can measure its renders.
//   node harv-ann.mjs <repo> <dir> <voice> [knobs.json]     -> <dir>/ann.json (wav <voice>-NN.wav)
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const [repo, dir, VNAME, knobFile] = process.argv.slice(2)
const G = join(repo, 'geckopeach')
const g2p = await import(join(G, 'src/g2p.js'))
const { plan } = await import(join(G, 'src/planner.js'))
const { VOICES, vowelsFor } = await import(join(G, 'src/voices.js'))
const mods = [await import(join(G, 'src/phonemes.js')), await import(join(G, 'src/tract-core.js')), await import(join(G, 'src/voices.js')), await import(join(G, 'src/planner.js')), await import(join(G, 'src/articulators.js'))]
g2p.loadLexicon(readFileSync(join(G, 'data/cmudict.txt'), 'utf8'))
const vt = JSON.parse(readFileSync(join(G, 'data/vowels.json'), 'utf8'))
if (knobFile) {
  const tables = {}
  for (const m of mods) for (const [k, v] of Object.entries(m)) if (/_KNOBS$/.test(k)) tables[k] = v
  for (const [name, val] of Object.entries(JSON.parse(readFileSync(knobFile, 'utf8')))) { const [t, key] = name.split('.'); tables[t][key] = val }
}
const VOICE = VOICES[VNAME], TABLE = vowelsFor(vt, VOICE)
const M = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
const out = M.sentences.map((text, i) => {
  const phr = g2p.textToPhrases(text)
  const flat = []
  phr.forEach((ph, pi) => ph.words.forEach((w, wi) => w.phones.forEach((p) => flat.push({ p: p.p, stress: p.stress ?? null, word: w.text, wi, phrase: pi }))))
  flat.forEach((s, k) => { s.prevP = flat[k - 1]?.p || null; s.nextP = flat[k + 1]?.p || null })
  const sc = plan(phr, VOICE, TABLE)
  return { id: `h${String(i).padStart(2, '0')}`, text, wav: `${VNAME}-${String(i).padStart(2, '0')}.wav`, phones: sc.segments.map((s, k) => ({ ...flat[k], t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) })) }
})
writeFileSync(join(dir, 'ann.json'), JSON.stringify(out))
console.log(out.length, 'annotated', dir)
