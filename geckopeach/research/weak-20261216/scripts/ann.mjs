// node ann.mjs <repo> <dir> <voice> <weak 0|1>  -> <dir>/ann-<voice>.json
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const [repo, dir, VNAME, wk] = process.argv.slice(2)
const G = join(repo, 'geckopeach')
const g2p = await import(join(G, 'src/g2p.js'))
const { plan } = await import(join(G, 'src/planner.js'))
const { VOICES, vowelsFor } = await import(join(G, 'src/voices.js'))
g2p.loadLexicon(readFileSync(join(G, 'data/cmudict.txt'), 'utf8'))
const vt = JSON.parse(readFileSync(join(G, 'data/vowels.json'), 'utf8'))
const VOICE = VOICES[VNAME], TABLE = vowelsFor(vt, VOICE)
const M = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
const out = M.sentences.map((text, i) => {
  const phr = g2p.textToPhrases(text, { weakForms: wk === '1' })
  const flat = []
  phr.forEach((ph, pi) => ph.words.forEach((w, wi) => w.phones.forEach((p) => flat.push({ p: p.p, stress: p.stress ?? null, word: w.text.toLowerCase(), func: w.func, weak: !!w.weak, wi, phrase: pi }))))
  const sc = plan(phr, VOICE, TABLE)
  return { i, wav: `${VNAME}-${String(i).padStart(2, '0')}.wav`, phones: sc.segments.map((s, k) => ({ ...flat[k], t0: s.t0, t1: s.t1 })) }
})
writeFileSync(join(dir, `ann-${VNAME}.json`), JSON.stringify(out))
