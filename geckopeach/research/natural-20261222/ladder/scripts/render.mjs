// Engine renders for the ladder:  node render.mjs <dir> [ids]      (<dir>/lref.json from mkref.py)
// Files per sentence, 48 kHz, one gain for all of a condition: B (our planner and tract at the recorded phone times and f0), T (live voice from
// the text, own timing and pitch), G (only our glottal source: LF pulses, jitter, shimmer, breath noise of the live man, with the recorded f0 and
// voicing; no tract). <dir>/segs.json: the rule phone times of T; <dir>/T-f0.json: its f0 every 5 ms. Nothing in src/ is changed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { planA, planB } from '../../../../tools/ceiling.mjs'
import { Engine } from '../../../../src/engine.js'
import { VOICES } from '../../../../src/voices.js'
import { writeWav } from '../../../../tools/analysis.mjs'
const [dir, ids] = process.argv.slice(2)
const FS = 48000
const V = VOICES.man
const refs = JSON.parse(readFileSync(dir + '/lref.json', 'utf8')).filter((r) => !ids || ids.split(',').includes(r.id))
// f0 track without islands under 30 ms and without jumps of more than 6 semitones from the median of the sentence neighbourhood.
export function cleanF0(f) {
  const g = f.map((x) => x.slice())
  const v = g.filter((x) => x[1] > 0).map((x) => x[1]).sort((a, b) => a - b)
  const med = v[v.length >> 1]
  for (const x of g) if (x[1] && Math.abs(12 * Math.log2(x[1] / med)) > 9) x[1] = 0
  for (let i = 0; i < g.length; ) {
    let j = i
    while (j < g.length && g[j][1] > 0) j++
    if (j > i && j - i < 6) for (let k = i; k < j; k++) g[k][1] = 0
    i = Math.max(j, i + 1)
  }
  return g
}
const interp = (f) => {
  const v = f.filter((x) => x[1] > 0)
  return (t) => {
    let j = v.findIndex((x) => x[0] >= t)
    if (j === 0) return v[0][1]
    if (j < 0) return v[v.length - 1][1]
    const [a, x] = v[j - 1], [b, y] = v[j]
    return x + ((t - a) / (b - a)) * (y - x)
  }
}
function run(score, hook) {
  const e = new Engine(FS, V, 7)
  e.play(score)
  const out = new Float32Array(Math.ceil((score.duration + 0.1) * FS)), src = new Float32Array(out.length), f0 = []
  const g = e.core.glottis, step = g.step.bind(g)
  let n = 0
  g.step = () => { if (hook) hook(g.target, n / FS); const v = step(); if (n < src.length) src[n++] = v; return v }
  for (let i = 0; i < out.length; i += 240) { e.render(out, i, Math.min(240, out.length - i)); f0.push([+(i / FS).toFixed(4), +(g.target.voicing > 0.02 ? g.target.f0 : 0).toFixed(2)]) }
  return { out, src, f0 }
}
const put = (c, id, a) => { mkdirSync(`${dir}/${c}`, { recursive: true }); let pk = 1e-9; for (const x of a) pk = Math.max(pk, Math.abs(x)); writeWav(`${dir}/${c}/${id}.wav`, Float32Array.from(a, (x) => (x * 0.7) / pk), FS) }
const segs = {}, tf0 = {}, bad = []
for (const r of refs) {
  try {
    const ref = { ...r, f0: cleanF0(r.f0) }
    const A = planA({ text: r.phrased })
    if (A.segments.map((s) => s.p).join(' ') !== r.phones.map((s) => s.p).join(' ')) throw new Error('phones ' + A.segments.map((s) => s.p).join(' '))
    const B = planB(ref)
    put('B', r.id, run(B).out)
    const T = run(A)
    put('T', r.id, T.out); tf0[r.id] = T.f0
    segs[r.id] = A.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) }))
    const at = interp(ref.f0), vo = ref.f0
    // voiced: where the pitch tracker says so, and inside vowels, nasals, /l r w y/ (creaky ends have no pitch value but are voiced)
    const SON = /^(AA|AE|AH|AX|AO|AW|AY|EH|ER|EY|IH|IY|OW|OY|UH|UW|M|N|NG|L|R|W|Y)$/
    const isV = (t) => { const i = Math.round((t - vo[0][0]) / 0.005); return (i >= 0 && i < vo.length && vo[i][1] > 0) || r.phones.some((p) => SON.test(p.p) && t >= p.t0 + 0.01 && t < p.t1 - 0.01) }
    put('G', r.id, run(B, (g, t) => { g.f0 = at(t); g.voicing = isV(t) ? Math.max(0.5, g.voicing) : 0; g.turb = 0 }).src)
  } catch (e) { bad.push([r.id, e.message.slice(0, 200)]) }
}
writeFileSync(dir + '/segs.json', JSON.stringify(segs)); writeFileSync(dir + '/T-f0.json', JSON.stringify(tf0))
console.log(Object.keys(segs).length, 'rendered', JSON.stringify(bad))
