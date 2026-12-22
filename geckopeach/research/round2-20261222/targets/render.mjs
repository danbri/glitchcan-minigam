// Engine renders for the movement targets:  node render.mjs <repo> <items.json> <outdir> [--voice man] [--rate 1] [--truth] [--values file.json] [--seed 1]
//   items: [{id, text}]. Writes <outdir>/<id>.wav (48 kHz, peak 0.7), planned.json (the planner's phone times) and items.json.
//   --truth: also truth.json: for each control step (thinned to 4 ms) [t, F1, F2, F3, velum area] of the oral tract in closed form
//   (transfer.js, lateral branch included). Do not use steps with an open velum: the closed form has no nose.
//   --values: { "TABLE.key": number } added to the voice's `values` (voice-values.js); keys "plan.TABLE.key" go into the voice's plan. For quick tests of the measuring script.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const av = process.argv.slice(2), opt = {}, pos = []
for (let i = 0; i < av.length; i++) if (av[i] === '--truth') opt.truth = true; else if (av[i].startsWith('--')) opt[av[i].slice(2)] = av[++i]; else pos.push(av[i])
const [repo, items, out] = pos
const G = (p) => import(pathToFileURL(resolve(repo, 'geckopeach', p)).href)
const { textToPhrases } = await G('src/g2p.js'), { plan } = await G('src/planner.js'), { Engine } = await G('src/engine.js')
const { VOICES, vowelsFor } = await G('src/voices.js'), { vowelTable } = await G('tools/render.mjs'), { writeWav } = await G('tools/analysis.mjs')
const { formantsCPU, responseAt, DEFAULTS } = await G('src/transfer.js'), { IDX } = await G('src/articulators.js')
const voice = { ...VOICES[opt.voice || 'man'] }, FS = 48000
if (opt.values) {
  const v = JSON.parse(readFileSync(opt.values, 'utf8')); voice.values = { ...voice.values }; voice.plan = structuredClone(voice.plan)
  for (const [k, x] of Object.entries(v)) if (k.startsWith('plan.')) { const [, t, q] = k.split('.'); (voice.plan[t] ||= {})[q] = x } else voice.values[k] = x
}
mkdirSync(out, { recursive: true })
const pl = {}, tr = {}, it = JSON.parse(readFileSync(items, 'utf8'))
for (const r of it) {
  const score = plan(textToPhrases(r.text), voice, vowelsFor(vowelTable, voice), { rate: +(opt.rate || 1) }), e = new Engine(FS, voice, +(opt.seed || 1)), T = []
  if (opt.truth) {
    const c = e.control.bind(e); let last = -1
    e.control = () => {
      const t = e.time; c(); if (t - last < 0.00399) return
      last = t; const v = Math.max(0, e.art.x[IDX.velum]), lat = e.src.lateral > 1e-4 ? e.src.lateral : 0
      const o = { ...DEFAULTS, geom: e.geom, lat }, f = formantsCPU(e.areas, FS, 5, o, { fMin: 150, fMax: 5000, df: 15 }), L = f.map((q) => 20 * Math.log10(responseAt(e.areas, q, FS, o) + 1e-9))
      // the side pocket of /l/ makes a small peak beside its zero (about 2.3 kHz, 10 to 20 dB under both neighbours): not a formant that can be heard or tracked
      for (let k = 1; k < 4; k++) if (L[k] < L[k - 1] - 8 && L[k] < L[k + 1] - 8) { f.splice(k, 1); break }
      T.push([+(t + e.core.blockLen / FS).toFixed(4), ...f.slice(0, 3).map((q) => Math.round(q)), +(v * v * 1.2).toFixed(3)])
    }
  }
  e.play(score); const y = new Float32Array(Math.ceil((score.duration + 0.1) * FS)); e.render(y)
  let pk = 1e-9; for (const x of y) pk = Math.max(pk, Math.abs(x)); for (let i = 0; i < y.length; i++) y[i] *= 0.7 / pk
  writeWav(`${out}/${r.id}.wav`, y, FS); pl[r.id] = score.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) })); if (opt.truth) tr[r.id] = T
}
writeFileSync(`${out}/planned.json`, JSON.stringify(pl)); writeFileSync(`${out}/items.json`, JSON.stringify(it)); if (opt.truth) writeFileSync(`${out}/truth.json`, JSON.stringify(tr))
console.log(it.length, 'sentences in', out)
