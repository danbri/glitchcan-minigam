// Utterances of lines.py (stdin) -> rows for the melody network, with the inputs of the page.   node rows.mjs <page folder> <words.json> <out prefix> [ours]
// <out>.f32: each row = a syllable: [inputs of today (N0), more inputs (N1), four pitch values (semitones over 100 Hz), four weights (1 = a pitch was measured near), strong word, sentence number]; with `ours` also
//   12 values: the melody of today for the times of this reader: only from the readers' network, as the live persons say it (middle with the older network), only from the older network; semitones round the middle of the person; woman, then man: 24
// <out>.json: { n: [N0, N1], sentences: [{ id, reader, part (number in the paragraph), index, count, last, words, ends, func, pauses, inputs (styleInputs), speed inputs ... }] }
import { openSync, writeSync, closeSync, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'
const [page, table, out, ours] = process.argv.slice(2)
const E = pathToFileURL(page + '/engine/').href
const V = '?v=' + /geckospeach\.js\?v=([\w]+)/.exec(readFileSync(page + '/engine/new-voice.js', 'utf8'))[1]
const { Sentence, Dictionary, readText, VOWELS } = await import(E + 'geckospeach.js' + V)
const { styleInputs, NewSpeaker, PEOPLE, Style, readBothWays } = await import(E + 'new-voice.js')
const { WordTable, moreInputs } = await import(E + 'reader-melody.js' + V)
const D = page + '/engine/data/'
const bin = (f) => { const b = readFileSync(D + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const text = (f) => readFileSync(D + f, 'utf8')
const words = new WordTable(JSON.parse(readFileSync(table)))
const dictionary = new Dictionary(text('words.txt'))
const speaker = ours && new NewSpeaker(text('new-voice.json'), bin('new-voice.bin'), text('words.txt'))
if (ours) { speaker.addRhythm('away', text('new-voice-away.json'), bin('new-voice-away.bin')); speaker.addReadings(text('new-voice-readers.json'), bin('new-voice-readers.bin')); speaker.addLengths(text('new-voice-lengths.json'), bin('new-voice-lengths.bin')) }
const SON = new Set(['M', 'N', 'NG', 'L', 'R']), RIME = [0.04, 0.35, 0.65, 0.96]
const file = openSync(out + '.f32', 'w'), meta = { n: null, rows: 0, sentences: [] }
const all = []
for await (const line of createInterface({ input: process.stdin })) all.push(line)
// Paragraphs: a name is reader_chapter_paragraph_part.
const key = (id) => id.split('_').slice(0, 3).join('_')
const parts = {}
const parsed = []
let bad = 0
for (const line of all) {
  const q = JSON.parse(line)
  const phrases = readText(q.text, dictionary)
  const W = phrases.flatMap((p) => p.words.map((w, i) => ({ text: w.text, func: w.func, end: i === p.words.length - 1 ? p.end : '' })))
  const clean = (t) => t.toLowerCase().replace(/[^a-z]/g, '')
  if (W.length !== q.words.length || W.some((w, i) => clean(w.text) !== clean(q.words[i][2]))) { bad++; continue }
  let k = 0, good = true
  W.forEach((w, i) => {
    const [a, b] = q.words[i]
    w.phones = []
    w.times = []
    while (k < q.phones.length && q.phones[k][0] < b - 0.002) {
      const [t0, t1, p] = q.phones[k++]
      if (t0 < a - 0.002) { good = false; continue }
      w.phones.push({ p: p.replace(/\d/, ''), stress: /\d/.test(p) ? +p.at(-1) : null })
      w.times.push([t0, t1])
    }
    if (!w.phones.length || w.phones.some((x) => x.p === 'spn')) good = false
  })
  if (!good) { bad++; continue }
  // sentences of this utterance
  const S = []
  for (let from = 0; from < W.length;) { let to = from; while (to < W.length - 1 && (!W[to].end || W[to].end === ',')) to++; S.push(W.slice(from, to + 1)); from = to + 1 }
  const part = +q.id.split('_')[3]
  parsed.push({ q, S, part })
  ;(parts[key(q.id) + ' ' + q.reader] ??= {})[part] = S
}
const float = []
const flush = () => { if (float.length) writeSync(file, Buffer.from(Float32Array.from(float).buffer)); float.length = 0 }
for (const { q, S, part } of parsed) {
  const P = parts[key(q.id) + ' ' + q.reader]
  const others = Object.keys(P).map(Number).sort((a, b) => a - b)
  let index = 0
  const said = new Set()
  let last = null
  for (const j of others) { if (j === part) break; index += P[j].length; last = P[j].at(-1) }
  // the words said before: run moreInputs' own rule over the earlier sentences of the paragraph
  for (const j of others) { if (j === part) break; for (const s of P[j]) moreInputs(new Sentence(s, s.map(() => 0)), new Sentence(s, s.map(() => 0)).pitchInputs([]), words, { said }) }
  const count = Object.values(P).reduce((a, s) => a + s.length, 0)
  const T = q.t.map((i) => q.t0 + 0.01 * i)
  const at = (t) => { let [a, b] = [0, T.length - 1]; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] < t) a = m; else b = m } const u = Math.max(0, Math.min(1, (t - T[a]) / (T[b] - T[a]))); return [q.st[a] + u * (q.st[b] - q.st[a]), Math.min(Math.abs(t - T[a]), Math.abs(t - T[b])) < 0.025 ? 1 : 0] }
  const syllablesOf = (ws) => ws.reduce((a, w) => a + Math.max(1, w.phones.filter((x) => VOWELS.has(x.p)).length), 0)
  let before = last ? syllablesOf(last) : index ? 14 : null
  S.forEach((ws, z) => {
    const b = ws.flatMap((w) => w.times)
    const gaps = ws.slice(0, -1).map((w, i) => +(ws[i + 1].times[0][0] - w.times.at(-1)[1]).toFixed(3))
    const pauses = ws.map((_, i) => +(i < gaps.length && gaps[i] >= 0.1))
    const s = new Sentence(ws, pauses)
    const long = s.syllables.map((y) => b[y.phones.at(-1)][1] - b[y.phones[0]][0])
    const x0 = s.pitchInputs(long)
    const place = { index: index + z, count, said }
    const x1 = moreInputs(s, x0, words, place).map((x) => x.slice(x0[0].length))
    meta.n ??= [x0[0].length, x1[0].length]
    const n = meta.sentences.length
    const O = []
    if (ours) for (const [who, name] of [['womanclear', 'woman'], ['manboth', 'man']]) {
      const timer = speaker.timerOf(PEOPLE[who])
      const style = new Style(timer.reading, s, { index: index + z, before: before ?? undefined, chance: name })
      const own = style.melody(x0), old = readBothWays(timer.pitch, x0), up = (timer.higher - timer.reading.middle) / 3
      O.push(own.map((y) => Array.from(y, (v) => 3 * v)), own.map((y, i) => Array.from(y, (v, j) => 3 * (style.rise ? v : v + 0.5 * (old[i][j] + up - v)))), old.map((y) => Array.from(y, (v) => 3 * (v + up))))
    }
    const times = []
    s.syllables.forEach((y, i) => {
      const from = y.vowel >= 0 ? y.vowel : y.phones[0]
      let to = from
      while (to < y.phones.at(-1) && SON.has(s.phones[to + 1].p)) to++
      const t = RIME.map((f) => b[from][0] + (b[to][1] - b[from][0]) * f)
      times.push([+t[0].toFixed(3), +t[3].toFixed(3)])
      const r = t.map(at)
      float.push(...x0[i], ...x1[i], ...r.map((v) => v[0]), ...r.map((v) => v[1]), y.accent, n, ...O.flatMap((o) => Array.from(o[i])))
      meta.rows++
    })
    if (float.length > 1e6) flush()
    meta.sentences.push({ id: q.id, reader: q.reader, z, index: index + z, count, before, words: ws.map((w) => w.text), ends: ws.map((w) => w.end), func: ws.map((w) => +w.func), of: s.syllables.map((y) => y.word), gaps, times, inputs: styleInputs(s, index + z, before), from: b[0][0], to: b.at(-1)[1], long: long.map((v) => +v.toFixed(3)) })
    before = s.syllables.length
  })
}
flush()
closeSync(file)
writeFileSync(out + '.json', JSON.stringify(meta))
console.log(out, 'utterances', all.length, 'left out', bad, 'sentences', meta.sentences.length, 'syllables', meta.rows, 'inputs', meta.n)
