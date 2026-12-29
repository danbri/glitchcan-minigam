// Labels of Kokoro -> training rows, with the features of the page (src/prosody.js).   node feats.mjs <labels.jsonl> <out prefix>
// labels.jsonl: {id, phrases, t0, t1, pause, hz, step, en (vowel levels, units of 4 dB, null = no vowel)} for each line. Writes float32 rows: <prefix>.dur .f0 .level .pause .plen (features, then targets, then the sentence number) and <prefix>.json (row lengths, ids).
import { createReadStream, openSync, writeSync, closeSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { wordsOf, analyse, phoneFeatures, pitchFeatures, pauseFeatures, levelFeatures, RIME, VOWELS } from '../../../src/prosody.js'
const [inp, out] = process.argv.slice(2), F = {}, meta = { n: {}, rows: {}, ids: [] }, SON = new Set(['M', 'N', 'NG', 'L', 'R'])
const put = (k, x, y, s) => { const a = Float32Array.from([...x, ...y, s]); F[k] ??= openSync(`${out}.${k}`, 'w'); writeSync(F[k], Buffer.from(a.buffer)); meta.n[k] = [x.length, y.length]; meta.rows[k] = (meta.rows[k] || 0) + 1 }
for await (const l of createInterface({ input: createReadStream(inp) })) {
  const q = JSON.parse(l), words = wordsOf(q.phrases.map((p) => ({ ...p, words: p.words.map((w) => ({ ...w, phones: w.phones.map(([p, stress]) => ({ p, stress })) })) }))), s = meta.ids.push(q.id) - 1
  const br = q.pause.map((v) => +(v > 0)), A = analyse(words, br), { syl, ph } = A, d = (i) => q.t1[i] - q.t0[i]
  phoneFeatures(A).forEach((x, i) => put('dur', x, [Math.log(Math.max(0.01, d(i)) / 0.08) / 0.5], s))
  const X = pauseFeatures(words)
  X.forEach((x, i) => { put('pause', x, [br[i]], s); if (br[i]) put('plen', x, [Math.log(q.pause[i] / 0.1)], s) })
  const tt = [], hh = []
  q.hz.forEach((h, i) => { if (h > 0) { tt.push((i + 0.5) * q.step); hh.push((12 * Math.log2(h / 100)) / 3) } })
  if (tt.length < 4) continue
  const at = (t) => { let i = 1; while (i < tt.length - 1 && tt[i] < t) i++; const u = Math.max(0, Math.min(1, (t - tt[i - 1]) / (tt[i] - tt[i - 1]))); return [hh[i - 1] + u * (hh[i] - hh[i - 1]), Math.min(Math.abs(t - tt[i - 1]), Math.abs(t - tt[i])) < 0.03 ? 1 : 0] }
  const sd = syl.map((z) => q.t1[z.ph[z.ph.length - 1]] - q.t0[z.ph[0]]), Y = [], O = []
  for (const z of syl) { const v = z.v >= 0 ? z.v : z.ph[0]; let e = v; while (e + 1 <= z.ph[z.ph.length - 1] && SON.has(ph[e + 1].p)) e++; const r = RIME.map((f) => at(q.t0[v] + (q.t1[e] - q.t0[v]) * f)); Y.push(r.map((x) => x[0])); O.push(r.map((x) => x[1])) }
  pitchFeatures(A, sd).forEach((x, i) => put('f0', x, [...Y[i], ...O[i]], s))
  levelFeatures(A, sd, Y).forEach((x, i) => { const v = syl[i].v; if (v >= 0 && q.en[v] != null) put('level', x, [q.en[v]], s) })
}
for (const f of Object.values(F)) closeSync(f)
writeFileSync(out + '.json', JSON.stringify(meta)); console.log(JSON.stringify(meta.n), JSON.stringify(meta.rows))
