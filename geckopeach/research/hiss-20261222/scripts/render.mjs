// Renders sentences with a voice and some changed values, for the level table and the judges.
//   node render.mjs <repo> <voice> <items.json> <out dir> [settings.json name] [--seed 7] [--raw]
// items: [{id, text}]. settings: {name: {'CONS_KNOBS.sGain': x, 'CONS.SH.gain': y, ...}}: set in the voice's `plan` where it holds the knob, else in
// its `values` (the places where bake puts them). Writes 16 kHz WAV (peak 0.7), ref.json (the planner's phone times, tools/obstruents.py) and
// raw.json: for each sentence the raw 48 kHz peak, where it is, and the crest factor (peak over the RMS of the vowels, as tools/check.mjs).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const argv = process.argv.slice(2)
const opt = (n, d) => (argv.includes(n) ? argv.splice(argv.indexOf(n), 2)[1] : d)
const seed = +opt('--seed', 7)
const raw48 = argv.includes('--raw') && argv.splice(argv.indexOf('--raw'), 1)
const [repo, voice, items, out, sfile, sname] = argv
const g = (p) => import(pathToFileURL(repo + '/geckopeach/' + p).href)
const { renderText } = await g('tools/render.mjs')
const { writeWav } = await g('tools/analysis.mjs')
const { VOICES } = await g('src/voices.js')
if (sfile) {
  const V = VOICES[voice]
  V.values = { ...V.values }
  for (const [k, x] of Object.entries(JSON.parse(readFileSync(sfile, 'utf8'))[sname])) {
    const [t, f] = k.split('.')
    if (t === 'VOICE') V[f] = x
    else if (V.plan?.[t] && f in V.plan[t]) V.plan[t][f] = x
    else V.values[k] = x
  }
}
// 48 -> 16 kHz: windowed sinc, 7.6 kHz corner
const N = 96
const h = Float64Array.from({ length: 2 * N + 1 }, (_, i) => {
  const n = i - N
  const c = 7600 / 48000
  return (n ? Math.sin(2 * Math.PI * c * n) / (Math.PI * n) : 2 * c) * (0.42 + 0.5 * Math.cos((Math.PI * n) / N) + 0.08 * Math.cos((2 * Math.PI * n) / N))
})
mkdirSync(out, { recursive: true })
const ref = []
const rows = []
for (const it of JSON.parse(readFileSync(items, 'utf8'))) {
  const { audio: a, score } = renderText(it.text, voice, 48000, { seed })
  let pk = 1e-9
  let at = 0
  let e = 0
  let c = 0
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i]) > pk) (pk = Math.abs(a[i])), (at = i / 48000)
  for (const s of score.segments) if (/^[AEIOU]/.test(s.p)) for (let i = Math.floor(s.t0 * 48000); i < s.t1 * 48000; i++) (e += a[i] ** 2), c++
  const i = score.segments.findIndex((s) => at >= s.t0 && at < s.t1)
  rows.push({ id: it.id, peak: +pk.toFixed(4), vrms: +Math.sqrt(e / c).toFixed(5), crest: +(20 * Math.log10(pk / Math.sqrt(e / c))).toFixed(2), at: +at.toFixed(3), ph: [i - 1, i, i + 1].map((k) => score.segments[k]?.p || '-').join(' ') })
  let y
  if (raw48) y = a
  else {
    y = new Float32Array(Math.floor(a.length / 3))
    for (let j = 0; j < y.length; j++) {
      let s = 0
      for (let k = Math.max(0, 3 * j - N); k <= Math.min(a.length - 1, 3 * j + N); k++) s += a[k] * h[k - 3 * j + N]
      y[j] = s
    }
  }
  if (!raw48) for (let j = 0; j < y.length; j++) y[j] *= 0.7 / pk
  writeWav(`${out}/${it.id}.wav`, y, raw48 ? 48000 : 16000)
  ref.push({ id: it.id, text: it.text, wav: it.id + '.wav', phones: score.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4), word: s.word })) })
}
writeFileSync(out + '/ref.json', JSON.stringify(ref))
writeFileSync(out + '/raw.json', JSON.stringify(rows))
