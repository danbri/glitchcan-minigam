// Lines of lines.py -> training rows with the inputs of the page.   node rows.mjs <in.jsonl> <out prefix> [new-voice-away.json new-voice-away.bin: the lengths of the woman, else of the man]
// Tables (float32): <prefix>.pitch: inputs, four pitch values (semitones over 100 Hz), four weights (1 = a pitch was measured near), strong word, number of the sentence. .pause: inputs, 1 = a pause of 0.1 s, sentence. .plen: inputs, ln(pause / 0.1), sentence.
// <prefix>.json: columns, and for each sentence { id, reader, place, inputs: styleInputs, syllables, speed (mean ln length less the length of the network), gap (s, to the next sentence) }.
import { createReadStream, openSync, writeSync, closeSync, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { Sentence, pauseInputsOf, VOWELS, withMatrices } from '../../../geckospeach.js?v=20261230rhythm'
import { readBothWays, styleInputs } from '../../../new-voice.js'
const [inp, out, json, bin] = process.argv.slice(2)
const D = new URL('../../../data/', import.meta.url)
const { timing } = withMatrices(readFileSync(json || new URL('new-voice.json', D), 'utf8'), (() => { const b = readFileSync(bin || new URL('new-voice.bin', D)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) })())
const F = {}, meta = { n: {}, rows: {}, sentences: [] }, SON = new Set(['M', 'N', 'NG', 'L', 'R']), RIME = [0.04, 0.35, 0.65, 0.96]
const put = (k, ...parts) => { const a = Float32Array.from(parts.flat()); F[k] ??= openSync(`${out}.${k}`, 'w'); writeSync(F[k], Buffer.from(a.buffer)); meta.n[k] = parts.map((p) => (Array.isArray(p) ? p.length : 1)); meta.rows[k] = (meta.rows[k] || 0) + 1 }
// A name is reader_chapter_paragraph_part: so the place in the paragraph is known, and the length of the last sentence before.
const lines = []
for await (const line of createInterface({ input: createReadStream(inp) })) lines.push(JSON.parse(line))
const lastOf = {}
for (const { id, reader, phrases } of lines) {
  const from = phrases.slice(0, -1).findLastIndex((p) => p.end !== ',') + 1
  lastOf[reader + id] = phrases.slice(from).reduce((a, p) => a + p.words.reduce((b, w) => b + Math.max(1, w.phones.filter(([x]) => VOWELS.has(x)).length), 0), 0)
}
for (const q of lines) {
  const all = q.phrases.flatMap((p) => p.words.map((w, i) => ({ ...w, phones: w.phones.map(([p, stress]) => ({ p, stress })), end: i === p.words.length - 1 ? p.end : '' })))
  const tt = [], hh = []
  q.hz.forEach((h, i) => { if (h > 0) { tt.push((i + 0.5) * 0.01); hh.push(12 * Math.log2(h / 100)) } })
  const at = (t) => { let [a, b] = [0, tt.length - 1]; while (b - a > 1) { const m = (a + b) >> 1; if (tt[m] < t) a = m; else b = m } const u = Math.max(0, Math.min(1, (t - tt[a]) / (tt[b] - tt[a]))); return [hh[a] + u * (hh[b] - hh[a]), Math.min(Math.abs(t - tt[a]), Math.abs(t - tt[b])) < 0.025 ? 1 : 0] }
  const [, paragraph, part] = /^(\d+_\d+_\d+)_(\d+)$/.exec(q.id) || [, q.id, 0]
  let word = 0, phone = 0, place = 0, before = +part ? lastOf[`${q.reader}${paragraph}_${String(part - 1).padStart(6, '0')}`] ?? 14 : null
  while (word < all.length) {
    let end = word
    while (end < all.length - 1 && (!all[end].end || all[end].end === ',')) end++
    const words = all.slice(word, end + 1), quiet = q.quiet.slice(word, end), count = words.reduce((a, w) => a + w.phones.length, 0), b = q.b.slice(phone, phone + count)
    const n = meta.sentences.length, pauses = words.map((_, i) => +(i < quiet.length && quiet[i] >= 0.1)), s = new Sentence(words, pauses)
    const X = pauseInputsOf(words)
    if (q.floor < -38) X.forEach((x, i) => { put('pause', x, [pauses[i]], n); if (pauses[i]) put('plen', x, [Math.log(quiet[i] / 0.1)], n) })
    const lengths = readBothWays(timing.length, s.phoneInputs()).map(([v]) => Math.log(0.08) + 0.5 * v)
    const rest = b.map(([u, v], i) => Math.log(Math.max(0.03, v - u)) - lengths[i])
    const vowels = rest.filter((_, i) => VOWELS.has(s.phones[i].p))
    const long = s.syllables.map((y) => b[y.phones.at(-1)][1] - b[y.phones[0]][0])
    s.pitchInputs(long).forEach((x, i) => {
      const y = s.syllables[i], from = y.vowel >= 0 ? y.vowel : y.phones[0]
      let to = from
      while (to < y.phones.at(-1) && SON.has(s.phones[to + 1].p)) to++
      const r = RIME.map((f) => at(b[from][0] + (b[to][1] - b[from][0]) * f))
      put('pitch', x, r.map((v) => v[0]), r.map((v) => v[1]), y.accent, n)
    })
    meta.sentences.push({ id: q.id, reader: q.reader, place, text: paragraph, at: +part, inputs: styleInputs(s, +part + place, before), syllables: s.syllables.length, phones: s.phones.map((p) => p.p).join(' '), rest: rest.map((v) => +v.toFixed(3)), gap: end < all.length - 1 ? q.quiet[end] : null, total: +(b.at(-1)[1] - b[0][0] - quiet.reduce((a, v) => a + (v >= 0.1 ? v : 0), 0)).toFixed(3) })
    ;[before, word, phone, place] = [s.syllables.length, end + 1, phone + count, place + 1]
  }
}
for (const f of Object.values(F)) closeSync(f)
writeFileSync(out + '.json', JSON.stringify(meta)); console.log(meta.n, meta.rows, meta.sentences.length)
