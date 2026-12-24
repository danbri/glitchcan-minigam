// The mean of many readings is flat. This gives a rhythm the part of Kokoro's readings that the networks do not explain, in the way of src/prosody.js: for each phrase the deviations of a real phrase with the same stress pattern.
//   node bank.mjs <held.jsonl> <timing.json> <out.json>
// The deviations come from held-out texts (the networks never saw them), not from the texts of the measure (the first 1000). Their size is set so that the movement of length and of pitch is that of Kokoro, tested on other texts.
import { readFileSync, writeFileSync } from 'node:fs'
import { Prosody, phoneFeatures, pitchFeatures, pauseFeatures, levelFeatures, signature } from '../../src/prosody.js'
import { reader, compare } from './measure.mjs'
const [file, inp, out] = process.argv.slice(2), Q = JSON.parse(readFileSync(inp)), P = new Prosody(Q), lines = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)), n = lines.length
const from = Math.min(1000, Math.floor(n * 0.4)), mid = Math.min(from + 600, Math.floor(n * 0.75)), BITS = [1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1], R = [], G = [], len = [], pl = []
for (const q of lines.slice(from, mid)) {
  const r = reader(q), { A } = r, sd = A.syl.map((z) => q.t1[z.ph.at(-1)] - q.t0[z.ph[0]]), eL = phoneFeatures(A).map((x, i) => (r.len[i] - Math.log(0.08)) / 0.5 - P.dur.run(x)[0])
  const T = A.syl.map((_, k) => r.pitch.slice(4 * k, 4 * k + 4).map((v) => v / 3)), pred = pitchFeatures(A, sd).map((x) => P.f0.run(x)), Y = T.map((y, k) => y.map((v, j) => (Number.isFinite(v) ? v : pred[k][j]))), lv = levelFeatures(A, sd, Y).map((x) => P.level.run(x)[0])
  let j = 0
  A.syl.forEach((s, k) => {
    const part = [0, 1, 2].map((role) => { const v = s.ph.filter((i) => A.ph[i].role === role).map((i) => eL[i]); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN })
    const l = s.v >= 0 ? r.level[j++] : NaN
    R.push([...part, ...Y[k].map((v, i) => (Number.isFinite(T[k][i]) ? v - pred[k][i] : NaN)), Number.isFinite(l) ? l / 4 - lv[k] : NaN])
  })
  for (const g of signature(A)) { let v = 0, at = 0; g.forEach((x, i) => { v |= x << at; at += BITS[i] }); G.push(v & 127, v >> 7) }
  len.push(A.syl.length)
  pauseFeatures(r.w).forEach((x, i) => { if (r.br[i]) pl.push(Math.log(Math.max(0.05, q.pause[i]) / 0.1) - P.plen.run(x)[0]) })
}
const C = [2.5, 2.5, 2.5, 2.2, 2.2, 2.2, 2.2, 2.2], fin = (c) => R.map((r) => r[c]).filter(Number.isFinite), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length
const len0 = avg([0, 1, 2].flatMap(fin)), pit0 = avg([3, 4, 5, 6].flatMap(fin)), lev0 = avg(fin(7)), M = R.map((r) => r.map((v, c) => { const z = v - (c < 3 ? len0 : c < 7 ? pit0 : lev0); return Number.isFinite(z) ? Math.max(-C[c], Math.min(C[c], z)) : 0 }))
const s = C.map((_, c) => Math.max(1e-6, ...M.map((r) => Math.abs(r[c]))) / 127), b64 = (a) => Buffer.from(Int8Array.from(a).buffer).toString('base64')
const pm = pl.length ? avg(pl) : 0, bank = { len, s: s.map((v) => +v.toPrecision(5)), r: b64(M.flatMap((r) => r.map((v, c) => Math.round(v / s[c])))), g: b64(G) }, choice = { ...Q.choice, noise: 3, jump: 3, step: 1.5 }
const make = (spread) => ({ ...Q, plenSd: +Math.min(0.5, Math.sqrt(avg(pl.map((v) => (v - pm) ** 2)) || 0)).toFixed(3), bank, choice: { ...choice, spread } })
const T = lines.slice(mid, mid + 200).map(reader), a = compare(new Prosody(make([0, 0, 0])), T), b = compare(new Prosody(make([1, 1, 1])), T)
const size = (k) => +Math.sqrt(Math.max(0, Math.min(1, (1 - a[k] ** 2) / Math.max(1e-3, b[k] ** 2 - a[k] ** 2)))).toFixed(3), spread = [size('spread_length'), size('spread_pitch'), size('spread_pitch')]
writeFileSync(out, JSON.stringify(make(spread))); console.log(JSON.stringify({ syllables: R.length, sentences: len.length, spread, without: [a.spread_length, a.spread_pitch], with_all: [b.spread_length, b.spread_pitch], test: T.length }))
