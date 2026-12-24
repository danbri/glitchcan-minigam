// Distance of rhythms to Kokoro on held-out texts and to the two human readers (rules: research/natural-20261222/kokoro/README.md, A4). No sound.
//   node measure.mjs <held.jsonl> <out.json> <name>=<timing.json>[;{"spread":[..]}] ...
// length: RMS of ln(length) after one common factor; pitch: RMS in semitones of the four values of each syllable after one common shift; level: dB of the vowels inside a sentence;
// pauses: F1 of the places. spread: the size of the movement against that of the reader (1 = the same; under 1 = flatter): of the pitch inside a sentence, and of ln length after the mean of each phone kind is taken away.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { Prosody, analyse, wordsOf, RIME } from '../../src/prosody.js'
const SON = new Set(['M', 'N', 'NG', 'L', 'R'])
export const words = (q) => wordsOf(q.phrases.map((p) => ({ ...p, words: p.words.map((w) => ({ ...w, phones: w.phones.map(([p, stress]) => ({ p, stress })) })) })))
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1]
// the reader: ln length of each phone, four pitch values of each syllable (NaN = no voice near), level of each vowel
export function reader(q) {
  const w = words(q), br = q.pause.map((v) => +(v > 0)); br[br.length - 1] = 1
  const A = analyse(w, br), tt = [], hh = []
  q.hz.forEach((h, i) => { if (h > 0) { tt.push((i + 0.5) * q.step); hh.push(12 * Math.log2(h / 100)) } })
  const at = (t) => { let i = 1; while (i < tt.length - 1 && tt[i] < t) i++; if (Math.min(Math.abs(t - tt[i - 1]), Math.abs(t - tt[i])) >= 0.03) return NaN; const u = Math.max(0, Math.min(1, (t - tt[i - 1]) / (tt[i] - tt[i - 1]))); return hh[i - 1] + u * (hh[i] - hh[i - 1]) }
  const pitch = A.syl.flatMap((z) => { const v = z.v >= 0 ? z.v : z.ph[0]; let e = v; while (e + 1 <= z.ph.at(-1) && SON.has(A.ph[e + 1].p)) e++; return RIME.map((f) => at(q.t0[v] + (q.t1[e] - q.t0[v]) * f)) })
  return { w, A, br, len: q.t0.map((t, i) => Math.log(Math.max(0.01, q.t1[i] - t))), pitch, level: A.syl.filter((z) => z.v >= 0).map((z) => (q.en[z.v] == null ? NaN : 4 * q.en[z.v])) }
}
export function load(file, set) { const q = JSON.parse(readFileSync(file)); return new Prosody({ ...q, choice: { ...q.choice, ...set } }) }
const mean = (a) => { let s = 0, n = 0; for (const x of a) if (Number.isFinite(x)) { s += x; n++ } return s / n }
const rms = (a) => Math.sqrt(mean(a.map((x) => x * x)))
const inside = (a) => { const m = mean(a); return a.map((x) => x - m) }
export function compare(P, R, seed = 0) {
  const D = { len: [], pitch: [], lev: [] }, L = [], K = [], Pr = [], Po = []; let both = 0, said = 0, want = 0
  for (const r of R) {
    const s = P.one(r.w, { seed }), len = s.phones.map((p) => Math.log(p.t1 - p.t0)), y = s.knots.map((k) => k[1])
    len.forEach((v, i) => { D.len.push(v - r.len[i]); L.push([r.A.ph[i].p, v, r.len[i]]) })
    const ok = r.pitch.map(Number.isFinite); y.forEach((v, i) => D.pitch.push(v - r.pitch[i]))
    if (ok.filter(Boolean).length > 7) { Po.push(...inside(y.map((v, i) => (ok[i] ? v : NaN)))); Pr.push(...inside(r.pitch)) }
    if (s.level) { const v = s.level.v.filter((_, i) => i % 2).map((x) => 4 * x), z = v.map((x, i) => x + 0 * r.level[i]); const a = inside(z), b = inside(r.level); D.lev.push(...a.map((x, i) => x - b[i])) }
    for (let i = 0; i < r.br.length - 1; i++) { both += s.breaks[i] && r.br[i] ? 1 : 0; said += s.breaks[i] ? 1 : 0; want += r.br[i] }
  }
  const kind = {}; for (const [p, a, b] of L) (kind[p] ??= []).push([a, b])
  const la = [], lb = []; for (const v of Object.values(kind)) { const a = mean(v.map((x) => x[0])), b = mean(v.map((x) => x[1])); for (const x of v) { la.push(x[0] - a); lb.push(x[1] - b) } }
  const sh = mean(D.pitch)
  return { length: rms(inside(D.len)), pitch: rms(D.pitch.map((x) => x - sh)), level: D.lev.length ? rms(D.lev) : NaN, pauses: want ? (2 * both) / (said + want) : NaN, spread_length: rms(la) / rms(lb), spread_pitch: rms(Po) / rms(Pr) }
}
export const held = (file, most) => readFileSync(file, 'utf8').trim().split('\n').slice(0, most).map((l) => reader(JSON.parse(l)))
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , file, out, ...F] = process.argv, G = JSON.parse(readFileSync(new URL('guard.json', import.meta.url))), S = { kokoro: held(file, +process.env.MOST || 1000), bdl: G.bdl.map(reader), rms: G.rms.map(reader) }, o = { texts: Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.length])) }
  for (const f of F) {
    const [name, rest] = [f.slice(0, f.indexOf('=')), f.slice(f.indexOf('=') + 1)], [path, set] = rest.split(';'), P = load(path, set ? JSON.parse(set) : {})
    o[name] = {}
    for (const [k, R] of Object.entries(S)) o[name][k] = Object.fromEntries(Object.entries(compare(P, R)).map(([a, v]) => [a, Number.isFinite(v) ? +v.toFixed(4) : null]))
    console.log(name, JSON.stringify(o[name]))
  }
  writeFileSync(out, JSON.stringify(o))
}
